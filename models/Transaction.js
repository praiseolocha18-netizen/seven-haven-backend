/**
 * models/Transaction.js
 * Payment transaction records
 */

const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  user:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  order:     { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  provider:  { type: String, enum: ['paystack', 'flutterwave', 'stripe', 'cash'], required: true },
  reference: { type: String, required: true },
  amount:    { type: Number, required: true },
  currency:  { type: String, default: 'NGN' },
  status:    {
    type: String,
    enum: ['pending', 'success', 'failed', 'abandoned', 'reversed'],
    default: 'pending',
  },
  metadata:  { type: mongoose.Schema.Types.Mixed },
  paidAt:    { type: Date },
}, { timestamps: true });

transactionSchema.index({ reference: 1 });
transactionSchema.index({ user: 1 });
transactionSchema.index({ order: 1 });

module.exports = mongoose.model('Transaction', transactionSchema);
