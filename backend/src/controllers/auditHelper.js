const { supabase } = require('../config/supabase');

/**
 * Insert an audit log entry into Supabase. Fire-and-forget — we log the error but
 * don't let a logging failure break the main operation.
 */
async function logAudit(userId, action, entityType, entityId, description) {
  try {
    const { error } = await supabase
      .from('audit_logs')
      .insert({
        user_id: userId,
        action,
        entity_type: entityType,
        entity_id: entityId || null,
        description: description || null,
      });

    if (error) {
      console.error('Audit log insert failed:', error.message);
    }
  } catch (err) {
    console.error('Audit log insert failed:', err.message);
  }
}

module.exports = { logAudit };
