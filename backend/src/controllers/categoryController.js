const { supabase, withDbRetry } = require('../config/supabase');
const { logAudit } = require('./auditHelper');

/**
 * GET /api/categories
 */
async function list(req, res, next) {
  try {
    const { type } = req.query;

    const { data } = await withDbRetry(
      async () => {
        let query = supabase
          .from('categories')
          .select('*')
          .eq('user_id', req.user.id);

        if (type) {
          query = query.eq('type', type);
        }

        const res = await query.order('name', { ascending: true });
        if (res.error) throw res.error;
        return res;
      },
      { isWrite: false }
    );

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
    const trimmedName = String(req.body.name || '').trim();
    const { type } = req.body;

    if (!trimmedName) {
      return res.status(400).json({ success: false, message: 'Category name cannot be empty.' });
    }

    const { data: dupCheck, error: dupErr } = await supabase
      .from('categories')
      .select('id, name')
      .eq('user_id', req.user.id)
      .eq('type', type);

    if (dupErr) throw dupErr;

    const alreadyExists = (dupCheck || []).some(
      (c) => c.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (alreadyExists) {
      return res.status(409).json({
        success: false,
        message: `A ${type} category named "${trimmedName}" already exists.`,
      });
    }

    const { data: category, error } = await supabase
      .from('categories')
      .insert({ user_id: req.user.id, name: trimmedName, type })
      .select()
      .single();

    if (error) throw error;

    await logAudit(
      req.user.id,
      'CREATE_CATEGORY',
      'category',
      category.id,
      `Created ${type} category "${trimmedName}"`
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
    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (!trimmed) {
        return res.status(400).json({ success: false, message: 'Category name cannot be empty.' });
      }
      updates.name = trimmed;
    }
    if (type !== undefined) updates.type = type;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid fields provided for update.' });
    }

    const { data: currentCat, error: curErr } = await supabase
      .from('categories')
      .select('id, name, type')
      .eq('id', id)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (curErr) throw curErr;
    if (!currentCat) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    const targetType = updates.type || currentCat.type;
    const targetName = updates.name || currentCat.name;

    if (type !== undefined && currentCat.type !== type) {
      const [{ count: txCount, error: txErr }, { count: budgetCount, error: bErr }] = await Promise.all([
        supabase
          .from('transactions')
          .select('*', { count: 'exact', head: true })
          .eq('category_id', id)
          .eq('user_id', req.user.id),
        supabase
          .from('budgets')
          .select('*', { count: 'exact', head: true })
          .eq('category_id', id)
          .eq('user_id', req.user.id),
      ]);

      if (txErr) throw txErr;
      if (bErr) throw bErr;

      if ((txCount && txCount > 0) || (budgetCount && budgetCount > 0)) {
        return res.status(400).json({
          success: false,
          message: 'Cannot change category type while transactions or budgets reference this category.',
        });
      }
    }

    const { data: sameTypeCats, error: dupErr } = await supabase
      .from('categories')
      .select('id, name')
      .eq('user_id', req.user.id)
      .eq('type', targetType);

    if (dupErr) throw dupErr;

    const duplicate = (sameTypeCats || []).some(
      (c) => c.id !== id && c.name.trim().toLowerCase() === targetName.trim().toLowerCase()
    );
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: `A ${targetType} category named "${targetName}" already exists.`,
      });
    }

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
 * Prevents deletion if the category has transactions or budgets (referential & cascade safety).
 */
async function remove(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid category ID.' });
    }

    // Check if any transactions or budgets reference this category
    const [{ count: txCount, error: txErr }, { count: budgetCount, error: bErr }] = await Promise.all([
      supabase
        .from('transactions')
        .select('*', { count: 'exact', head: true })
        .eq('category_id', id)
        .eq('user_id', req.user.id),
      supabase
        .from('budgets')
        .select('*', { count: 'exact', head: true })
        .eq('category_id', id)
        .eq('user_id', req.user.id),
    ]);

    if (txErr) throw txErr;
    if (bErr) throw bErr;

    if (txCount && txCount > 0) {
      return res.status(400).json({
        success: false,
        message:
          'Cannot delete category with existing transactions. Remove transactions first or create a new category.',
      });
    }

    if (budgetCount && budgetCount > 0) {
      return res.status(400).json({
        success: false,
        message:
          'Cannot delete category with existing budgets. Remove associated budgets first.',
      });
    }

    const { data: deleted, error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)
      .eq('user_id', req.user.id)
      .select('id')
      .maybeSingle();

    if (error) {
      if (error.code === '23503') {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete category while referenced by existing financial records.',
        });
      }
      throw error;
    }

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
