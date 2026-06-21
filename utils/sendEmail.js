/**
 * utils/sendEmail.js
 * Nodemailer email sender with HTML templates
 */

const nodemailer = require('nodemailer');

// ── Transporter ───────────────────────────────────────────
const createTransporter = () => {
  return nodemailer.createTransport({
    host:   process.env.EMAIL_HOST   || 'smtp.gmail.com',
    port:   parseInt(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

// ── Base HTML wrapper ─────────────────────────────────────
const baseTemplate = (content) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <style>
    body { margin:0; padding:0; font-family:'DM Sans',Arial,sans-serif; background:#0D0D0D; color:#F5EFE0; }
    .wrapper { max-width:560px; margin:40px auto; background:#141414; border-radius:16px; overflow:hidden; border:1px solid rgba(201,168,76,0.2); }
    .header { background:linear-gradient(135deg,#9A7A2C,#C9A84C,#E5C76B,#C9A84C); padding:32px 40px; text-align:center; }
    .header h1 { margin:0; font-size:28px; font-family:Georgia,serif; color:#070707; letter-spacing:0.04em; }
    .header p  { margin:6px 0 0; font-size:13px; color:#3A2C0A; }
    .body  { padding:36px 40px; }
    .body h2   { font-family:Georgia,serif; color:#C9A84C; font-size:22px; margin:0 0 12px; }
    .body p    { color:#C8BFA8; font-size:15px; line-height:1.7; margin:0 0 14px; }
    .btn  { display:inline-block; padding:14px 32px; background:linear-gradient(135deg,#9A7A2C,#C9A84C); color:#070707; text-decoration:none; border-radius:8px; font-weight:700; font-size:15px; margin:8px 0; }
    .divider { border:none; border-top:1px solid rgba(201,168,76,0.15); margin:24px 0; }
    .info-box { background:rgba(201,168,76,0.06); border:1px solid rgba(201,168,76,0.15); border-radius:10px; padding:20px; margin:20px 0; }
    .info-row { display:flex; justify-content:space-between; padding:7px 0; border-bottom:1px solid rgba(255,255,255,0.05); font-size:14px; }
    .info-row:last-child { border-bottom:none; }
    .label { color:#777; }
    .value { color:#F5EFE0; font-weight:600; }
    .footer { padding:20px 40px; background:#0D0D0D; text-align:center; }
    .footer p { font-size:12px; color:#555; margin:4px 0; }
    .footer a { color:#C9A84C; text-decoration:none; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <h1>🍽 Seven Haven</h1>
      <p>Premium Food Ordering</p>
    </div>
    <div class="body">${content}</div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} Seven Haven. All rights reserved.</p>
      <p><a href="#">Unsubscribe</a> · <a href="#">Privacy Policy</a></p>
    </div>
  </div>
</body>
</html>`;

// ── Templates ─────────────────────────────────────────────
const templates = {
  welcome: (name) => baseTemplate(`
    <h2>Welcome, ${name}! 🎉</h2>
    <p>Your Seven Haven account has been created. We're thrilled to have you join our family of food lovers.</p>
    <p>Explore our curated menu of premium dishes — from wood-fired pizzas to freshly caught seafood.</p>
    <a href="${process.env.FRONTEND_URL || '#'}" class="btn">Explore the Menu</a>
    <hr class="divider"/>
    <p style="font-size:13px;color:#555;">If you didn't create this account, please ignore this email.</p>
  `),

  orderConfirmation: (name, order) => baseTemplate(`
    <h2>Order Confirmed! ✅</h2>
    <p>Hi ${name}, your order has been received and our chefs are getting started.</p>
    <div class="info-box">
      <div class="info-row"><span class="label">Order ID</span><span class="value">${order.orderId}</span></div>
      <div class="info-row"><span class="label">Items</span><span class="value">${order.items.length} item(s)</span></div>
      <div class="info-row"><span class="label">Total</span><span class="value">₦${order.totalAmount?.toLocaleString()}</span></div>
      <div class="info-row"><span class="label">Payment</span><span class="value">${order.paymentMethod?.toUpperCase()}</span></div>
      <div class="info-row"><span class="label">Est. Delivery</span><span class="value">${order.estimatedTime || 45} mins</span></div>
    </div>
    <p>Track your order in real time from your dashboard.</p>
    <a href="${process.env.FRONTEND_URL || '#'}/orders" class="btn">Track My Order</a>
  `),

  orderDelivered: (name, order) => baseTemplate(`
    <h2>Order Delivered! 🚀</h2>
    <p>Hi ${name}, your order <strong style="color:#C9A84C">${order.orderId}</strong> has been delivered. Enjoy your meal!</p>
    <p>We'd love to hear from you — please take a moment to leave a review.</p>
    <a href="${process.env.FRONTEND_URL || '#'}/menu" class="btn">Leave a Review</a>
  `),

  passwordReset: (name, resetUrl) => baseTemplate(`
    <h2>Password Reset Request</h2>
    <p>Hi ${name}, we received a request to reset your Seven Haven password.</p>
    <p>Click the button below to set a new password. This link expires in <strong>10 minutes</strong>.</p>
    <a href="${resetUrl}" class="btn">Reset My Password</a>
    <hr class="divider"/>
    <p style="font-size:13px;color:#555;">If you didn't request a password reset, please ignore this email and your password will remain unchanged.</p>
  `),
};

// ── Main send function ────────────────────────────────────
/**
 * @param {Object} options
 * @param {string} options.to      - recipient email
 * @param {string} options.subject - email subject
 * @param {string} options.html    - HTML body (use templates above)
 */
const sendEmail = async (options) => {
  // Don't crash the app if email fails in dev
  if (process.env.NODE_ENV === 'development' && !process.env.EMAIL_USER) {
    console.log(`📧  [DEV] Email skipped (no EMAIL_USER set)`);
    console.log(`   To: ${options.to} | Subject: ${options.subject}`);
    return;
  }

  const transporter = createTransporter();
  await transporter.sendMail({
    from:    process.env.EMAIL_FROM || 'Seven Haven <no-reply@sevenhaven.ng>',
    to:      options.to,
    subject: options.subject,
    html:    options.html,
  });
};

module.exports = { sendEmail, templates };
