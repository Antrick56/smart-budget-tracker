const { supabase } = require('../config/supabase');

/**
 * List transactions with filtering, search, and pagination.
 */
async function list(userId, query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let queryBuilder = supabase
    .from('transactions')
    .select(
      `
      id, user_id, category_id, amount, type, note, date, created_at,
      categories (name)
    `,
      { count: 'exact' }
    )
    .eq('user_id', userId);

  if (query.type) {
    queryBuilder = queryBuilder.eq('type', query.type);
  }

  if (query.category_id) {
    queryBuilder = queryBuilder.eq('category_id', Number(query.category_id));
  }

  if (query.start_date) {
    queryBuilder = queryBuilder.gte('date', query.start_date);
  }

  if (query.end_date) {
    queryBuilder = queryBuilder.lte('date', query.end_date);
  }

  if (query.search) {
    // Search in note
    queryBuilder = queryBuilder.ilike('note', `%${query.search}%`);
  }

  const { data, count, error } = await queryBuilder
    .order('date', { ascending: false })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) throw error;

  const total = count || 0;
  const formattedData = (data || []).map((row) => ({
    id: row.id,
    user_id: row.user_id,
    category_id: row.category_id,
    category_name: row.categories ? row.categories.name : null,
    amount: parseFloat(row.amount),
    type: row.type,
    note: row.note,
    date: row.date,
    created_at: row.created_at,
  }));

  return {
    data: formattedData,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Get a single transaction (owned by userId).
 */
async function getById(userId, transactionId) {
  const id = parseInt(transactionId, 10);
  if (isNaN(id) || id <= 0) {
    const err = new Error('Invalid transaction ID.');
    err.statusCode = 400;
    throw err;
  }

  const { data, error } = await supabase
    .from('transactions')
    .select(
      `
      id, user_id, category_id, amount, type, note, date, created_at,
      categories (name)
    `
    )
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;

  if (!data) {
    const err = new Error('Transaction not found.');
    err.statusCode = 404;
    throw err;
  }

  return {
    id: data.id,
    user_id: data.user_id,
    category_id: data.category_id,
    category_name: data.categories ? data.categories.name : null,
    amount: parseFloat(data.amount),
    type: data.type,
    note: data.note,
    date: data.date,
    created_at: data.created_at,
  };
}

/**
 * Create a new transaction.
 * Validates that category_id is a valid integer, belongs to the user, and matches the transaction type.
 */
async function create(userId, data) {
  const categoryId = parseInt(data.category_id, 10);
  if (isNaN(categoryId) || categoryId <= 0) {
    const err = new Error('category_id must be a valid positive integer.');
    err.statusCode = 400;
    throw err;
  }

  const amount = parseFloat(data.amount);
  if (isNaN(amount) || amount <= 0) {
    const err = new Error('amount must be a positive number.');
    err.statusCode = 400;
    throw err;
  }

  if (!['income', 'expense'].includes(data.type)) {
    const err = new Error('type must be either income or expense.');
    err.statusCode = 400;
    throw err;
  }

  // Verify category ownership and type match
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

  if (cat.type !== data.type) {
    const err = new Error(
      `Category type mismatch: category is "${cat.type}" but transaction type is "${data.type}".`
    );
    err.statusCode = 400;
    throw err;
  }

  const { data: tx, error: txErr } = await supabase
    .from('transactions')
    .insert({
      user_id: userId,
      category_id: categoryId,
      amount: amount,
      type: data.type,
      note: data.note ? String(data.note).trim() : null,
      date: data.date,
    })
    .select()
    .single();

  if (txErr) throw txErr;

  return {
    ...tx,
    amount: parseFloat(tx.amount),
  };
}

/**
 * Update an existing transaction.
 */
async function update(userId, transactionId, data) {
  const id = parseInt(transactionId, 10);
  if (isNaN(id) || id <= 0) {
    const err = new Error('Invalid transaction ID.');
    err.statusCode = 400;
    throw err;
  }

  // Verify ownership
  const { data: existing, error: exErr } = await supabase
    .from('transactions')
    .select('id, type')
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle();

  if (exErr) throw exErr;

  if (!existing) {
    const err = new Error('Transaction not found.');
    err.statusCode = 404;
    throw err;
  }

  const updates = {};
  const currentType = data.type || existing.type;

  // If category is changing, verify new category
  if (data.category_id !== undefined) {
    const categoryId = parseInt(data.category_id, 10);
    if (isNaN(categoryId) || categoryId <= 0) {
      const err = new Error('category_id must be a valid positive integer.');
      err.statusCode = 400;
      throw err;
    }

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

    if (cat.type !== currentType) {
      const err = new Error(
        `Category type mismatch: category is "${cat.type}" but transaction type is "${currentType}".`
      );
      err.statusCode = 400;
      throw err;
    }

    updates.category_id = categoryId;
  }

  if (data.amount !== undefined) {
    const amount = parseFloat(data.amount);
    if (isNaN(amount) || amount <= 0) {
      const err = new Error('amount must be a positive number.');
      err.statusCode = 400;
      throw err;
    }
    updates.amount = amount;
  }

  if (data.type !== undefined) {
    if (!['income', 'expense'].includes(data.type)) {
      const err = new Error('type must be either income or expense.');
      err.statusCode = 400;
      throw err;
    }
    updates.type = data.type;
  }

  if (data.note !== undefined) {
    updates.note = data.note ? String(data.note).trim() : null;
  }

  if (data.date !== undefined) {
    updates.date = data.date;
  }

  const { data: tx, error: updateErr } = await supabase
    .from('transactions')
    .update(updates)
    .eq('id', id)
    .eq('user_id', userId)
    .select()
    .single();

  if (updateErr) throw updateErr;

  return {
    ...tx,
    amount: parseFloat(tx.amount),
  };
}

/**
 * Delete a single transaction.
 */
async function remove(userId, transactionId) {
  const id = parseInt(transactionId, 10);
  if (isNaN(id) || id <= 0) {
    const err = new Error('Invalid transaction ID.');
    err.statusCode = 400;
    throw err;
  }

  const { data: deleted, error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle();

  if (error) throw error;

  if (!deleted) {
    const err = new Error('Transaction not found.');
    err.statusCode = 404;
    throw err;
  }

  return deleted;
}

/**
 * Clear all transactions for the authenticated user.
 * Preserves categories, budgets, goals, and unrelated records.
 */
async function clearAll(userId) {
  const { data, error } = await supabase
    .from('transactions')
    .delete()
    .eq('user_id', userId)
    .select('id');

  if (error) throw error;

  return {
    deletedCount: data ? data.length : 0,
  };
}

/**
 * Get all transactions for CSV export (no pagination).
 */
async function getForExport(userId, query) {
  let queryBuilder = supabase
    .from('transactions')
    .select(
      `
      date, amount, type, note, created_at,
      categories (name)
    `
    )
    .eq('user_id', userId);

  if (query.type) queryBuilder = queryBuilder.eq('type', query.type);
  if (query.category_id) queryBuilder = queryBuilder.eq('category_id', Number(query.category_id));
  if (query.start_date) queryBuilder = queryBuilder.gte('date', query.start_date);
  if (query.end_date) queryBuilder = queryBuilder.lte('date', query.end_date);
  if (query.search) {
    queryBuilder = queryBuilder.ilike('note', `%${query.search}%`);
  }

  const { data, error } = await queryBuilder
    .order('date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data || []).map((row) => ({
    date: row.date,
    category: row.categories ? row.categories.name : '',
    type: row.type,
    amount: parseFloat(row.amount),
    note: row.note || '',
  }));
}

module.exports = { list, getById, create, update, remove, clearAll, getForExport };
