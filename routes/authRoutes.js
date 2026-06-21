/**
 * routes/authRoutes.js
 */

const express = require('express');
const router  = express.Router();
const { body } = require('express-validator');
const { register, login, getMe, forgotPassword, resetPassword } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// Validation rules
const registerRules = [
  body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters.'),
  body('email').isEmail().normalizeEmail().withMessage('Enter a valid email.'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
];
const loginRules = [
  body('email').isEmail().normalizeEmail().withMessage('Enter a valid email.'),
  body('password').notEmpty().withMessage('Password is required.'),
];

router.post('/register', registerRules, register);
router.post('/login',    loginRules,    login);
router.get('/me',        protect,       getMe);
router.post('/forgot-password',         forgotPassword);
router.put('/reset-password/:token',    resetPassword);

module.exports = router;
