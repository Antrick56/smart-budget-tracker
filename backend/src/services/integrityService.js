/**
 * integrityService.js
 *
 * Responsibilities:
 *  - Canonicalise a transaction object into a deterministic JSON string.
 *  - Compute SHA-256 hash of the canonical representation.
 *  - Anchor the hash to the smart contract on the local EVM node.
 *  - Persist anchoring status in the blockchain_records table (Supabase).
 *  - Read / verify integrity records.
 *
 * Security notes:
 *  - Private keys are read from environment variables only.
 *  - Never log or expose secrets.
 *  - The canonical payload intentionally excludes: note, email, password, JWT.
 */

const { ethers } = require('ethers');
const { sha256 } = require('../utils/hash');
const { supabase } = require('../config/supabase');

// ── ABI ───────────────────────────────────────────────────────────────────────
// Minimal ABI — only the functions used by the backend service.
const CONTRACT_ABI = [
  'function anchorRecord(uint256 transactionId, bytes32 recordHash) external',
  'function getRecord(uint256 transactionId) external view returns (bytes32 recordHash, uint256 timestamp, address reporter)',
  'function verifyRecord(uint256 transactionId, bytes32 expectedHash) external view returns (bool)',
  'function recordExists(uint256 transactionId) external view returns (bool)',
];

const HARDHAT_DEV_KEY = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';

/**
 * Returns an ethers Contract instance connected with a signer wallet.
 * Returns null (with a warning) if environment variables are missing.
 */
function getContract() {
  const rpcUrl = process.env.BLOCKCHAIN_RPC_URL;
  const contractAddress = process.env.BLOCKCHAIN_CONTRACT_ADDRESS;
  const privateKey = process.env.BLOCKCHAIN_PRIVATE_KEY;

  if (!rpcUrl || !contractAddress || !privateKey) {
    console.warn(
      '[IntegrityService] Blockchain environment variables not configured. ' +
        'Set BLOCKCHAIN_RPC_URL, BLOCKCHAIN_CONTRACT_ADDRESS, and BLOCKCHAIN_PRIVATE_KEY.'
    );
    return null;
  }

  // Security check: Hardhat dev key forbidden in production
  if (
    process.env.NODE_ENV === 'production' &&
    privateKey.toLowerCase() === HARDHAT_DEV_KEY.toLowerCase()
  ) {
    console.error(
      '[IntegrityService] Security violation: Hardhat development key is strictly forbidden in production.'
    );
    return null;
  }

  try {
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const wallet = new ethers.Wallet(privateKey, provider);
    return new ethers.Contract(contractAddress, CONTRACT_ABI, wallet);
  } catch (err) {
    console.error('[IntegrityService] Failed to initialise blockchain client:', err.message);
    return null;
  }
}

/**
 * Check blockchain node availability and contract status without exposing secrets.
 */
async function getNodeStatus() {
  const rpcUrl = process.env.BLOCKCHAIN_RPC_URL;
  const contractAddress = process.env.BLOCKCHAIN_CONTRACT_ADDRESS;

  if (!rpcUrl || !contractAddress) {
    return {
      status: 'unconfigured',
      message: 'Blockchain environment variables not configured.',
      chainId: null,
      contractDeployed: false,
    };
  }

  let provider = null;
  let timeoutId = null;

  try {
    provider = new ethers.JsonRpcProvider(rpcUrl);
    const timeoutPromise = new Promise((_, reject) => {
      timeoutId = setTimeout(() => reject(new Error('RPC timeout')), 2500);
    });
    const network = await Promise.race([provider.getNetwork(), timeoutPromise]);

    const code = await Promise.race([provider.getCode(contractAddress), timeoutPromise]);
    const contractDeployed = code && code !== '0x';

    return {
      status: 'online',
      chainId: Number(network.chainId),
      networkName: network.chainId === 31337n ? 'Hardhat Local' : network.name || 'Custom EVM',
      contractDeployed,
      maskedAddress:
        contractAddress.length > 10
          ? `${contractAddress.slice(0, 6)}...${contractAddress.slice(-4)}`
          : contractAddress,
    };
  } catch {
    return {
      status: 'offline',
      message: 'Blockchain node unreachable or offline.',
      chainId: null,
      contractDeployed: false,
    };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    if (provider && typeof provider.destroy === 'function') {
      try { provider.destroy(); } catch {}
    }
  }
}

// ── Canonical payload ─────────────────────────────────────────────────────────

/**
 * Builds a deterministic canonical string from a transaction row.
 *
 * Only the minimum fields required for integrity checking are included:
 *   id, user_id, category_id, amount, type, date, created_at
 *
 * Fields intentionally excluded:
 *   note, email, password, jwt, supabase credentials
 *
 * Keys are sorted alphabetically so the string is identical regardless of
 * the order they appear in the database response.
 *
 * @param {object} tx - Transaction row from PostgreSQL.
 * @returns {string} Deterministic JSON string.
 */
function buildCanonicalPayload(tx) {
  const payload = {
    amount:      String(parseFloat(tx.amount).toFixed(2)),  // normalise numeric precision
    category_id: Number(tx.category_id),
    created_at:  tx.created_at,
    date:        tx.date,
    id:          Number(tx.id),
    type:        tx.type,
    user_id:     Number(tx.user_id),
  };

  // Alphabetical key order → deterministic serialisation
  const sortedKeys = Object.keys(payload).sort();
  const sorted = {};
  for (const k of sortedKeys) sorted[k] = payload[k];

  return JSON.stringify(sorted);
}

/**
 * Compute the SHA-256 hex string for a transaction.
 * @param {object} tx - Transaction row from PostgreSQL.
 * @returns {string} 64-character hex SHA-256 hash.
 */
function computeTransactionHash(tx) {
  return sha256(buildCanonicalPayload(tx));
}

// ── Database helpers ──────────────────────────────────────────────────────────

/**
 * Upsert the blockchain_records row with initial PENDING status.
 * Safe to call multiple times; will update the hash if the row already exists.
 */
async function upsertPending(transactionId, recordHash) {
  const { error } = await supabase
    .from('blockchain_records')
    .upsert(
      {
        transaction_id: transactionId,
        record_hash:    recordHash,
        status:         'PENDING',
      },
      { onConflict: 'transaction_id' }
    );

  if (error) {
    console.error('[IntegrityService] Failed to upsert PENDING record:', error.message);
  }
}

/**
 * Mark the blockchain_records row as CONFIRMED with the chain receipt data.
 */
async function markConfirmed(transactionId, blockchainTxHash, blockNumber) {
  const updates = { status: 'CONFIRMED' };
  if (blockchainTxHash !== null && blockchainTxHash !== undefined) {
    updates.blockchain_tx_hash = blockchainTxHash;
  }
  if (blockNumber !== null && blockNumber !== undefined) {
    updates.block_number = blockNumber;
  }

  const { error } = await supabase
    .from('blockchain_records')
    .update(updates)
    .eq('transaction_id', transactionId);

  if (error) {
    console.error('[IntegrityService] Failed to mark CONFIRMED:', error.message);
  }
}

/**
 * Mark the blockchain_records row as FAILED.
 */
async function markFailed(transactionId) {
  try {
    const { error } = await supabase
      .from('blockchain_records')
      .update({ status: 'FAILED' })
      .eq('transaction_id', transactionId);

    if (error) {
      console.error('[IntegrityService] Failed to mark FAILED:', error.message);
    }
  } catch (err) {
    console.error('[IntegrityService] Exception while marking FAILED:', err.message);
  }
}

// ── Main exported functions ───────────────────────────────────────────────────

/**
 * Asynchronously anchor a transaction on the blockchain.
 *
 * This function is intentionally non-blocking: it MUST be called with
 * `anchorTransactionAsync(tx)` — no `await` — so the HTTP response is not delayed.
 *
 * Flow:
 *  1. Compute canonical hash.
 *  2. Upsert blockchain_records with status=PENDING.
 *  3. Call smart contract anchorRecord().
 *  4. Wait for receipt → mark CONFIRMED.
 *  5. On any error → mark FAILED (no crash, no secret logged).
 *
 * @param {object} tx - The saved transaction row from PostgreSQL.
 */
async function anchorTransactionAsync(tx) {
  const transactionId = Number(tx.id);
  const contract = getContract();
  if (!contract) {
    // Blockchain integration is unconfigured or restricted; leave transaction NOT_ANCHORED
    return;
  }

  try {
    const recordHash = computeTransactionHash(tx);
    await upsertPending(transactionId, recordHash);

    // Convert hex hash string to bytes32 for the contract
    const hashBytes32 = '0x' + recordHash;

    // Check if already anchored (prevent duplicate transaction on-chain)
    const alreadyAnchored = await contract.recordExists(BigInt(transactionId));
    if (alreadyAnchored) {
      const [onChainHash] = await contract.getRecord(BigInt(transactionId));
      if (onChainHash && onChainHash.toLowerCase() === hashBytes32.toLowerCase()) {
        await markConfirmed(transactionId);
      } else {
        console.warn(`[IntegrityService] On-chain hash mismatch for transaction ${transactionId}.`);
        await markFailed(transactionId);
      }
      return;
    }

    const txResponse = await contract.anchorRecord(BigInt(transactionId), hashBytes32);
    const receipt = await txResponse.wait();

    await markConfirmed(transactionId, receipt.hash, Number(receipt.blockNumber));
    console.log(
      `[IntegrityService] Transaction ${transactionId} anchored — block ${receipt.blockNumber}`
    );
  } catch (err) {
    // Log a safe message — no secrets, no stack traces in production
    console.error(
      `[IntegrityService] Anchoring failed for transaction ${transactionId}:`,
      err.message
    );
    await markFailed(transactionId);
  }
}

/**
 * Get the local blockchain_records row for a transaction.
 * Returns null if no record exists.
 *
 * @param {number} transactionId
 */
async function getIntegrityRecord(transactionId) {
  const { data, error } = await supabase
    .from('blockchain_records')
    .select('id, transaction_id, record_hash, blockchain_tx_hash, block_number, status, created_at')
    .eq('transaction_id', transactionId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

/**
 * Verify the integrity of a transaction.
 *
 * Steps:
 *  1. Fetch transaction from PostgreSQL (caller must ensure ownership).
 *  2. Recompute canonical SHA-256 hash.
 *  3. Fetch local blockchain_records entry.
 *  4. If status is not CONFIRMED → return NOT_ANCHORED or FAILED accordingly.
 *  5. Query the smart contract for the stored on-chain hash.
 *  6. Compare recomputed hash with on-chain hash.
 *  7. Return VERIFIED or TAMPERED.
 *
 * @param {object} tx - The transaction row from PostgreSQL (already ownership-checked).
 * @returns {object} Verification result.
 */
async function verifyTransactionIntegrity(tx) {
  const transactionId = Number(tx.id);
  const recomputedHash = computeTransactionHash(tx);

  // Fetch local record
  const localRecord = await getIntegrityRecord(transactionId);

  if (!localRecord) {
    return {
      transaction_id:    transactionId,
      status:            'NOT_ANCHORED',
      detail:            'No blockchain integrity record exists for this transaction.',
      record_hash:       null,
      blockchain_tx_hash: null,
      block_number:      null,
    };
  }

  if (localRecord.status === 'PENDING') {
    return {
      transaction_id:    transactionId,
      status:            'PENDING',
      detail:            'Blockchain anchoring is in progress.',
      record_hash:       localRecord.record_hash,
      blockchain_tx_hash: localRecord.blockchain_tx_hash,
      block_number:      localRecord.block_number,
    };
  }

  if (localRecord.status === 'FAILED') {
    return {
      transaction_id:    transactionId,
      status:            'FAILED',
      detail:            'Blockchain anchoring previously failed. Re-anchor may be required.',
      record_hash:       localRecord.record_hash,
      blockchain_tx_hash: localRecord.blockchain_tx_hash,
      block_number:      localRecord.block_number,
    };
  }

  // Status is CONFIRMED — check the smart contract
  const contract = getContract();
  if (!contract) {
    // Cannot reach blockchain, report local status only
    return {
      transaction_id:    transactionId,
      status:            'BLOCKCHAIN_UNAVAILABLE',
      detail:            'Cannot connect to blockchain node. Local record exists.',
      record_hash:       localRecord.record_hash,
      blockchain_tx_hash: localRecord.blockchain_tx_hash,
      block_number:      localRecord.block_number,
    };
  }

  try {
    const expectedHashBytes32 = '0x' + recomputedHash;
    const isValid = await contract.verifyRecord(BigInt(transactionId), expectedHashBytes32);

    if (isValid) {
      return {
        transaction_id:    transactionId,
        status:            'VERIFIED',
        detail:            'Transaction data matches on-chain integrity record.',
        record_hash:       recomputedHash,
        blockchain_tx_hash: localRecord.blockchain_tx_hash,
        block_number:      localRecord.block_number,
      };
    } else {
      return {
        transaction_id:    transactionId,
        status:            'TAMPERED',
        detail:            'WARNING: Transaction data does NOT match the on-chain record. Possible tampering detected.',
        record_hash:       recomputedHash,
        blockchain_tx_hash: localRecord.blockchain_tx_hash,
        block_number:      localRecord.block_number,
      };
    }
  } catch (err) {
    console.error('[IntegrityService] Blockchain verify call failed:', err.message);
    return {
      transaction_id:    transactionId,
      status:            'BLOCKCHAIN_UNAVAILABLE',
      detail:            'Blockchain call failed during verification.',
      record_hash:       localRecord.record_hash,
      blockchain_tx_hash: localRecord.blockchain_tx_hash,
      block_number:      localRecord.block_number,
    };
  }
}

module.exports = {
  anchorTransactionAsync,
  getIntegrityRecord,
  verifyTransactionIntegrity,
  computeTransactionHash,   // exported for unit-testing canonical hashing
  getNodeStatus,
};
