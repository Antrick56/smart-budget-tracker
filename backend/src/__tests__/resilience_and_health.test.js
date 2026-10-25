'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { isTransientError, withDbRetry } = require('../config/supabase');

describe('Supabase Transient Failure & Resilience Tests', () => {
  it('correctly identifies transient DNS and network error codes', () => {
    const transientErrors = [
      { code: 'ENOTFOUND', message: 'getaddrinfo ENOTFOUND' },
      { code: 'EAI_AGAIN', message: 'DNS temporary failure' },
      { code: 'ECONNRESET', message: 'socket hang up' },
      { code: 'ETIMEDOUT', message: 'connection timed out' },
      { status: 502, message: 'Bad Gateway' },
      { status: 503, message: 'Service Unavailable' },
      { status: 504, message: 'Gateway Timeout' },
      { status: 429, message: 'Too Many Requests' },
      new Error('fetch failed'),
    ];

    for (const err of transientErrors) {
      assert.strictEqual(
        isTransientError(err),
        true,
        `Expected ${err.code || err.status || err.message} to be identified as transient`
      );
    }
  });

  it('rejects permanent client/database errors from transient categorization', () => {
    const permanentErrors = [
      { status: 400, message: 'Bad Request' },
      { status: 401, message: 'Unauthorized' },
      { status: 403, message: 'Forbidden' },
      { status: 404, message: 'Not Found' },
      { code: '23505', message: 'duplicate key value violates unique constraint' },
      { code: '22P02', message: 'invalid input syntax for type integer' },
    ];

    for (const err of permanentErrors) {
      assert.strictEqual(
        isTransientError(err),
        false,
        `Expected ${err.code || err.status || err.message} NOT to be transient`
      );
    }
  });

  it('withDbRetry retries transient errors and succeeds within bounded limit', async () => {
    let callCount = 0;
    const mockOperation = async () => {
      callCount++;
      if (callCount < 3) {
        const err = new Error('fetch failed');
        err.code = 'ENOTFOUND';
        throw err;
      }
      return { success: true, rows: [1, 2, 3] };
    };

    const result = await withDbRetry(mockOperation, {
      maxRetries: 3,
      baseDelayMs: 10,
    });

    assert.strictEqual(callCount, 3);
    assert.deepStrictEqual(result, { success: true, rows: [1, 2, 3] });
  });

  it('withDbRetry fails after exceeding maxRetries', async () => {
    let callCount = 0;
    const failingOp = async () => {
      callCount++;
      const err = new Error('fetch failed');
      err.code = 'ETIMEDOUT';
      throw err;
    };

    await assert.rejects(
      () => withDbRetry(failingOp, { maxRetries: 2, baseDelayMs: 10 }),
      /fetch failed/
    );

    assert.strictEqual(callCount, 3); // initial attempt + 2 retries
  });

  it('withDbRetry refuses to retry non-idempotent writes to prevent duplicate financial records', async () => {
    let callCount = 0;
    const writeOp = async () => {
      callCount++;
      const err = new Error('fetch failed');
      err.code = 'ECONNRESET';
      throw err;
    };

    await assert.rejects(
      () => withDbRetry(writeOp, { maxRetries: 3, isWrite: true, baseDelayMs: 10 }),
      /fetch failed/
    );

    // Call count MUST be exactly 1: zero retries for non-idempotent writes
    assert.strictEqual(callCount, 1);
  });
});
