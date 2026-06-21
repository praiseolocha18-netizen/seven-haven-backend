/**
 * controllers/cartController.js
 * Cart management — add, remove, update, clear, promo
 */

const Food = require('../models/Food');
const Cart = require('../models/Cart');
const { asyncHandler } = require('../utils/helpers');

const PROMO_CODES = {
  SEVEN20: 0.20,
  WELCOME10: 0.10,
  VIP30: 0.30,
};

// Helper — get or create cart
const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId }).populate('items.food', 'name image price isAvailable');
  if (!cart) cart = await Cart.create({ user: userId, items: [] });
  return cart;
};

// ── GET /api/cart ─────────────────────────────────────────
const getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  res.json({ success: true, cart });
});

// ── POST /api/cart/add ────────────────────────────────────
const addToCart = asyncHandler(async (req, res) => {
  const { foodId, quantity = 1 } = req.body;

  if (!foodId) return res.status(400).json({ success: false, message: 'Food ID is required.' });

  const food = await Food.findById(foodId);
  if (!food)            return res.status(404).json({ success: false, message: 'Food item not found.' });
  if (!food.isAvailable) return res.status(400).json({ success: false, message: 'This item is currently unavailable.' });

  const cart = await getOrCreateCart(req.user._id);
  const existingItem = cart.findItem(foodId);
  const price = food.discountPrice > 0 ? food.discountPrice : food.price;

  if (existingItem) {
    existingItem.quantity += parseInt(quantity);
    existingItem.subtotal  = parseFloat((existingItem.quantity * price).toFixed(2));
  } else {
    cart.items.push({
      food:     food._id,
      name:     food.name,
      image:    food.image,
      price,
      quantity: parseInt(quantity),
      subtotal: parseFloat((parseInt(quantity) * price).toFixed(2)),
    });
  }

  await cart.save();
  res.json({ success: true, message: 'Item added to cart.', cart });
});

// ── PUT /api/cart/update ──────────────────────────────────
const updateCartItem = asyncHandler(async (req, res) => {
  const { itemId, quantity } = req.body;

  if (!itemId || quantity === undefined) {
    return res.status(400).json({ success: false, message: 'Item ID and quantity are required.' });
  }

  const cart = await getOrCreateCart(req.user._id);
  const item = cart.items.id(itemId);
  if (!item) return res.status(404).json({ success: false, message: 'Cart item not found.' });

  if (parseInt(quantity) <= 0) {
    cart.items = cart.items.filter(i => i._id.toString() !== itemId);
  } else {
    item.quantity = parseInt(quantity);
    item.subtotal = parseFloat((item.quantity * item.price).toFixed(2));
  }

  await cart.save();
  res.json({ success: true, message: 'Cart updated.', cart });
});

// ── DELETE /api/cart/remove/:itemId ──────────────────────
const removeFromCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.items = cart.items.filter(i => i._id.toString() !== req.params.itemId);
  await cart.save();
  res.json({ success: true, message: 'Item removed from cart.', cart });
});

// ── DELETE /api/cart/clear ────────────────────────────────
const clearCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.items     = [];
  cart.promoCode = undefined;
  cart.discount  = 0;
  await cart.save();
  res.json({ success: true, message: 'Cart cleared.', cart });
});

// ── POST /api/cart/promo ──────────────────────────────────
const applyPromoCode = asyncHandler(async (req, res) => {
  const { code } = req.body;
  if (!code) return res.status(400).json({ success: false, message: 'Promo code is required.' });

  const discount = PROMO_CODES[code.toUpperCase()];
  if (!discount) return res.status(400).json({ success: false, message: 'Invalid promo code.' });

  const cart = await getOrCreateCart(req.user._id);
  if (cart.items.length === 0) {
    return res.status(400).json({ success: false, message: 'Your cart is empty.' });
  }

  cart.promoCode = code.toUpperCase();
  cart.discount  = parseFloat((cart.subtotal * discount).toFixed(2));
  await cart.save();

  res.json({
    success: true,
    message: `Promo code applied! You save ₦${cart.discount.toLocaleString()}.`,
    discount: cart.discount,
    cart,
  });
});

module.exports = { getCart, addToCart, updateCartItem, removeFromCart, clearCart, applyPromoCode };
