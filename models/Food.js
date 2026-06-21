/**
 * models/Food.js
 * Food item schema
 */

const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  user:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name:    { type: String, required: true },
  rating:  { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, maxlength: 500 },
}, { timestamps: true });

const foodSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Food name is required'],
    trim: true,
    maxlength: [100, 'Food name cannot exceed 100 characters'],
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [1000, 'Description cannot exceed 1000 characters'],
  },
  image: {
    type: String,
    default: '',
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: [
      'Burgers', 'Pizza', 'Seafood', 'Pasta', 'Salads',
      'Soups', 'Chicken', 'Grills', 'Sushi', 'Desserts',
      'Drinks', 'Breakfast', 'Specials',
    ],
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative'],
  },
  discountPrice: {
    type: Number,
    default: 0,
  },
  preparationTime: {
    type: Number,        // in minutes
    default: 20,
  },
  calories: {
    type: Number,
    default: 0,
  },
  tags: [{ type: String, trim: true }],

  // Ratings
  reviews: [reviewSchema],
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5,
  },
  numReviews: {
    type: Number,
    default: 0,
  },

  isAvailable: { type: Boolean, default: true },
  isFeatured:  { type: Boolean, default: false },

  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// ── Indexes for search performance ───────────────────────
foodSchema.index({ name: 'text', description: 'text', tags: 'text' });
foodSchema.index({ category: 1 });
foodSchema.index({ price: 1 });
foodSchema.index({ rating: -1 });

// ── Pre-save: recalculate average rating ─────────────────
foodSchema.methods.calcAvgRating = function () {
  if (this.reviews.length === 0) {
    this.rating = 0;
    this.numReviews = 0;
  } else {
    this.numReviews = this.reviews.length;
    this.rating = parseFloat(
      (this.reviews.reduce((acc, r) => acc + r.rating, 0) / this.reviews.length).toFixed(1)
    );
  }
};

// ── Virtual: effective price (after discount) ────────────
foodSchema.virtual('effectivePrice').get(function () {
  return this.discountPrice > 0 ? this.discountPrice : this.price;
});

module.exports = mongoose.model('Food', foodSchema);
