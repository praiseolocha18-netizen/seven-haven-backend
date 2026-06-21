/**
 * routes/orderRoutes.js
 */

const express = require('express');
const router  = express.Router();
const {
  placeOrder, getOrderById, trackOrder, cancelOrder,
  updateOrderStatus, getAllOrders,
} = require('../controllers/orderController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.use(protect);

router.post('/',                          placeOrder);
router.get('/track/:orderId',             trackOrder);
router.get('/:id',                        getOrderById);
router.patch('/:id/cancel',              cancelOrder);

// Admin
router.get('/',                           adminOnly, getAllOrders);
router.patch('/:id/status',              adminOnly, updateOrderStatus);

module.exports = router;
