const { supabase } = require('../config/supabase');
const { logAudit } = require('./auditHelper');

async function list(req, res, next) {
  try {
    const { data, error } = await supabase
      .from('goals')
      .select('*')
      .eq('user_id', req.user.id)
      .order('target_date', { ascending: true, nullsFirst: false });

    if (error) throw error;

    const goals = (data || []).map((g) => {
      const target = parseFloat(g.target_amount);
      const current = parseFloat(g.current_amount);
      const progress = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
      return { ...g, target_amount: target, current_amount: current, progress };
    });

    res.json({ success: true, data: goals });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const { name, target_amount, current_amount, target_date } = req.body;

    const { data: goal, error } = await supabase
      .from('goals')
      .insert({
        user_id: req.user.id,
        name,
        target_amount,
        current_amount: current_amount || 0,
        target_date: target_date || null,
      })
      .select()
      .single();

    if (error) throw error;

    await logAudit(req.user.id, 'CREATE_GOAL', 'goal', goal.id, `Created goal "${name}"`);

    res.status(201).json({
      success: true,
      data: {
        ...goal,
        target_amount: parseFloat(goal.target_amount),
        current_amount: parseFloat(goal.current_amount),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid goal ID.' });
    }

    const { name, target_amount, current_amount, target_date } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (target_amount !== undefined) updates.target_amount = parseFloat(target_amount);
    if (current_amount !== undefined) updates.current_amount = parseFloat(current_amount);
    if (target_date !== undefined) updates.target_date = target_date || null;

    const { data: goal, error } = await supabase
      .from('goals')
      .update(updates)
      .eq('id', id)
      .eq('user_id', req.user.id)
      .select()
      .maybeSingle();

    if (error) throw error;

    if (!goal) {
      return res.status(404).json({ success: false, message: 'Goal not found.' });
    }

    await logAudit(req.user.id, 'UPDATE_GOAL', 'goal', goal.id, `Updated goal "${goal.name}"`);

    res.json({
      success: true,
      data: {
        ...goal,
        target_amount: parseFloat(goal.target_amount),
        current_amount: parseFloat(goal.current_amount),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid goal ID.' });
    }

    const { data: deleted, error } = await supabase
      .from('goals')
      .delete()
      .eq('id', id)
      .eq('user_id', req.user.id)
      .select('id')
      .maybeSingle();

    if (error) throw error;

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Goal not found.' });
    }

    await logAudit(req.user.id, 'DELETE_GOAL', 'goal', deleted.id, 'Deleted goal');

    res.json({ success: true, data: { id: deleted.id } });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, create, update, remove };
