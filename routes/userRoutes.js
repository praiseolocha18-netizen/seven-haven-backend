/**
 * routes/userRoutes.js
 */

const express = require('express');
const router  = express.Router();
const {
  getProfile, updateProfile, changePassword,
  addAddress, updateAddress, deleteAddress, getMyOrders,
} = require('../controllers/userController');
const { protect }             = require('../middleware/authMiddleware');
const { handleUploadSingle }  = require('../middleware/uploadMiddleware');

router.use(protect);   // all user routes require auth

router.get('/profile',           getProfile);
router.put('/profile',           handleUploadSingle, updateProfile);
router.put('/change-password',   changePassword);
router.get('/orders',            getMyOrders);

// Addresses
router.post('/addresses',        addAddress);
router.put('/addresses/:id',     updateAddress);
router.delete('/addresses/:id',  deleteAddress);

module.exports = router;
