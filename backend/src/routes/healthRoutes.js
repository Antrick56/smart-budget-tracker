const express = require('express');
const { supabase } = require('../config/supabase');

const router = express.Router();

// GET /api/health
// Verifies backend process availability and Supabase database connectivity
router.get('/', async (req, res) => {
  const backendUptime = Math.floor(process.uptime());

  let timeoutId = null;

  try {
    const dbPromise = supabase.from('users').select('id').limit(1);
    const timeoutPromise = new Promise((_, reject) => {
      timeoutId = setTimeout(() => reject(new Error('Database ping timeout (7000ms)')), 7000);
    });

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
    console.warn('[HealthCheck] Database check failed:', err.code || err.message || 'unknown error');
    return res.status(503).json({
      status: 'degraded',
      backend: 'online',
      database: 'disconnected',
      detail: 'Database unreachable or timed out.',
      uptime: backendUptime,
      timestamp: new Date().toISOString(),
    });
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
});

module.exports = router;
