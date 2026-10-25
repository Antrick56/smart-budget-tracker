const budgetService = require('../services/budgetService');
const { logAudit } = require('./auditHelper');

async function list(req, res, next) {
  try {
    const budgets = await budgetService.list(req.user.id, req.query);
    res.json({ success: true, data: budgets });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const budget = await budgetService.create(req.user.id, req.body);
    await logAudit(
      req.user.id,
      'CREATE_BUDGET',
      'budget',
      budget.id,
      `Created budget for month ${budget.month}/${budget.year}, limit ${budget.limit_amount}`
    );
    res.status(201).json({ success: true, data: budget });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const budget = await budgetService.update(req.user.id, req.params.id, req.body);
    await logAudit(
      req.user.id,
      'UPDATE_BUDGET',
      'budget',
      budget.id,
      `Updated budget limit to ${budget.limit_amount}`
    );
    res.json({ success: true, data: budget });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const deleted = await budgetService.remove(req.user.id, req.params.id);
    await logAudit(
      req.user.id,
      'DELETE_BUDGET',
      'budget',
      deleted.id,
      'Deleted budget'
    );
    res.json({ success: true, data: { id: deleted.id } });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, create, update, remove };
