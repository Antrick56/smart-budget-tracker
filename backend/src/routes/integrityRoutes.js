/**
 * integrityRoutes.js
 *
 * Routes for the blockchain integrity verification API.
 * All routes require authentication via authMiddleware.
 *
 * Registered at: /api/integrity
 */

const express = require('express');
const { authMiddleware } = require('../middleware/authMiddleware');
const { getRecord, verifyRecord, getStatus } = require('../controllers/integrityController');

const router = express.Router();

// All integrity routes require a valid JWT
router.use(authMiddleware);

// GET /api/integrity/status - Check blockchain node connectivity and contract deployment
router.get('/status', getStatus);

// IMPORTANT: /verify/:transactionId must be declared BEFORE /:transactionId
// to prevent Express from matching "verify" as a transactionId param.

const { rateLimit } = require('../middleware/rateLimitMiddleware');

const verifyLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  message: 'Integrity verification rate limit reached. Please wait a moment.',
});

// GET /api/integrity/verify/:transactionId
// Re-compute hash, check against blockchain, return VERIFIED / TAMPERED / etc.
router.get('/verify/:transactionId', verifyLimiter, verifyRecord);

// GET /api/integrity/:transactionId
// Return the local blockchain_records entry (no blockchain call).
router.get('/:transactionId', getRecord);

module.exports = router;
