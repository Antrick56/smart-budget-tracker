const { supabase } = require('../config/supabase');
const { logAudit } = require('./auditHelper');

/**
 * GET /api/categories
 */
async function list(req, res, next) {
  try {
    const { type } = req.query;
    let query = supabase
      .from('categories')
      .select('*')
      .eq('user_id', req.user.id);

    if (type) {
      query = query.eq('type', type);
    }

    const { data, error } = await query.order('name', { ascending: true });
    if (error) throw error;

    res.json({ success: true, data: data || [] });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/categories
 */
async function create(req, res, next) {
  try {
    const { name, type } = req.body;

    const { data: category, error } = await supabase
      .from('categories')
      .insert({ user_id: req.user.id, name, type })
      .select()
      .single();

    if (error) throw error;

    await logAudit(
      req.user.id,
      'CREATE_CATEGORY',
      'category',
      category.id,
      `Created ${type} category "${name}"`
    );

    res.status(201).json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/categories/:id
 */
async function update(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid category ID.' });
    }

    const { name, type } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (type !== undefined) updates.type = type;

    const { data: category, error } = await supabase
      .from('categories')
      .update(updates)
      .eq('id', id)
      .eq('user_id', req.user.id)
      .select()
      .maybeSingle();

    if (error) throw error;

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    await logAudit(
      req.user.id,
      'UPDATE_CATEGORY',
      'category',
      category.id,
      `Updated category to "${category.name}"`
    );

    res.json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/categories/:id
 * Prevents deletion if the category has transactions (data integrity).
 */
async function remove(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid category ID.' });
    }

    // Check if any transactions reference this category
    const { count, error: countErr } = await supabase
      .from('transactions')
      .select('*', { count: 'exact', head: true })
      .eq('category_id', id)
      .eq('user_id', req.user.id);

    if (countErr) throw countErr;

    if (count && count > 0) {
      return res.status(400).json({
        success: false,
        message:
          'Cannot delete category with existing transactions. Remove transactions first or create a new category.',
      });
    }

    const { data: deleted, error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)
      .eq('user_id', req.user.id)
      .select('id')
      .maybeSingle();

    if (error) throw error;

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    await logAudit(req.user.id, 'DELETE_CATEGORY', 'category', deleted.id, 'Deleted category');

    res.json({ success: true, data: { id: deleted.id } });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, create, update, remove };
