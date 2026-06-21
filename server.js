/**
 * ============================================================
 *  SAVORY HAVEN — Backend Server
 *  server.js | Main entry point
 * ============================================================
 */

const express    = require('express');
const mongoose   = require('mongoose');
const cors       = require('cors');
const path       = require('path');
require('dotenv').config();

// ── Route imports ─────────────────────────────────────────
const authRoutes    = require('./routes/authRoutes');
const userRoutes    = require('./routes/userRoutes');
const foodRoutes    = require('./routes/foodRoutes');
const orderRoutes   = require('./routes/orderRoutes');
const cartRoutes    = require('./routes/cartRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const adminRoutes   = require('./routes/adminRoutes');

// ── Middleware imports ────────────────────────────────────
const { errorHandler, notFound } = require('./middleware/errorMiddleware');

// ── Database connection ───────────────────────────────────
const connectDB = require('./config/db');
connectDB();

// ── App init ──────────────────────────────────────────────
const app = express();

// ── CORS ──────────────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// ── Body parsers ──────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Static uploads folder ────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Health check ─────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: '🍽️  Seven Haven API is running',
    version: '1.0.0',
    environment: process.env.NODE_ENV,
  });
});

// ── API Routes ────────────────────────────────────────────
app.use('/api/auth',     authRoutes);
app.use('/api/users',    userRoutes);
app.use('/api/foods',    foodRoutes);
app.use('/api/orders',   orderRoutes);
app.use('/api/cart',     cartRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin',    adminRoutes);

// ── Error handling ────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ── Start server ──────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🚀  Seven Haven API running on port ${PORT}`);
  console.log(`📌  Environment : ${process.env.NODE_ENV}`);
  console.log(`🌐  URL         : http://localhost:${PORT}\n`);
});

module.exports = app;
