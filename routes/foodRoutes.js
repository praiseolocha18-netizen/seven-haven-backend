/**
 * routes/foodRoutes.js
 */

const express = require('express');
const router  = express.Router();
const { body } = require('express-validator');
const {
  getFoods, getFoodById, getFeaturedFoods, getCategories,
  createFood, updateFood, deleteFood, addReview, toggleAvailability,
} = require('../controllers/foodController');
const { protect, adminOnly }  = require('../middleware/authMiddleware');
const { handleUploadSingle }  = require('../middleware/uploadMiddleware');

const foodRules = [
  body('name').trim().notEmpty().withMessage('Name is required.'),
  body('description').trim().notEmpty().withMessage('Description is required.'),
  body('category').notEmpty().withMessage('Category is required.'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number.'),
];

// Public routes
router.get('/',                    getFoods);
router.get('/featured',            getFeaturedFoods);
router.get('/categories',          getCategories);
router.get('/:id',                 getFoodById);

// Protected routes
router.post('/:id/reviews',        protect, addReview);

// Admin-only routes
router.post('/',                   protect, adminOnly, handleUploadSingle, foodRules, createFood);
router.put('/:id',                 protect, adminOnly, handleUploadSingle, updateFood);
router.delete('/:id',              protect, adminOnly, deleteFood);
router.patch('/:id/toggle-availability', protect, adminOnly, toggleAvailability);

module.exports = router;
