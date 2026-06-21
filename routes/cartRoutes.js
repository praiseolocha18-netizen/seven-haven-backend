/**
 * routes/cartRoutes.js
 */

const express = require('express');
const router  = express.Router();
const { getCart, addToCart, updateCartItem, removeFromCart, clearCart, applyPromoCode } = require('../controllers/cartController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);  // all cart routes are protected

router.get('/',              getCart);
router.post('/add',          addToCart);
router.put('/update',        updateCartItem);
router.delete('/remove/:itemId', removeFromCart);
router.delete('/clear',      clearCart);
router.post('/promo',        applyPromoCode);

module.exports = router;
