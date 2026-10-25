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
  // Verify category ownership and ensure it's an expense category
  const { data: cat, error: catErr } = await supabase
    .from('categories')
    .select('id, type')
    .eq('id', data.category_id)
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
      category_id: data.category_id,
      month: data.month,
      year: data.year,
      limit_amount: data.limit_amount,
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
  const { data: existing, error: exErr } = await supabase
    .from('budgets')
    .select('id')
    .eq('id', budgetId)
    .eq('user_id', userId)
    .maybeSingle();

  if (exErr) throw exErr;

  if (!existing) {
    const err = new Error('Budget not found.');
    err.statusCode = 404;
    throw err;
  }

  const updates = {};
  if (data.category_id !== undefined) updates.category_id = data.category_id;
  if (data.month !== undefined) updates.month = data.month;
  if (data.year !== undefined) updates.year = data.year;
  if (data.limit_amount !== undefined) updates.limit_amount = data.limit_amount;

  const { data: budget, error } = await supabase
    .from('budgets')
    .update(updates)
    .eq('id', budgetId)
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
  const { data: deleted, error } = await supabase
    .from('budgets')
    .delete()
    .eq('id', budgetId)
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
