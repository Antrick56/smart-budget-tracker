const { supabase } = require('../config/supabase');
const { fetchAllRows, parsePositiveIntParam, parseDateParam } = require('../utils/queryHelpers');

function _parseListFilters(query = {}) {
  let type = null;
  if (query.type) {
    if (!['income', 'expense'].includes(query.type)) {
      const err = new Error('type must be either income or expense.');
      err.statusCode = 400;
      throw err;
    }
    type = query.type;
  }

  const categoryId = query.category_id
    ? parsePositiveIntParam(query.category_id, 'category_id')
    : null;
  const startDate = query.start_date ? parseDateParam(query.start_date, 'start_date') : null;
  const endDate = query.end_date ? parseDateParam(query.end_date, 'end_date') : null;
  if (startDate && endDate && startDate > endDate) {
    const err = new Error('start_date cannot be after end_date.');
    err.statusCode = 400;
    throw err;
  }

  return { type, categoryId, startDate, endDate, search: query.search || null };
}

/**
 * List transactions with filtering, search, and pagination.
 */
async function list(userId, query = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const from = (page - 1) * limit;
  const to = from + limit - 1;
  const filters = _parseListFilters(query);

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

  if (filters.type) queryBuilder = queryBuilder.eq('type', filters.type);
  if (filters.categoryId) queryBuilder = queryBuilder.eq('category_id', filters.categoryId);
  if (filters.startDate) queryBuilder = queryBuilder.gte('date', filters.startDate);
  if (filters.endDate) queryBuilder = queryBuilder.lte('date', filters.endDate);

  if (filters.search) {
    // Search in note
    queryBuilder = queryBuilder.ilike('note', `%${filters.search}%`);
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
    .select('id, type, category_id')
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

  // Determine target category ID and enforce category ownership & type match whenever type or category changes
  if (data.category_id !== undefined || data.type !== undefined) {
    const targetCategoryId =
      data.category_id !== undefined ? parseInt(data.category_id, 10) : existing.category_id;

    if (isNaN(targetCategoryId) || targetCategoryId <= 0) {
      const err = new Error('category_id must be a valid positive integer.');
      err.statusCode = 400;
      throw err;
    }

    const { data: cat, error: catErr } = await supabase
      .from('categories')
      .select('id, type')
      .eq('id', targetCategoryId)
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

    if (data.category_id !== undefined) {
      updates.category_id = targetCategoryId;
    }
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

  if (Object.keys(updates).length === 0) {
    const err = new Error('No valid fields provided for update.');
    err.statusCode = 400;
    throw err;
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
 * Get all transactions for CSV export (paginated across PostgREST 1,000-row limits).
 */
async function getForExport(userId, query = {}) {
  const filters = _parseListFilters(query);

  const data = await fetchAllRows((from, to) => {
    let queryBuilder = supabase
      .from('transactions')
      .select(
        `
        date, amount, type, note, created_at,
        categories (name)
      `
      )
      .eq('user_id', userId);

    if (filters.type) queryBuilder = queryBuilder.eq('type', filters.type);
    if (filters.categoryId) queryBuilder = queryBuilder.eq('category_id', filters.categoryId);
    if (filters.startDate) queryBuilder = queryBuilder.gte('date', filters.startDate);
    if (filters.endDate) queryBuilder = queryBuilder.lte('date', filters.endDate);
    if (filters.search) {
      queryBuilder = queryBuilder.ilike('note', `%${filters.search}%`);
    }

    return queryBuilder
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, to);
  });

  return data.map((row) => ({
    date: row.date,
    category: row.categories ? row.categories.name : '',
    type: row.type,
    amount: parseFloat(row.amount),
    note: row.note || '',
  }));
}

module.exports = { list, getById, create, update, remove, clearAll, getForExport };
