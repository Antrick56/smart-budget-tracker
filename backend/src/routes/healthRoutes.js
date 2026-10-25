const express = require('express');
const { supabase } = require('../config/supabase');

const router = express.Router();

// GET /api/health
// Verifies backend process and Supabase connection
router.get('/', async (req, res) => {
  try {
    const { error } = await supabase.from('users').select('id').limit(1);
    if (error) throw error;

    res.status(200).json({
      status: 'ok',
      database: 'connected',
    });
  } catch (err) {
    res.status(200).json({
      status: 'ok',
      database: 'disconnected',
      error: err.message,
    });
  }
});

module.exports = router;
