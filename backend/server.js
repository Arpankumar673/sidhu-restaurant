const express = require('express');
const dotenv = require('dotenv');
const morgan = require('morgan');
const cors = require('cors');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const cookieParser = require('cookie-parser');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const xss = require('xss-clean');
const hpp = require('hpp');
const path = require('path');

// Load env vars
dotenv.config();

const connectDB = require('./config/db');
const errorHandler = require('./middleware/error');

// Connect to database
connectDB();

const app = express();

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Cookie parser
app.use(cookieParser());

// Dev logging middleware
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Security middlewares
app.use(helmet({ contentSecurityPolicy: false }));
app.use(mongoSanitize());
app.use(xss());
app.use(hpp());
app.use(compression());

// Rate limiting strategies
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500, // General APIs
  message: { success: false, message: 'Too many requests, please try again later.' }
});

const authLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20, // Stricter for auth routes
  message: { success: false, message: 'Too many login/register attempts. Please try again in an hour.' }
});

const orderLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10, // Prevent order spam
  message: { success: false, message: 'Calm down with the orders! Please wait a few minutes.' }
});

app.use('/api/', globalLimiter);
app.use('/api/v1/auth/login', authLimiter);
app.use('/api/v1/auth/register', authLimiter);
app.use('/api/v1/orders', orderLimiter);

// CORS
app.use(cors({
  origin: [
    process.env.FRONTEND_URL,
    process.env.CLIENT_URL,
    'http://localhost:3000',
    'http://127.0.0.1:5500',
    'http://localhost:5500'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// Mount routers
app.use('/api/v1/auth', require('./routes/auth'));
app.use('/api/v1/users', require('./routes/users'));
app.use('/api/v1/menu', require('./routes/menu'));
app.use('/api/v1/orders', require('./routes/orders'));
app.use('/api/v1/reservations', require('./routes/reservations'));
app.use('/api/v1/reviews', require('./routes/reviews'));
app.use('/api/v1/subscriptions', require('./routes/subscriptions'));
app.use('/api/v1/notifications', require('./routes/notifications'));
app.use('/api/v1/payments', require('./routes/payments'));
app.use('/api/v1/gallery', require('./routes/gallery'));
app.use('/api/v1/dashboard', require('./routes/dashboard'));

// Health check
app.get('/api/v1/health', (req, res) => {
  res.json({ success: true, message: 'Sidhu Punjabi Restaurant API is running!', time: new Date() });
});

// Error handler (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`🍛 Sidhu Punjabi Restaurant Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.log(`Error: ${err.message}`);
  server.close(() => process.exit(1));
});

module.exports = app;
