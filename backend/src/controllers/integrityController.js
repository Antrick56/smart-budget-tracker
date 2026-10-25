/**
 * integrityController.js
 *
 * HTTP controllers for the blockchain integrity API.
 *
 * All routes require authentication (authMiddleware) and enforce ownership:
 * users can only view / verify their own transaction integrity records.
 *
 * Endpoints:
 *   GET /api/integrity/:transactionId          → get local integrity record
 *   GET /api/integrity/verify/:transactionId   → verify against blockchain
 */

const { supabase } = require('../config/supabase');
const {
  getIntegrityRecord,
  verifyTransactionIntegrity,
  getNodeStatus,
} = require('../services/integrityService');

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Verify that the transaction exists and belongs to req.user.id.
 * Returns the transaction row or throws an appropriate HTTP error.
 */
async function getOwnedTransaction(userId, transactionId) {
  const { data, error } = await supabase
    .from('transactions')
    .select('id, user_id, category_id, amount, type, date, created_at')
    .eq('id', transactionId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;

  if (!data) {
    const err = new Error('Transaction not found or access denied.');
    err.statusCode = 404;
    throw err;
  }

  return data;
}

// ── Controllers ───────────────────────────────────────────────────────────────

/**
 * GET /api/integrity/:transactionId
 *
 * Returns the local blockchain_records entry for the transaction.
 * Does NOT call the blockchain node — fast, local DB only.
 */
async function getRecord(req, res, next) {
  try {
    const transactionId = parseInt(req.params.transactionId, 10);
    if (!transactionId || transactionId < 1) {
      return res.status(400).json({ success: false, message: 'Invalid transaction ID.' });
    }

    // Ownership check
    await getOwnedTransaction(req.user.id, transactionId);

    const record = await getIntegrityRecord(transactionId);

    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'No integrity record found for this transaction.',
      });
    }

    return res.json({
      success: true,
      data: {
        transaction_id:    record.transaction_id,
        record_hash:       record.record_hash,
        blockchain_tx_hash: record.blockchain_tx_hash,
        block_number:      record.block_number,
        status:            record.status,
        created_at:        record.created_at,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/integrity/verify/:transactionId
 *
 * Re-computes the canonical hash from PostgreSQL data, reads the on-chain
 * hash, and returns a verification result (VERIFIED / TAMPERED / etc.).
 */
async function verifyRecord(req, res, next) {
  try {
    const transactionId = parseInt(req.params.transactionId, 10);
    if (!transactionId || transactionId < 1) {
      return res.status(400).json({ success: false, message: 'Invalid transaction ID.' });
    }

    // Ownership check — also retrieves the transaction for hashing
    const tx = await getOwnedTransaction(req.user.id, transactionId);

    const result = await verifyTransactionIntegrity(tx);

    return res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

async function getStatus(req, res, next) {
  try {
    const data = await getNodeStatus();
    return res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = { getRecord, verifyRecord, getStatus };
