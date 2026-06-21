/**
 * controllers/userController.js
 * User profile, address, password management
 */

const { validationResult } = require('express-validator');
const User  = require('../models/User');
const Order = require('../models/Order');
const { asyncHandler, paginate } = require('../utils/helpers');

// ── GET /api/users/profile ────────────────────────────────
const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  res.json({ success: true, user });
});

// ── PUT /api/users/profile ────────────────────────────────
const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  const update = {};
  if (name)  update.name  = name;
  if (phone) update.phone = phone;

  if (req.file) update.avatar = req.file.filename;

  const user = await User.findByIdAndUpdate(req.user._id, update, {
    new: true, runValidators: true,
  });

  res.json({ success: true, message: 'Profile updated.', user });
});

// ── PUT /api/users/change-password ────────────────────────
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ success: false, message: 'Both passwords are required.' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ success: false, message: 'New password must be at least 8 characters.' });
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(currentPassword))) {
    return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
  }

  user.password = newPassword;
  await user.save();

  res.json({ success: true, message: 'Password changed successfully.' });
});

// ── POST /api/users/addresses ─────────────────────────────
const addAddress = asyncHandler(async (req, res) => {
  const { label, street, city, state, zipCode, country, isDefault } = req.body;

  if (!street || !city) {
    return res.status(400).json({ success: false, message: 'Street and city are required.' });
  }

  const user = await User.findById(req.user._id);

  if (isDefault) {
    user.addresses.forEach(a => { a.isDefault = false; });
  }

  user.addresses.push({ label, street, city, state, zipCode, country, isDefault: !!isDefault });
  await user.save();

  res.status(201).json({ success: true, message: 'Address added.', addresses: user.addresses });
});

// ── PUT /api/users/addresses/:id ──────────────────────────
const updateAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const addr = user.addresses.id(req.params.id);

  if (!addr) return res.status(404).json({ success: false, message: 'Address not found.' });

  const { label, street, city, state, zipCode, country, isDefault } = req.body;
  if (isDefault) user.addresses.forEach(a => { a.isDefault = false; });

  Object.assign(addr, { label, street, city, state, zipCode, country, isDefault: !!isDefault });
  await user.save();

  res.json({ success: true, message: 'Address updated.', addresses: user.addresses });
});

// ── DELETE /api/users/addresses/:id ──────────────────────
const deleteAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.addresses = user.addresses.filter(a => a._id.toString() !== req.params.id);
  await user.save();
  res.json({ success: true, message: 'Address removed.', addresses: user.addresses });
});

// ── GET /api/users/orders ─────────────────────────────────
const getMyOrders = asyncHandler(async (req, res) => {
  const { skip, limit, meta } = paginate(req.query.page, req.query.limit, 0);
  const total = await Order.countDocuments({ user: req.user._id });
  const { meta: paginationMeta } = paginate(req.query.page, req.query.limit, total);

  const orders = await Order.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('items.food', 'name image category');

  res.json({ success: true, pagination: paginationMeta, orders });
});

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  addAddress,
  updateAddress,
  deleteAddress,
  getMyOrders,
};
