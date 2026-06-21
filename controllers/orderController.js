/**
 * controllers/orderController.js
 * Order placement, tracking, status updates
 */

const { validationResult } = require('express-validator');
const Order = require('../models/Order');
const Cart  = require('../models/Cart');
const Food  = require('../models/Food');
const { asyncHandler, paginate } = require('../utils/helpers');
const { sendEmail, templates }   = require('../utils/sendEmail');

// ── POST /api/orders ──────────────────────────────────────
const placeOrder = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { deliveryAddress, paymentMethod = 'cash', deliveryNotes } = req.body;

  if (!deliveryAddress?.street || !deliveryAddress?.city) {
    return res.status(400).json({ success: false, message: 'Delivery address (street + city) is required.' });
  }

  // Load user's cart
  const cart = await Cart.findOne({ user: req.user._id }).populate('items.food');
  if (!cart || cart.items.length === 0) {
    return res.status(400).json({ success: false, message: 'Your cart is empty.' });
  }

  // Validate each item is still available + build order items
  const orderItems = [];
  for (const cartItem of cart.items) {
    const food = cartItem.food;
    if (!food || !food.isAvailable) {
      return res.status(400).json({
        success: false,
        message: `"${cartItem.name}" is no longer available. Please update your cart.`,
      });
    }
    orderItems.push({
      food:     food._id,
      name:     food.name,
      image:    food.image,
      price:    cartItem.price,
      quantity: cartItem.quantity,
      subtotal: cartItem.subtotal,
    });
  }

  const order = await Order.create({
    user:             req.user._id,
    items:            orderItems,
    subtotal:         cart.subtotal,
    deliveryFee:      cart.deliveryFee,
    tax:              cart.tax,
    discount:         cart.discount || 0,
    totalAmount:      cart.totalPrice,
    deliveryAddress,
    deliveryNotes,
    paymentMethod,
    paymentStatus:    paymentMethod === 'cash' ? 'pending' : 'pending',
    status:           'pending',
  });

  // Clear the cart
  cart.items     = [];
  cart.promoCode = undefined;
  cart.discount  = 0;
  await cart.save();

  // Populate for response
  const populatedOrder = await Order.findById(order._id).populate('user', 'name email');

  // Send confirmation email
  sendEmail({
    to:      req.user.email,
    subject: `Order Confirmed — ${order.orderId} 🍽️`,
    html:    templates.orderConfirmation(req.user.name, order),
  }).catch(err => console.error('Order email error:', err.message));

  res.status(201).json({
    success: true,
    message: 'Order placed successfully!',
    order: populatedOrder,
  });
});

// ── GET /api/orders/:id ───────────────────────────────────
const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('user', 'name email phone')
    .populate('items.food', 'name image category');

  if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

  // Customer can only view their own order
  if (req.user.role !== 'admin' && order.user._id.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Not authorized.' });
  }

  res.json({ success: true, order });
});

// ── GET /api/orders/track/:orderId ────────────────────────
const trackOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ orderId: req.params.orderId })
    .populate('user', 'name')
    .select('orderId status statusHistory estimatedTime deliveryAddress items totalAmount paymentStatus');

  if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

  // Only owner or admin
  if (req.user.role !== 'admin' && order.user._id.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Not authorized.' });
  }

  res.json({ success: true, order });
});

// ── PATCH /api/orders/:id/cancel ─────────────────────────
const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

  if (order.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Not authorized.' });
  }

  const cancellable = ['pending'];
  if (!cancellable.includes(order.status)) {
    return res.status(400).json({
      success: false,
      message: `Order cannot be cancelled at "${order.status}" stage.`,
    });
  }

  order.status       = 'cancelled';
  order.cancelReason = req.body.reason || 'Cancelled by customer';
  await order.save();

  res.json({ success: true, message: 'Order cancelled.', order });
});

// ── PATCH /api/orders/:id/status  (admin) ────────────────
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;

  const validStatuses = ['pending', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status.' });
  }

  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

  order.status = status;
  if (note) order.statusHistory[order.statusHistory.length - 1].note = note;
  if (status === 'delivered') order.deliveredAt = new Date();

  await order.save();

  // Notify on delivery
  if (status === 'delivered') {
    sendEmail({
      to:      order.user.email,
      subject: `Your order ${order.orderId} has been delivered! 🎉`,
      html:    templates.orderDelivered(order.user.name, order),
    }).catch(err => console.error('Delivery email error:', err.message));
  }

  res.json({ success: true, message: `Order status updated to "${status}".`, order });
});

// ── GET /api/orders  (admin) ──────────────────────────────
const getAllOrders = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status)   filter.status        = req.query.status;
  if (req.query.payment)  filter.paymentStatus = req.query.payment;

  const total = await Order.countDocuments(filter);
  const { skip, limit, meta } = paginate(req.query.page, req.query.limit || 20, total);

  const orders = await Order.find(filter)
    .populate('user', 'name email phone')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  res.json({ success: true, pagination: meta, orders });
});

module.exports = {
  placeOrder,
  getOrderById,
  trackOrder,
  cancelOrder,
  updateOrderStatus,
  getAllOrders,
};
