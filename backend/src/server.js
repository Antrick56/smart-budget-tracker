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

const app = express();

// ── Global middleware ────────────────────────────────────────
app.use(cors());
app.use(express.json());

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

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
