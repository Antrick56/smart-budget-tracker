require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const rawUrl = process.env.SUPABASE_URL;
const rawKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

let hostName = 'unknown';
try {
  if (rawUrl) {
    const parsed = new URL(rawUrl);
    hostName = parsed.hostname;
  }
} catch {
  hostName = 'invalid-url';
}

const isValidUrl = rawUrl && /^https?:\/\//i.test(rawUrl);
const supabaseUrl = isValidUrl ? rawUrl : 'https://placeholder.supabase.co';
const supabaseServiceRoleKey = (rawKey && rawKey.trim()) ? rawKey : 'placeholder-service-role-key';

if (!isValidUrl || !rawKey || rawUrl.includes('YOUR_SUPABASE')) {
  console.warn('[Supabase Config] Missing or placeholder SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY in environment.');
} else {
  // Safe diagnostic: log hostname only, never credentials
  if (process.env.NODE_ENV !== 'test') {
    console.log(`[Supabase Config] Client configured for host: ${hostName}`);
  }
}

// Global fetch wrapper with timeout
const customFetch = (url, options = {}) => {
  const controller = new AbortController();
  const timeoutMs = options.timeout || 10000;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const signal = options.signal || controller.signal;
  return fetch(url, { ...options, signal }).finally(() => {
    clearTimeout(timeoutId);
  });
};

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
  global: {
    fetch: customFetch,
  },
});

/**
 * Identify genuinely transient network/server errors.
 */
function isTransientError(err) {
  if (!err) return false;

  const code = err.code || err.cause?.code;
  const transientCodes = ['ENOTFOUND', 'EAI_AGAIN', 'ECONNRESET', 'ETIMEDOUT', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_SOCKET'];
  if (code && transientCodes.includes(code)) return true;

  const status = err.status || err.statusCode;
  if ([429, 502, 503, 504].includes(status)) return true;

  const msg = (err.message || '').toLowerCase();
  if (msg.includes('fetch failed') || msg.includes('timeout') || msg.includes('network error') || msg.includes('eai_again')) {
    return true;
  }

  return false;
}

/**
 * Execute a database operation with bounded retry, exponential backoff, and jitter.
 * ONLY for safe/idempotent reads unless explicitly configured.
 *
 * @param {Function} op - Async function to execute.
 * @param {object} options
 * @param {number} options.maxRetries - Maximum retry attempts (default 3).
 * @param {number} options.baseDelayMs - Base backoff delay in ms (default 100).
 * @param {boolean} options.isWrite - If true, refuses to retry non-idempotent operations.
 */
async function withDbRetry(op, options = {}) {
  const { maxRetries = 3, baseDelayMs = 100, isWrite = false } = options;

  let attempt = 0;
  while (true) {
    try {
      return await op();
    } catch (err) {
      attempt++;
      // Never retry non-idempotent writes to prevent duplicate financial records
      if (isWrite || attempt > maxRetries || !isTransientError(err)) {
        throw err;
      }

      // Exponential backoff with full jitter
      const delay = Math.min(1000, baseDelayMs * Math.pow(2, attempt)) + Math.random() * 50;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

module.exports = { supabase, isTransientError, withDbRetry };
