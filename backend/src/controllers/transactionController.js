const transactionService = require('../services/transactionService');
const { toCsv } = require('../utils/csv');
const { logAudit } = require('./auditHelper');
const { anchorTransactionAsync } = require('../services/integrityService');

async function list(req, res, next) {
  try {
    const result = await transactionService.list(req.user.id, req.query);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const tx = await transactionService.getById(req.user.id, req.params.id);
    res.json({ success: true, data: tx });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const tx = await transactionService.create(req.user.id, req.body);
    await logAudit(
      req.user.id,
      'CREATE_TRANSACTION',
      'transaction',
      tx.id,
      `Created ${tx.type} transaction of ${tx.amount}`
    );

    // Fire-and-forget: anchor the transaction hash on the blockchain.
    // This runs asynchronously — the HTTP response is NOT delayed.
    // If blockchain is unavailable the transaction remains valid in PostgreSQL.
    anchorTransactionAsync(tx);

    res.status(201).json({ success: true, data: tx });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const tx = await transactionService.update(req.user.id, req.params.id, req.body);
    await logAudit(
      req.user.id,
      'UPDATE_TRANSACTION',
      'transaction',
      tx.id,
      `Updated transaction to ${tx.type} ${tx.amount}`
    );
    res.json({ success: true, data: tx });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const deleted = await transactionService.remove(req.user.id, req.params.id);
    await logAudit(
      req.user.id,
      'DELETE_TRANSACTION',
      'transaction',
      deleted.id,
      'Deleted transaction'
    );
    res.json({ success: true, data: { id: deleted.id } });
  } catch (err) {
    next(err);
  }
}

async function clearAll(req, res, next) {
  try {
    const result = await transactionService.clearAll(req.user.id);
    await logAudit(
      req.user.id,
      'CLEAR_TRANSACTIONS',
      'transaction',
      null,
      `Cleared all transactions (count: ${result.deletedCount})`
    );
    res.json({
      success: true,
      count: result.deletedCount,
      message: `Successfully deleted ${result.deletedCount} transactions.`,
    });
  } catch (err) {
    next(err);
  }
}

async function exportCsv(req, res, next) {
  try {
    const rows = await transactionService.getForExport(req.user.id, req.query);
    const csv = toCsv(rows);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="transactions.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById, create, update, remove, clearAll, exportCsv };
