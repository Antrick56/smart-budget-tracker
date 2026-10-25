const express = require('express');
const { supabase } = require('../config/supabase');

const router = express.Router();

// GET /api/health
// Verifies backend process availability and Supabase database connectivity
router.get('/', async (req, res) => {
  const backendUptime = Math.floor(process.uptime());

  try {
    const dbPromise = supabase.from('users').select('id').limit(1);
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Database ping timeout')), 3000)
    );

    const { error } = await Promise.race([dbPromise, timeoutPromise]);
    if (error) throw error;

    return res.status(200).json({
      status: 'healthy',
      backend: 'online',
      database: 'connected',
      uptime: backendUptime,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(503).json({
      status: 'degraded',
      backend: 'online',
      database: 'disconnected',
      detail: 'Database unreachable or timed out.',
      uptime: backendUptime,
      timestamp: new Date().toISOString(),
    });
  }
});

module.exports = router;
