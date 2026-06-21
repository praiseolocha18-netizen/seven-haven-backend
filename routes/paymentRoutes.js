/**
 * routes/paymentRoutes.js
 */

const express = require('express');
const router  = express.Router();
const {
  paystackInitialize, paystackVerify, paystackWebhook,
  flutterwaveInitialize, flutterwaveVerify,
  stripeCreateIntent,
  getTransactions,
} = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

// Webhook — no auth (verified by signature)
router.post('/paystack/webhook', express.raw({ type: 'application/json' }), paystackWebhook);

// Protected routes
router.use(protect);

// Paystack
router.post('/paystack/initialize',       paystackInitialize);
router.get('/paystack/verify/:reference', paystackVerify);

// Flutterwave
router.post('/flutterwave/initialize',    flutterwaveInitialize);
router.get('/flutterwave/verify/:txId',   flutterwaveVerify);

// Stripe
router.post('/stripe/create-intent',      stripeCreateIntent);

// Transactions
router.get('/transactions',               getTransactions);

module.exports = router;
