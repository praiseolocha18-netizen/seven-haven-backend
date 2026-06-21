/**
 * controllers/adminController.js
 * Admin analytics, user management, dashboard data
 */

const User        = require('../models/User');
const Food        = require('../models/Food');
const Order       = require('../models/Order');
const Transaction = require('../models/Transaction');
const { asyncHandler, paginate } = require('../utils/helpers');

// ── GET /api/admin/dashboard ──────────────────────────────
const getDashboard = asyncHandler(async (req, res) => {
  const now       = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const todayStart = new Date(now.setHours(0, 0, 0, 0));

  const [
    totalOrders,
    totalUsers,
    totalFoods,
    monthOrders,
    todayOrders,
    pendingOrders,
    deliveredOrders,
    revenueResult,
    monthRevenueResult,
    todayRevenueResult,
  ] = await Promise.all([
    Order.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Food.countDocuments(),
    Order.countDocuments({ createdAt: { $gte: monthStart } }),
    Order.countDocuments({ createdAt: { $gte: todayStart } }),
    Order.countDocuments({ status: 'pending' }),
    Order.countDocuments({ status: 'delivered' }),
    Order.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Order.aggregate([
      { $match: { paymentStatus: 'paid', createdAt: { $gte: monthStart } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Order.aggregate([
      { $match: { paymentStatus: 'paid', createdAt: { $gte: todayStart } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
  ]);

  res.json({
    success: true,
    stats: {
      orders: {
        total:    totalOrders,
        thisMonth: monthOrders,
        today:    todayOrders,
        pending:  pendingOrders,
        delivered: deliveredOrders,
      },
      users:  { total: totalUsers },
      foods:  { total: totalFoods },
      revenue: {
        total:     revenueResult[0]?.total || 0,
        thisMonth: monthRevenueResult[0]?.total || 0,
        today:     todayRevenueResult[0]?.total || 0,
      },
    },
  });
});

// ── GET /api/admin/analytics/revenue ─────────────────────
const getRevenueAnalytics = asyncHandler(async (req, res) => {
  const year = parseInt(req.query.year) || new Date().getFullYear();

  const monthly = await Order.aggregate([
    {
      $match: {
        paymentStatus: 'paid',
        createdAt: {
          $gte: new Date(`${year}-01-01`),
          $lte: new Date(`${year}-12-31`),
        },
      },
    },
    {
      $group: {
        _id:      { $month: '$createdAt' },
        revenue:  { $sum: '$totalAmount' },
        orders:   { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  // Fill in missing months with 0
  const result = Array.from({ length: 12 }, (_, i) => {
    const found = monthly.find(m => m._id === i + 1);
    return { month: i + 1, revenue: found?.revenue || 0, orders: found?.orders || 0 };
  });

  res.json({ success: true, year, monthlyRevenue: result });
});

// ── GET /api/admin/analytics/popular-foods ────────────────
const getPopularFoods = asyncHandler(async (req, res) => {
  const popular = await Order.aggregate([
    { $unwind: '$items' },
    {
      $group: {
        _id:      '$items.food',
        name:     { $first: '$items.name' },
        image:    { $first: '$items.image' },
        totalQty: { $sum: '$items.quantity' },
        revenue:  { $sum: '$items.subtotal' },
        orders:   { $sum: 1 },
      },
    },
    { $sort: { totalQty: -1 } },
    { $limit: parseInt(req.query.limit) || 10 },
  ]);

  res.json({ success: true, popularFoods: popular });
});

// ── GET /api/admin/analytics/orders-by-status ────────────
const getOrdersByStatus = asyncHandler(async (req, res) => {
  const breakdown = await Order.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $project: { _id: 0, status: '$_id', count: 1 } },
  ]);
  res.json({ success: true, breakdown });
});

// ── GET /api/admin/users ──────────────────────────────────
const getAllUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role)   filter.role     = req.query.role;
  if (req.query.active) filter.isActive = req.query.active === 'true';

  const total = await User.countDocuments(filter);
  const { skip, limit, meta } = paginate(req.query.page, req.query.limit || 20, total);

  const users = await User.find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .select('-password');

  res.json({ success: true, pagination: meta, users });
});

// ── GET /api/admin/users/:id ──────────────────────────────
const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

  const orderCount = await Order.countDocuments({ user: user._id });
  const spent = await Order.aggregate([
    { $match: { user: user._id, paymentStatus: 'paid' } },
    { $group: { _id: null, total: { $sum: '$totalAmount' } } },
  ]);

  res.json({
    success: true,
    user,
    stats: { totalOrders: orderCount, totalSpent: spent[0]?.total || 0 },
  });
});

// ── PATCH /api/admin/users/:id/toggle-active ─────────────
const toggleUserActive = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

  if (user.role === 'admin') {
    return res.status(400).json({ success: false, message: 'Cannot deactivate an admin account.' });
  }

  user.isActive = !user.isActive;
  await user.save();

  res.json({
    success: true,
    message: `User ${user.isActive ? 'activated' : 'deactivated'}.`,
    isActive: user.isActive,
  });
});

// ── DELETE /api/admin/users/:id ───────────────────────────
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
  if (user.role === 'admin') {
    return res.status(400).json({ success: false, message: 'Cannot delete an admin account.' });
  }
  await user.deleteOne();
  res.json({ success: true, message: 'User deleted.' });
});

module.exports = {
  getDashboard,
  getRevenueAnalytics,
  getPopularFoods,
  getOrdersByStatus,
  getAllUsers,
  getUserById,
  toggleUserActive,
  deleteUser,
};
