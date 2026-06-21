/**
 * routes/adminRoutes.js
 */

const express = require('express');
const router  = express.Router();
const {
  getDashboard,
  getRevenueAnalytics,
  getPopularFoods,
  getOrdersByStatus,
  getAllUsers,
  getUserById,
  toggleUserActive,
  deleteUser,
} = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.use(protect, adminOnly);   // all admin routes require admin role

// Dashboard & Analytics
router.get('/dashboard',                  getDashboard);
router.get('/analytics/revenue',          getRevenueAnalytics);
router.get('/analytics/popular-foods',    getPopularFoods);
router.get('/analytics/orders-by-status', getOrdersByStatus);

// Users
router.get('/users',              getAllUsers);
router.get('/users/:id',          getUserById);
router.patch('/users/:id/toggle-active', toggleUserActive);
router.delete('/users/:id',       deleteUser);

module.exports = router;
