/**
 * controllers/paymentController.js
 * Payment gateway integration structure
 * Supports: Paystack · Flutterwave · Stripe
 */

const https         = require('https');
const crypto        = require('crypto');
const Order         = require('../models/Order');
const Transaction   = require('../models/Transaction');
const { asyncHandler } = require('../utils/helpers');

// ── Utility: make HTTPS request ───────────────────────────
const httpsRequest = (options, postData = null) =>
  new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(new Error('Invalid JSON response from payment gateway.')); }
      });
    });
    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });

// ════════════════════════════════════════════════════════════
//  PAYSTACK
// ════════════════════════════════════════════════════════════

// ── POST /api/payments/paystack/initialize ────────────────
const paystackInitialize = asyncHandler(async (req, res) => {
  const { orderId, email } = req.body;
  if (!orderId || !email) {
    return res.status(400).json({ success: false, message: 'Order ID and email are required.' });
  }

  const order = await Order.findById(orderId);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

  if (order.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Not authorized.' });
  }

  const amountInKobo = Math.round(order.totalAmount * 100);  // Paystack uses kobo

  const postData = JSON.stringify({
    email,
    amount:    amountInKobo,
    reference: `SH-PS-${Date.now()}`,
    callback_url: `${process.env.FRONTEND_URL}/payment/verify`,
    metadata: {
      orderId:   order._id.toString(),
      orderCode: order.orderId,
      userId:    req.user._id.toString(),
    },
  });

  const response = await httpsRequest({
    hostname: 'api.paystack.co',
    port:     443,
    path:     '/transaction/initialize',
    method:   'POST',
    headers: {
      Authorization:  `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData),
    },
  }, postData);

  if (!response.status) {
    return res.status(400).json({ success: false, message: response.message || 'Paystack initialization failed.' });
  }

  // Record transaction
  await Transaction.create({
    user:      req.user._id,
    order:     order._id,
    provider:  'paystack',
    reference: response.data.reference,
    amount:    order.totalAmount,
    currency:  'NGN',
    status:    'pending',
    metadata:  response.data,
  });

  res.json({
    success:          true,
    authorizationUrl: response.data.authorization_url,
    accessCode:       response.data.access_code,
    reference:        response.data.reference,
  });
});

// ── GET /api/payments/paystack/verify/:reference ──────────
const paystackVerify = asyncHandler(async (req, res) => {
  const { reference } = req.params;

  const response = await httpsRequest({
    hostname: 'api.paystack.co',
    port:     443,
    path:     `/transaction/verify/${encodeURIComponent(reference)}`,
    method:   'GET',
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
    },
  });

  if (!response.status || response.data.status !== 'success') {
    return res.status(400).json({ success: false, message: 'Payment verification failed.' });
  }

  const txn = await Transaction.findOne({ reference });
  if (txn) {
    txn.status = 'success';
    txn.paidAt = new Date();
    txn.metadata = { ...txn.metadata, ...response.data };
    await txn.save();

    // Update order payment status
    if (txn.order) {
      await Order.findByIdAndUpdate(txn.order, {
        paymentStatus: 'paid',
        paymentResult: {
          provider:      'paystack',
          reference,
          transactionId: response.data.id?.toString(),
          status:        'paid',
          paidAt:        new Date(),
        },
      });
    }
  }

  res.json({ success: true, message: 'Payment verified successfully.', data: response.data });
});

// ── POST /api/payments/paystack/webhook ───────────────────
const paystackWebhook = asyncHandler(async (req, res) => {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  const hash   = crypto.createHmac('sha512', secret).update(JSON.stringify(req.body)).digest('hex');

  if (hash !== req.headers['x-paystack-signature']) {
    return res.status(400).json({ success: false, message: 'Invalid webhook signature.' });
  }

  const event = req.body;

  if (event.event === 'charge.success') {
    const { reference, status, metadata } = event.data;

    await Transaction.findOneAndUpdate({ reference }, { status: 'success', paidAt: new Date() });

    if (metadata?.orderId) {
      await Order.findByIdAndUpdate(metadata.orderId, { paymentStatus: 'paid' });
    }
  }

  res.sendStatus(200);
});

// ════════════════════════════════════════════════════════════
//  FLUTTERWAVE
// ════════════════════════════════════════════════════════════

// ── POST /api/payments/flutterwave/initialize ─────────────
const flutterwaveInitialize = asyncHandler(async (req, res) => {
  const { orderId, email, name, phone } = req.body;
  if (!orderId || !email) {
    return res.status(400).json({ success: false, message: 'Order ID and email are required.' });
  }

  const order = await Order.findById(orderId);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

  const tx_ref = `SH-FLW-${Date.now()}`;

  const postData = JSON.stringify({
    tx_ref,
    amount:    order.totalAmount,
    currency:  'NGN',
    redirect_url: `${process.env.FRONTEND_URL}/payment/verify`,
    customer: { email, name: name || req.user.name, phone_number: phone },
    customizations: {
      title:       'Seven Haven',
      description: `Payment for order ${order.orderId}`,
      logo:        `${process.env.FRONTEND_URL}/logo.png`,
    },
    meta: { order_id: order._id.toString(), order_code: order.orderId },
  });

  const response = await httpsRequest({
    hostname: 'api.flutterwave.com',
    port:     443,
    path:     '/v3/payments',
    method:   'POST',
    headers: {
      Authorization:  `Bearer ${process.env.FLW_SECRET_KEY}`,
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData),
    },
  }, postData);

  if (response.status !== 'success') {
    return res.status(400).json({ success: false, message: response.message || 'Flutterwave initialization failed.' });
  }

  await Transaction.create({
    user:      req.user._id,
    order:     order._id,
    provider:  'flutterwave',
    reference: tx_ref,
    amount:    order.totalAmount,
    currency:  'NGN',
    status:    'pending',
    metadata:  response.data,
  });

  res.json({ success: true, paymentLink: response.data.link, reference: tx_ref });
});

// ── GET /api/payments/flutterwave/verify/:txId ────────────
const flutterwaveVerify = asyncHandler(async (req, res) => {
  const { txId } = req.params;

  const response = await httpsRequest({
    hostname: 'api.flutterwave.com',
    port:     443,
    path:     `/v3/transactions/${txId}/verify`,
    method:   'GET',
    headers: {
      Authorization: `Bearer ${process.env.FLW_SECRET_KEY}`,
    },
  });

  if (response.status !== 'success' || response.data?.status !== 'successful') {
    return res.status(400).json({ success: false, message: 'Payment verification failed.' });
  }

  const { tx_ref } = response.data;
  const txn = await Transaction.findOne({ reference: tx_ref });
  if (txn) {
    txn.status   = 'success';
    txn.paidAt   = new Date();
    txn.metadata = { ...txn.metadata, ...response.data };
    await txn.save();

    if (txn.order) {
      await Order.findByIdAndUpdate(txn.order, {
        paymentStatus: 'paid',
        paymentResult: {
          provider: 'flutterwave',
          reference: tx_ref,
          transactionId: response.data.id?.toString(),
          status: 'paid',
          paidAt: new Date(),
        },
      });
    }
  }

  res.json({ success: true, message: 'Payment verified.', data: response.data });
});

// ════════════════════════════════════════════════════════════
//  STRIPE
// ════════════════════════════════════════════════════════════

// ── POST /api/payments/stripe/create-intent ───────────────
const stripeCreateIntent = asyncHandler(async (req, res) => {
  const { orderId } = req.body;
  if (!orderId) return res.status(400).json({ success: false, message: 'Order ID is required.' });

  const order = await Order.findById(orderId);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

  const amountInCents = Math.round(order.totalAmount * 100);  // Stripe: smallest unit

  const postData = JSON.stringify({
    amount:   amountInCents,
    currency: 'usd',
    metadata: {
      orderId:   order._id.toString(),
      orderCode: order.orderId,
      userId:    req.user._id.toString(),
    },
  });

  // Stripe uses form-encoded by default — using JSON for simplicity
  const stripeResponse = await httpsRequest({
    hostname: 'api.stripe.com',
    port:     443,
    path:     '/v1/payment_intents',
    method:   'POST',
    headers: {
      Authorization:  `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
  }, `amount=${amountInCents}&currency=usd&metadata[orderId]=${order._id}`);

  if (stripeResponse.error) {
    return res.status(400).json({ success: false, message: stripeResponse.error.message });
  }

  await Transaction.create({
    user:      req.user._id,
    order:     order._id,
    provider:  'stripe',
    reference: stripeResponse.id,
    amount:    order.totalAmount,
    currency:  'USD',
    status:    'pending',
    metadata:  stripeResponse,
  });

  res.json({ success: true, clientSecret: stripeResponse.client_secret });
});

// ── GET /api/payments/transactions ───────────────────────
const getTransactions = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { user: req.user._id };
  const transactions = await Transaction.find(filter)
    .populate('order', 'orderId totalAmount status')
    .sort({ createdAt: -1 })
    .limit(50);
  res.json({ success: true, count: transactions.length, transactions });
});

module.exports = {
  paystackInitialize,
  paystackVerify,
  paystackWebhook,
  flutterwaveInitialize,
  flutterwaveVerify,
  stripeCreateIntent,
  getTransactions,
};
