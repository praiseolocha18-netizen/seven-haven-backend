# Seven Haven — Backend API

Production-grade REST API for the Seven Haven luxury food ordering platform.

**Stack:** Node.js · Express.js · MongoDB (Mongoose) · JWT · bcrypt · Multer · Nodemailer

---

## Quick Start

### 1. Install dependencies

```bash
cd savory-backend
npm install
```

### 2. Configure environment

```bash
cp .env .env.local   # or just edit .env directly
```

Edit `.env` with your values:

| Variable | Description |
|---|---|
| `MONGO_URI` | MongoDB connection string (local or Atlas) |
| `JWT_SECRET` | Long random secret string |
| `EMAIL_USER / EMAIL_PASS` | Gmail credentials (use App Password) |
| `PAYSTACK_SECRET_KEY` | From your Paystack dashboard |
| `FLW_SECRET_KEY` | From your Flutterwave dashboard |
| `STRIPE_SECRET_KEY` | From your Stripe dashboard |
| `FRONTEND_URL` | Your frontend URL (for CORS + email links) |

### 3. Seed the database

```bash
npm run seed
```

This inserts 10 sample food items and creates an admin account:
- **Email:** `admin@sevenhaven.ng`
- **Password:** `Admin@1234`

To wipe all data:
```bash
node utils/seeder.js --destroy
```

### 4. Start the server

```bash
# Development (auto-restart)
npm run dev

# Production
npm start
```

Server runs on `http://localhost:5000`.

---

## API Reference

### Base URL
```
http://localhost:5000/api
```

### Authentication
All protected endpoints require a Bearer token:
```
Authorization: Bearer <your_jwt_token>
```

---

### Auth Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | — | Register new user |
| POST | `/auth/login` | — | Login + get token |
| GET | `/auth/me` | ✅ | Get current user |
| POST | `/auth/forgot-password` | — | Send reset email |
| PUT | `/auth/reset-password/:token` | — | Reset password |

**Register body:**
```json
{
  "name": "James Anderson",
  "email": "james@email.com",
  "password": "MyPassword1!",
  "phone": "+234 801 234 5678"
}
```

**Login response:**
```json
{
  "success": true,
  "token": "eyJhbGci...",
  "user": { "_id": "...", "name": "James", "email": "...", "role": "customer" }
}
```

---

### Food Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/foods` | — | Get all foods (paginated) |
| GET | `/foods?search=burger&category=Burgers&sort=-rating&page=1&limit=12` | — | Search & filter |
| GET | `/foods/featured` | — | Get featured foods |
| GET | `/foods/categories` | — | Get all categories with counts |
| GET | `/foods/:id` | — | Get single food (with reviews) |
| POST | `/foods` | Admin | Create food (multipart/form-data) |
| PUT | `/foods/:id` | Admin | Update food |
| DELETE | `/foods/:id` | Admin | Delete food |
| POST | `/foods/:id/reviews` | ✅ | Add a review |
| PATCH | `/foods/:id/toggle-availability` | Admin | Toggle available |

**Query params for GET /foods:**
- `search` — text search
- `category` — filter by category name
- `minPrice` / `maxPrice`
- `sort` — e.g. `price`, `-rating`, `-createdAt`
- `page`, `limit`
- `available=true`, `featured=true`

---

### Cart Endpoints (all require auth)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/cart` | Get current cart |
| POST | `/cart/add` | Add item `{ foodId, quantity }` |
| PUT | `/cart/update` | Update qty `{ itemId, quantity }` |
| DELETE | `/cart/remove/:itemId` | Remove item |
| DELETE | `/cart/clear` | Clear cart |
| POST | `/cart/promo` | Apply promo code `{ code }` |

**Valid promo codes:** `SEVEN20` (20%) · `WELCOME10` (10%) · `VIP30` (30%)

---

### Order Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/orders` | ✅ | Place order from cart |
| GET | `/orders/:id` | ✅ | Get order by ID |
| GET | `/orders/track/:orderId` | ✅ | Track by order code |
| PATCH | `/orders/:id/cancel` | ✅ | Cancel pending order |
| GET | `/orders` | Admin | Get all orders |
| PATCH | `/orders/:id/status` | Admin | Update order status |

**Place order body:**
```json
{
  "deliveryAddress": {
    "street": "14 Victoria Island",
    "city": "Lagos",
    "state": "Lagos",
    "phone": "+234 801 234 5678"
  },
  "paymentMethod": "paystack",
  "deliveryNotes": "Gate code is 1234"
}
```

**Order statuses:** `pending` → `preparing` → `out_for_delivery` → `delivered` / `cancelled`

---

### Payment Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/payments/paystack/initialize` | ✅ | Init Paystack payment |
| GET | `/payments/paystack/verify/:ref` | ✅ | Verify Paystack |
| POST | `/payments/paystack/webhook` | — | Paystack webhook (sig-verified) |
| POST | `/payments/flutterwave/initialize` | ✅ | Init Flutterwave |
| GET | `/payments/flutterwave/verify/:txId` | ✅ | Verify Flutterwave |
| POST | `/payments/stripe/create-intent` | ✅ | Create Stripe PaymentIntent |
| GET | `/payments/transactions` | ✅ | Get transaction history |

---

### Admin Endpoints (all require Admin role)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/admin/dashboard` | Full dashboard stats |
| GET | `/admin/analytics/revenue?year=2025` | Monthly revenue |
| GET | `/admin/analytics/popular-foods` | Top-selling items |
| GET | `/admin/analytics/orders-by-status` | Order status breakdown |
| GET | `/admin/users` | All users (paginated) |
| GET | `/admin/users/:id` | Single user + stats |
| PATCH | `/admin/users/:id/toggle-active` | Activate/deactivate |
| DELETE | `/admin/users/:id` | Delete user |

---

## Project Structure

```
savory-backend/
├── config/
│   └── db.js                 MongoDB connection
├── controllers/
│   ├── authController.js     Register, login, password reset
│   ├── userController.js     Profile, addresses, orders
│   ├── foodController.js     CRUD, search, reviews
│   ├── cartController.js     Cart management
│   ├── orderController.js    Place, track, cancel, admin status
│   ├── paymentController.js  Paystack, Flutterwave, Stripe
│   └── adminController.js    Analytics, user management
├── models/
│   ├── User.js               User + addresses schema
│   ├── Food.js               Food + reviews schema
│   ├── Order.js              Order + status history
│   ├── Cart.js               Cart + totals auto-calc
│   └── Transaction.js        Payment transaction records
├── routes/
│   ├── authRoutes.js
│   ├── userRoutes.js
│   ├── foodRoutes.js
│   ├── cartRoutes.js
│   ├── orderRoutes.js
│   ├── paymentRoutes.js
│   └── adminRoutes.js
├── middleware/
│   ├── authMiddleware.js     JWT protect, adminOnly, optionalAuth
│   ├── errorMiddleware.js    Global error handler + 404
│   └── uploadMiddleware.js   Multer image uploads
├── utils/
│   ├── generateToken.js      JWT sign
│   ├── sendEmail.js          Nodemailer + HTML templates
│   ├── helpers.js            paginate, buildSort, asyncHandler
│   └── seeder.js             Database seeder
├── uploads/                  Uploaded food images
├── server.js                 Entry point
├── package.json
├── .env
└── README.md
```

---

## Security

- Passwords hashed with **bcrypt** (12 salt rounds)
- JWT secrets stored in `.env` — never committed
- All sensitive routes protected with `protect` middleware
- Admin routes double-guarded with `adminOnly`
- All inputs validated with **express-validator**
- Duplicate email registration blocked at DB level (unique index)
- Paystack webhook verified with **HMAC SHA-512** signature
- File uploads limited to image types + 5MB max

---

## Connecting the Frontend

The frontend's `js/api.js` file provides ready-to-use functions for every endpoint.
Set `API_BASE` in `api.js` to your backend URL:

```javascript
// js/api.js
const API_BASE = 'http://localhost:5000/api';  // development
// const API_BASE = 'https://api.sevenhaven.ng/api';  // production
```

Then use anywhere in `script.js`:
```javascript
// Login
const { token, user } = await loginUser(email, password);

// Add to cart
await CartAPI.add(foodId, 2);

// Place order
const { order } = await OrderAPI.place({ deliveryAddress, paymentMethod: 'paystack' });

// Admin dashboard
const { stats } = await AdminAPI.getDashboard();
```
