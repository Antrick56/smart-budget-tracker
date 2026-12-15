const { supabase } = require('../config/supabase');
const { fetchAllRows, parseIntRangeParam, roundCurrency } = require('../utils/queryHelpers');

/**
 * Compute consistent spending metrics for a single budget row given matching expense transactions.
 */
function _formatBudgetWithMetrics(b, txs) {
  const limit = roundCurrency(parseFloat(b.limit_amount));
  const rawSpent = (txs || [])
    .filter((t) => {
      if (t.category_id !== b.category_id) return false;
      if (!t.date) return false;
      const [yStr, mStr] = t.date.split('-');
      const tYear = parseInt(yStr, 10);
      const tMonth = parseInt(mStr, 10);
      return tYear === b.year && tMonth === b.month;
    })
    .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

  const spent = roundCurrency(rawSpent);
  const remaining = roundCurrency(limit - spent);
  const utilization = limit > 0 ? Math.round((spent / limit) * 100) : 0;
  const status = spent > limit ? 'overspent' : spent === limit ? 'at_limit' : 'on_track';

  return {
    id: b.id,
    user_id: b.user_id,
    category_id: b.category_id,
    category_name: b.categories ? b.categories.name : (b.category_name || ''),
    month: b.month,
    year: b.year,
    limit_amount: limit,
    spent,
    remaining,
    utilization,
    status,
    created_at: b.created_at,
  };
}

/**
 * Compute inclusive YYYY-MM-DD month range bounds.
 */
function _getMonthBounds(year, month) {
  const mStr = String(month).padStart(2, '0');
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    start: `${year}-${mStr}-01`,
    end: `${year}-${mStr}-${String(lastDay).padStart(2, '0')}`,
  };
}

/**
 * Get all budgets for a user, with spent amount calculated from transactions.
 */
async function list(userId, query = {}) {
  const monthFilter = query.month !== undefined && query.month !== ''
    ? parseIntRangeParam(query.month, 'month', 1, 12)
    : null;
  const yearFilter = query.year !== undefined && query.year !== ''
    ? parseIntRangeParam(query.year, 'year', 2000, 2100)
    : null;

  const budgets = await fetchAllRows((from, to) => {
    let budgetQuery = supabase
      .from('budgets')
      .select(
        `
        id, user_id, category_id, month, year, limit_amount, created_at,
        categories (name)
      `
      )
      .eq('user_id', userId);

    if (monthFilter !== null) budgetQuery = budgetQuery.eq('month', monthFilter);
    if (yearFilter !== null) budgetQuery = budgetQuery.eq('year', yearFilter);

    return budgetQuery
      .order('year', { ascending: false })
      .order('month', { ascending: false })
      .order('id', { ascending: true })
      .range(from, to);
  });

  // Fetch matching expense transactions across all pages (bounded if year/month specified)
  let dateStart = null;
  let dateEnd = null;
  if (yearFilter !== null) {
    if (monthFilter !== null) {
      const bounds = _getMonthBounds(yearFilter, monthFilter);
      dateStart = bounds.start;
      dateEnd = bounds.end;
    } else {
      dateStart = `${yearFilter}-01-01`;
      dateEnd = `${yearFilter}-12-31`;
    }
  }

  const txs = await fetchAllRows((from, to) => {
    let txQuery = supabase
      .from('transactions')
      .select('category_id, amount, date')
      .eq('user_id', userId)
      .eq('type', 'expense');

    if (dateStart) txQuery = txQuery.gte('date', dateStart);
    if (dateEnd) txQuery = txQuery.lte('date', dateEnd);

    return txQuery.order('id', { ascending: true }).range(from, to);
  });

  return budgets.map((b) => _formatBudgetWithMetrics(b, txs));
}

/**
 * Create a budget. Only for expense categories.
 */
async function create(userId, data) {
  const categoryId = parseInt(data.category_id, 10);
  if (isNaN(categoryId) || categoryId <= 0) {
    const err = new Error('category_id must be a valid positive integer.');
    err.statusCode = 400;
    throw err;
  }

  const limitAmount = parseFloat(data.limit_amount);
  if (isNaN(limitAmount) || limitAmount <= 0) {
    const err = new Error('limit_amount must be a positive number.');
    err.statusCode = 400;
    throw err;
  }

  const month = parseInt(data.month, 10);
  const year = parseInt(data.year, 10);
  if (isNaN(month) || month < 1 || month > 12) {
    const err = new Error('month must be between 1 and 12.');
    err.statusCode = 400;
    throw err;
  }
  if (isNaN(year) || year < 2000 || year > 2100) {
    const err = new Error('year must be a valid 4-digit year.');
    err.statusCode = 400;
    throw err;
  }

  // Verify category ownership and ensure it's an expense category
  await _assertExpenseCategory(userId, categoryId);

  const { data: budget, error } = await supabase
    .from('budgets')
    .insert({
      user_id: userId,
      category_id: categoryId,
      month: month,
      year: year,
      limit_amount: limitAmount,
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505' || (error.message && error.message.includes('unique'))) {
      const e = new Error('A budget already exists for this category/month/year.');
      e.statusCode = 409;
      throw e;
    }
    throw error;
  }

  return {
    ...budget,
    limit_amount: parseFloat(budget.limit_amount),
  };
}

/**
 * Validate that a category exists, belongs to the user, and is an expense category.
 */
async function _assertExpenseCategory(userId, categoryId) {
  const { data: cat, error: catErr } = await supabase
    .from('categories')
    .select('id, type')
    .eq('id', categoryId)
    .eq('user_id', userId)
    .maybeSingle();

  if (catErr) throw catErr;

  if (!cat) {
    const err = new Error('Category not found or does not belong to you.');
    err.statusCode = 400;
    throw err;
  }

  if (cat.type !== 'expense') {
    const err = new Error('Budgets can only be created for expense categories.');
    err.statusCode = 400;
    throw err;
  }
}

/**
 * Update a budget.
 */
async function update(userId, budgetId, data) {
  const id = parseInt(budgetId, 10);
  if (isNaN(id) || id <= 0) {
    const err = new Error('Invalid budget ID.');
    err.statusCode = 400;
    throw err;
  }

  const { data: existing, error: exErr } = await supabase
    .from('budgets')
    .select('id')
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle();

  if (exErr) throw exErr;

  if (!existing) {
    const err = new Error('Budget not found.');
    err.statusCode = 404;
    throw err;
  }

  const updates = {};
  if (data.category_id !== undefined) {
    const categoryId = parseInt(data.category_id, 10);
    if (isNaN(categoryId) || categoryId <= 0) {
      const err = new Error('category_id must be a valid positive integer.');
      err.statusCode = 400;
      throw err;
    }
    await _assertExpenseCategory(userId, categoryId);
    updates.category_id = categoryId;
  }
  if (data.month !== undefined) {
    const month = parseInt(data.month, 10);
    if (isNaN(month) || month < 1 || month > 12) {
      const err = new Error('month must be between 1 and 12.');
      err.statusCode = 400;
      throw err;
    }
    updates.month = month;
  }
  if (data.year !== undefined) {
    const year = parseInt(data.year, 10);
    if (isNaN(year) || year < 2000 || year > 2100) {
      const err = new Error('year must be a valid 4-digit year.');
      err.statusCode = 400;
      throw err;
    }
    updates.year = year;
  }
  if (data.limit_amount !== undefined) {
    const limitAmount = parseFloat(data.limit_amount);
    if (isNaN(limitAmount) || limitAmount <= 0) {
      const err = new Error('limit_amount must be a positive number.');
      err.statusCode = 400;
      throw err;
    }
    updates.limit_amount = limitAmount;
  }

  if (Object.keys(updates).length === 0) {
    const err = new Error('No valid fields provided for update.');
    err.statusCode = 400;
    throw err;
  }

  const { data: budget, error } = await supabase
    .from('budgets')
    .update(updates)
    .eq('id', id)
    .eq('user_id', userId)
    .select('id, user_id, category_id, month, year, limit_amount, created_at, categories (name)')
    .single();

  if (error) {
    if (error.code === '23505' || (error.message && error.message.includes('unique'))) {
      const e = new Error('A budget already exists for this category/month/year.');
      e.statusCode = 409;
      throw e;
    }
    throw error;
  }

  const bounds = _getMonthBounds(budget.year, budget.month);
  const txs = await fetchAllRows((from, to) =>
    supabase
      .from('transactions')
      .select('category_id, amount, date')
      .eq('user_id', userId)
      .eq('type', 'expense')
      .eq('category_id', budget.category_id)
      .gte('date', bounds.start)
      .lte('date', bounds.end)
      .order('id', { ascending: true })
      .range(from, to)
  );

  return _formatBudgetWithMetrics(budget, txs);
}

/**
 * Delete a budget.
 */
async function remove(userId, budgetId) {
  const id = parseInt(budgetId, 10);
  if (isNaN(id) || id <= 0) {
    const err = new Error('Invalid budget ID.');
    err.statusCode = 400;
    throw err;
  }

  const { data: deleted, error } = await supabase
    .from('budgets')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle();

  if (error) throw error;

  if (!deleted) {
    const err = new Error('Budget not found.');
    err.statusCode = 404;
    throw err;
  }

  return deleted;
}

module.exports = { list, create, update, remove };
