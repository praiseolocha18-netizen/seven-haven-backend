/**
 * controllers/foodController.js
 * Food CRUD, search, filter, pagination, reviews
 */

const path = require('path');
const fs   = require('fs');
const { validationResult } = require('express-validator');
const Food = require('../models/Food');
const { asyncHandler, paginate, buildFoodQuery, buildSort, getImageUrl } = require('../utils/helpers');

// ── GET /api/foods ─────────────────────────────────────────
const getFoods = asyncHandler(async (req, res) => {
  const filter = buildFoodQuery(req.query);
  const sort   = buildSort(req.query.sort, { createdAt: -1 });

  const total = await Food.countDocuments(filter);
  const { skip, limit, meta } = paginate(req.query.page, req.query.limit || 12, total);

  const foods = await Food.find(filter)
    .sort(sort)
    .skip(skip)
    .limit(limit)
    .select('-reviews');   // omit review array in list view for performance

  res.json({ success: true, pagination: meta, foods });
});

// ── GET /api/foods/:id ────────────────────────────────────
const getFoodById = asyncHandler(async (req, res) => {
  const food = await Food.findById(req.params.id)
    .populate('reviews.user', 'name avatar');

  if (!food) return res.status(404).json({ success: false, message: 'Food item not found.' });

  res.json({ success: true, food });
});

// ── GET /api/foods/featured ───────────────────────────────
const getFeaturedFoods = asyncHandler(async (req, res) => {
  const foods = await Food.find({ isFeatured: true, isAvailable: true })
    .sort({ rating: -1 })
    .limit(8)
    .select('-reviews');

  res.json({ success: true, count: foods.length, foods });
});

// ── GET /api/foods/categories ─────────────────────────────
const getCategories = asyncHandler(async (req, res) => {
  const categories = await Food.aggregate([
    { $match: { isAvailable: true } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $project: { _id: 0, category: '$_id', count: 1 } },
  ]);
  res.json({ success: true, categories });
});

// ── POST /api/foods  (admin) ──────────────────────────────
const createFood = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const {
    name, description, category, price, discountPrice,
    preparationTime, calories, tags, isAvailable, isFeatured,
  } = req.body;

  const image = req.file ? req.file.filename : '';

  const food = await Food.create({
    name, description, category,
    price:           parseFloat(price),
    discountPrice:   discountPrice ? parseFloat(discountPrice) : 0,
    preparationTime: preparationTime ? parseInt(preparationTime) : 20,
    calories:        calories ? parseInt(calories) : 0,
    tags:            tags ? (Array.isArray(tags) ? tags : tags.split(',').map(t => t.trim())) : [],
    image,
    isAvailable: isAvailable !== 'false',
    isFeatured:  isFeatured === 'true',
    createdBy: req.user._id,
  });

  res.status(201).json({ success: true, message: 'Food item created.', food });
});

// ── PUT /api/foods/:id  (admin) ───────────────────────────
const updateFood = asyncHandler(async (req, res) => {
  const food = await Food.findById(req.params.id);
  if (!food) return res.status(404).json({ success: false, message: 'Food item not found.' });

  const fields = [
    'name', 'description', 'category', 'price', 'discountPrice',
    'preparationTime', 'calories', 'isAvailable', 'isFeatured',
  ];
  fields.forEach(f => {
    if (req.body[f] !== undefined) food[f] = req.body[f];
  });

  if (req.body.tags) {
    food.tags = Array.isArray(req.body.tags)
      ? req.body.tags
      : req.body.tags.split(',').map(t => t.trim());
  }

  if (req.file) {
    // Delete old image
    if (food.image) {
      const oldPath = path.join(__dirname, '..', 'uploads', food.image);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
    food.image = req.file.filename;
  }

  await food.save();
  res.json({ success: true, message: 'Food item updated.', food });
});

// ── DELETE /api/foods/:id  (admin) ────────────────────────
const deleteFood = asyncHandler(async (req, res) => {
  const food = await Food.findById(req.params.id);
  if (!food) return res.status(404).json({ success: false, message: 'Food item not found.' });

  // Remove image file
  if (food.image) {
    const imgPath = path.join(__dirname, '..', 'uploads', food.image);
    if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
  }

  await food.deleteOne();
  res.json({ success: true, message: 'Food item deleted.' });
});

// ── POST /api/foods/:id/reviews ───────────────────────────
const addReview = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5.' });
  }

  const food = await Food.findById(req.params.id);
  if (!food) return res.status(404).json({ success: false, message: 'Food item not found.' });

  const alreadyReviewed = food.reviews.find(
    r => r.user.toString() === req.user._id.toString()
  );
  if (alreadyReviewed) {
    return res.status(400).json({ success: false, message: 'You have already reviewed this item.' });
  }

  food.reviews.push({
    user:    req.user._id,
    name:    req.user.name,
    rating:  parseInt(rating),
    comment,
  });

  food.calcAvgRating();
  await food.save();

  res.status(201).json({ success: true, message: 'Review added.', rating: food.rating, numReviews: food.numReviews });
});

// ── PATCH /api/foods/:id/toggle-availability  (admin) ─────
const toggleAvailability = asyncHandler(async (req, res) => {
  const food = await Food.findById(req.params.id);
  if (!food) return res.status(404).json({ success: false, message: 'Food item not found.' });

  food.isAvailable = !food.isAvailable;
  await food.save();

  res.json({
    success: true,
    message: `Item marked as ${food.isAvailable ? 'available' : 'unavailable'}.`,
    isAvailable: food.isAvailable,
  });
});

module.exports = {
  getFoods,
  getFoodById,
  getFeaturedFoods,
  getCategories,
  createFood,
  updateFood,
  deleteFood,
  addReview,
  toggleAvailability,
};
