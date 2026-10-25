const { supabase } = require('../config/supabase');

/**
 * Get all budgets for a user, with spent amount calculated from transactions.
 */
async function list(userId, query) {
  let budgetQuery = supabase
    .from('budgets')
    .select(
      `
      id, user_id, category_id, month, year, limit_amount, created_at,
      categories (name)
    `
    )
    .eq('user_id', userId);

  if (query.month) budgetQuery = budgetQuery.eq('month', Number(query.month));
  if (query.year) budgetQuery = budgetQuery.eq('year', Number(query.year));

  const { data: budgets, error: bErr } = await budgetQuery
    .order('year', { ascending: false })
    .order('month', { ascending: false });

  if (bErr) throw bErr;

  // Fetch expense transactions for the user
  const { data: txs, error: txErr } = await supabase
    .from('transactions')
    .select('category_id, amount, date')
    .eq('user_id', userId)
    .eq('type', 'expense');

  if (txErr) throw txErr;

  return (budgets || []).map((b) => {
    const limit = parseFloat(b.limit_amount);
    const spent = (txs || [])
      .filter((t) => {
        if (t.category_id !== b.category_id) return false;
        if (!t.date) return false;
        const [yStr, mStr] = t.date.split('-');
        const tYear = parseInt(yStr, 10);
        const tMonth = parseInt(mStr, 10);
        return tYear === b.year && tMonth === b.month;
      })
      .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

    const remaining = limit - spent;
    const utilization = limit > 0 ? Math.round((spent / limit) * 100) : 0;
    const status = spent > limit ? 'overspent' : spent === limit ? 'at_limit' : 'on_track';

    return {
      id: b.id,
      user_id: b.user_id,
      category_id: b.category_id,
      category_name: b.categories ? b.categories.name : '',
      month: b.month,
      year: b.year,
      limit_amount: limit,
      spent,
      remaining,
      utilization,
      status,
      created_at: b.created_at,
    };
  });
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

  const { data: budget, error } = await supabase
    .from('budgets')
    .update(updates)
    .eq('id', id)
    .eq('user_id', userId)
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
