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

    const targetAmount = parseFloat(target_amount);
    const currentAmount = current_amount !== undefined && current_amount !== null ? parseFloat(current_amount) : 0;

    const { data: goal, error } = await supabase
      .from('goals')
      .insert({
        user_id: req.user.id,
        name: String(name).trim(),
        target_amount: targetAmount,
        current_amount: currentAmount,
        target_date: target_date || null,
      })
      .select()
      .single();

    if (error) throw error;

    await logAudit(req.user.id, 'CREATE_GOAL', 'goal', goal.id, `Created goal "${goal.name}"`);

    const parsedTarget = parseFloat(goal.target_amount);
    const parsedCurrent = parseFloat(goal.current_amount);
    const progress = parsedTarget > 0 ? Math.min(100, Math.round((parsedCurrent / parsedTarget) * 100)) : 0;

    res.status(201).json({
      success: true,
      data: {
        ...goal,
        target_amount: parsedTarget,
        current_amount: parsedCurrent,
        progress,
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
    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (!trimmed) {
        return res.status(400).json({ success: false, message: 'Goal name cannot be empty.' });
      }
      updates.name = trimmed;
    }
    if (target_amount !== undefined) {
      const parsedTarget = parseFloat(target_amount);
      if (!Number.isFinite(parsedTarget) || parsedTarget <= 0) {
        return res.status(400).json({ success: false, message: 'target_amount must be greater than 0.' });
      }
      updates.target_amount = parsedTarget;
    }
    if (current_amount !== undefined) {
      const parsedCurrent = parseFloat(current_amount);
      if (!Number.isFinite(parsedCurrent) || parsedCurrent < 0) {
        return res.status(400).json({ success: false, message: 'current_amount must be at least 0.' });
      }
      updates.current_amount = parsedCurrent;
    }
    if (target_date !== undefined) updates.target_date = target_date || null;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid fields provided for update.' });
    }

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

    const parsedTarget = parseFloat(goal.target_amount);
    const parsedCurrent = parseFloat(goal.current_amount);
    const progress = parsedTarget > 0 ? Math.min(100, Math.round((parsedCurrent / parsedTarget) * 100)) : 0;

    res.json({
      success: true,
      data: {
        ...goal,
        target_amount: parsedTarget,
        current_amount: parsedCurrent,
        progress,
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
