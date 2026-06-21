/**
 * models/Cart.js
 * Shopping cart schema — one per user
 */

const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
  food: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Food',
    required: true,
  },
  name:     { type: String, required: true },
  image:    { type: String },
  price:    { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1, default: 1 },
  subtotal: { type: Number, required: true },
}, { _id: true });

const cartSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
  },
  items: [cartItemSchema],

  // Pricing
  subtotal:    { type: Number, default: 0 },
  deliveryFee: { type: Number, default: 500 },
  tax:         { type: Number, default: 0 },
  totalPrice:  { type: Number, default: 0 },

  // Promo
  promoCode:   { type: String },
  discount:    { type: Number, default: 0 },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
});

// ── Pre-save: recalculate totals ─────────────────────────
cartSchema.pre('save', function (next) {
  this.subtotal = this.items.reduce((sum, item) => sum + item.subtotal, 0);
  this.tax      = parseFloat((this.subtotal * 0.075).toFixed(2));   // 7.5% VAT
  this.totalPrice = parseFloat(
    (this.subtotal + this.deliveryFee + this.tax - this.discount).toFixed(2)
  );
  next();
});

// ── Instance method: find item ───────────────────────────
cartSchema.methods.findItem = function (foodId) {
  return this.items.find(item => item.food.toString() === foodId.toString());
};

module.exports = mongoose.model('Cart', cartSchema);
