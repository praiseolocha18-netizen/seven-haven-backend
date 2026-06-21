/**
 * models/Order.js
 * Order schema
 */

const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const orderItemSchema = new mongoose.Schema({
  food:       { type: mongoose.Schema.Types.ObjectId, ref: 'Food', required: true },
  name:       { type: String, required: true },
  image:      { type: String },
  price:      { type: Number, required: true },
  quantity:   { type: Number, required: true, min: 1 },
  subtotal:   { type: Number, required: true },
}, { _id: false });

const deliveryAddressSchema = new mongoose.Schema({
  street:  { type: String, required: true },
  city:    { type: String, required: true },
  state:   { type: String },
  zipCode: { type: String },
  country: { type: String, default: 'Nigeria' },
  phone:   { type: String },
}, { _id: false });

const paymentResultSchema = new mongoose.Schema({
  provider:    { type: String },            // paystack | flutterwave | stripe | cash
  reference:   { type: String },
  transactionId: { type: String },
  status:      { type: String },
  paidAt:      { type: Date },
}, { _id: false });

const statusHistorySchema = new mongoose.Schema({
  status:    { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  note:      { type: String },
}, { _id: false });

const orderSchema = new mongoose.Schema({
  orderId: {
    type: String,
    default: () => `SH-${uuidv4().split('-')[0].toUpperCase()}`,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  items: {
    type: [orderItemSchema],
    validate: [arr => arr.length > 0, 'Order must contain at least one item'],
  },

  // Pricing
  subtotal:       { type: Number, required: true },
  deliveryFee:    { type: Number, default: 500 },    // in local currency
  tax:            { type: Number, default: 0 },
  discount:       { type: Number, default: 0 },
  totalAmount:    { type: Number, required: true },

  // Delivery
  deliveryAddress: { type: deliveryAddressSchema, required: true },
  deliveryNotes:   { type: String, maxlength: 300 },
  estimatedTime:   { type: Number, default: 45 },    // minutes

  // Payment
  paymentMethod:   {
    type: String,
    enum: ['paystack', 'flutterwave', 'stripe', 'cash'],
    default: 'cash',
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending',
  },
  paymentResult: paymentResultSchema,

  // Order status
  status: {
    type: String,
    enum: ['pending', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'],
    default: 'pending',
  },
  statusHistory: [statusHistorySchema],

  cancelReason: { type: String },
  deliveredAt:  { type: Date },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
});

// ── Pre-save: push status to history ─────────────────────
orderSchema.pre('save', function (next) {
  if (this.isModified('status')) {
    this.statusHistory.push({ status: this.status });
  }
  next();
});

// ── Index ────────────────────────────────────────────────
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ orderId: 1 });
orderSchema.index({ status: 1 });

module.exports = mongoose.model('Order', orderSchema);
