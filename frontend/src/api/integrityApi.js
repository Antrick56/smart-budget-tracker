import api from './axios';

/**
 * Fetch the local blockchain integrity record for a transaction.
 * GET /api/integrity/:transactionId
 *
 * @param {number|string} transactionId
 * @returns {Promise<object>} { success: true, data: { transaction_id, record_hash, blockchain_tx_hash, block_number, status, created_at } }
 */
export async function getIntegrityRecord(transactionId) {
  const response = await api.get(`/integrity/${transactionId}`);
  return response.data;
}

/**
 * Re-compute canonical hash from database, verify against the on-chain smart contract,
 * and return the verification result.
 * GET /api/integrity/verify/:transactionId
 *
 * @param {number|string} transactionId
 * @returns {Promise<object>} { success: true, data: { transaction_id, status, detail, record_hash, blockchain_tx_hash, block_number } }
 */
export async function verifyTransactionIntegrity(transactionId) {
  const response = await api.get(`/integrity/verify/${transactionId}`);
  return response.data;
}
