'use strict';

const path = require('path');

// Load backend/.env safely regardless of current working directory before importing supabase.js
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { supabase } = require('../src/config/supabase');

const QUERY_TIMEOUT_MS = 8000;

function classifyFailure(err, status, timedOut) {
  if (timedOut || err?.name === 'AbortError' || /abort|timed out|timeout/i.test(err?.message || '')) {
    return 'TIMEOUT_ERROR';
  }

  const combinedText = `${err?.code || ''} ${err?.cause?.code || ''} ${err?.message || ''} ${err?.details || ''}`;
  if (
    /ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ECONNRESET|ETIMEDOUT|EHOSTUNREACH|UND_ERR_|fetch failed|network/i.test(
      combinedText
    )
  ) {
    return 'NETWORK_ERROR';
  }

  if (typeof status === 'number' && status >= 400) {
    return 'HTTP_OR_DATABASE_ERROR';
  }

  return 'UNKNOWN_ERROR';
}

function extractNetworkCode(err) {
  if (err?.code) return err.code;
  if (err?.cause?.code) return err.cause.code;
  const text = `${err?.message || ''} ${err?.details || ''}`;
  const match = text.match(/\b(ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ECONNRESET|ETIMEDOUT|EHOSTUNREACH|UND_ERR_[A-Z_]+)\b/);
  return match ? match[1] : null;
}

async function main() {
  const controller = new AbortController();
  let timedOut = false;
  let timerId = null;

  const startMs = Date.now();
  console.log(`Running read-only Supabase connectivity test (timeout: ${QUERY_TIMEOUT_MS}ms)...`);

  try {
    let query = supabase.from('users').select('id').limit(1);
    if (typeof query.abortSignal === 'function') {
      query = query.abortSignal(controller.signal);
    }

    const timeoutPromise = new Promise((_, reject) => {
      timerId = setTimeout(() => {
        timedOut = true;
        controller.abort();
        const timeoutErr = new Error(`Request exceeded ${QUERY_TIMEOUT_MS}ms timeout.`);
        timeoutErr.name = 'TimeoutError';
        reject(timeoutErr);
      }, QUERY_TIMEOUT_MS);
    });

    const result = await Promise.race([query, timeoutPromise]);
    const elapsedMs = Date.now() - startMs;

    if (result?.error) {
      const failureType = classifyFailure(result.error, result.status, timedOut);
      const netCode = extractNetworkCode(result.error);

      console.error(`Result       : FAILED (${failureType})`);
      console.error(`Elapsed      : ${elapsedMs}ms`);
      console.error(`HTTP Status  : ${result.status ?? 'N/A'}${result.statusText ? ` (${result.statusText})` : ''}`);
      console.error(`Error Code   : ${result.error.code || netCode || 'N/A'}`);
      console.error(`Message      : ${result.error.message || 'N/A'}`);
      if (result.error.details) {
        console.error(`Details      : ${result.error.details}`);
      }
      if (result.error.hint) {
        console.error(`Hint         : ${result.error.hint}`);
      }
      process.exitCode = 1;
      return;
    }

    const rowsReturned = Array.isArray(result?.data) ? result.data.length : 0;
    console.log('Result       : SUCCEEDED');
    console.log(`Elapsed      : ${elapsedMs}ms`);
    console.log(`HTTP Status  : ${result?.status ?? 200}${result?.statusText ? ` (${result.statusText})` : ''}`);
    console.log(`Rows Returned: ${rowsReturned}`);
  } catch (err) {
    const elapsedMs = Date.now() - startMs;
    const failureType = classifyFailure(err, err?.status || err?.statusCode, timedOut);
    const netCode = extractNetworkCode(err);

    console.error(`Result       : FAILED (${failureType})`);
    console.error(`Elapsed      : ${elapsedMs}ms`);
    console.error(`HTTP Status  : ${err?.status || err?.statusCode || 'N/A'}`);
    console.error(`Error Code   : ${err?.code || netCode || 'N/A'}`);
    console.error(`Message      : ${err?.message || 'Unexpected error'}`);
    if (err?.details) {
      console.error(`Details      : ${err.details}`);
    }
    process.exitCode = 1;
  } finally {
    if (timerId) {
      clearTimeout(timerId);
    }
  }
}

main();
