require('dotenv').config();

const express = require('express');
const cors = require('cors');

// Routes
const healthRoutes      = require('./routes/healthRoutes');
const authRoutes        = require('./routes/authRoutes');
const categoryRoutes    = require('./routes/categoryRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const budgetRoutes      = require('./routes/budgetRoutes');
const goalRoutes        = require('./routes/goalRoutes');
const reportRoutes      = require('./routes/reportRoutes');
const integrityRoutes   = require('./routes/integrityRoutes');
const aiRoutes          = require('./routes/aiRoutes');

// Middleware
const { errorMiddleware, notFoundMiddleware } = require('./middleware/errorMiddleware');

const defaultOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
];

const configuredOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const allowedOrigins = Array.from(new Set([...defaultOrigins, ...configuredOrigins]));

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps, server-to-server, or curl)
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    if (process.env.NODE_ENV !== 'production') {
      if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }
    }

    const err = new Error('CORS request from unauthorized origin blocked.');
    err.statusCode = 403;
    return callback(err);
  },
  credentials: false,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

const app = express();
app.set('trust proxy', 1);

// ── Security headers & global middleware ──────────────────────
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  next();
});
app.use(cors(corsOptions));
app.use(express.json({ limit: '100kb' }));

// ── API routes ───────────────────────────────────────────────
app.use('/api/health',       healthRoutes);
app.use('/api/auth',         authRoutes);
app.use('/api/categories',   categoryRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/budgets',      budgetRoutes);
app.use('/api/goals',        goalRoutes);
app.use('/api/reports',      reportRoutes);
app.use('/api/integrity',    integrityRoutes);
app.use('/api/ai',           aiRoutes);

// ── Error handling ───────────────────────────────────────────
app.use(notFoundMiddleware);
app.use(errorMiddleware);

// ── Start ────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Backend server running on http://localhost:${PORT}`);
  });
}

module.exports = app;
