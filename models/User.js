/**
 * models/User.js
 * User schema — customers and admins
 */

const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const addressSchema = new mongoose.Schema({
  label:    { type: String, default: 'Home' },       // Home / Work / Other
  street:   { type: String, required: true },
  city:     { type: String, required: true },
  state:    { type: String },
  zipCode:  { type: String },
  country:  { type: String, default: 'Nigeria' },
  isDefault:{ type: Boolean, default: false },
}, { _id: true });

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [60, 'Name cannot exceed 60 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false,                // never returned in queries by default
  },
  phone: {
    type: String,
    trim: true,
    match: [/^[\d\s\+\-\(\)]{7,20}$/, 'Please enter a valid phone number'],
  },
  avatar: {
    type: String,
    default: '',
  },
  role: {
    type: String,
    enum: ['customer', 'admin'],
    default: 'customer',
  },
  addresses: [addressSchema],

  // Password reset
  resetPasswordToken:   { type: String, select: false },
  resetPasswordExpire:  { type: Date,   select: false },

  isActive: { type: Boolean, default: true },
}, {
  timestamps: true,
});

// ── Pre-save: hash password ───────────────────────────────
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// ── Instance method: compare passwords ───────────────────
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// ── Virtual: full address (first default) ─────────────────
userSchema.virtual('defaultAddress').get(function () {
  return this.addresses.find(a => a.isDefault) || this.addresses[0] || null;
});

module.exports = mongoose.model('User', userSchema);
