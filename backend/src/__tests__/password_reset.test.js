'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const http = require('http');
const bcrypt = require('bcrypt');
const express = require('express');

const { supabase } = require('../config/supabase');
const emailService = require('../services/emailService');
const authService = require('../services/authService');
const authRoutes = require('../routes/authRoutes');
const { errorMiddleware } = require('../middleware/errorMiddleware');

function hashSha256(val) {
  return crypto.createHash('sha256').update(val).digest('hex');
}

function createInMemorySupabaseStub(initialUsers = []) {
  const users = initialUsers.map((u) => ({ ...u }));
  const resetTokens = [];
  let tokenSeq = 1;

  function makeQuery(tableName) {
    const state = {
      op: 'select',
      updates: null,
      inserts: null,
      filters: [],
      isNullCols: [],
      singleMode: null,
    };

    const builder = {
      select() {
        return builder;
      },
      insert(rows) {
        state.op = 'insert';
        state.inserts = Array.isArray(rows) ? rows : [rows];
        return builder;
      },
      update(values) {
        state.op = 'update';
        state.updates = { ...values };
        return builder;
      },
      eq(col, val) {
        state.filters.push([col, val]);
        return builder;
      },
      is(col, val) {
        if (val === null) state.isNullCols.push(col);
        return builder;
      },
      maybeSingle() {
        state.singleMode = 'maybeSingle';
        return execute();
      },
      then(resolve, reject) {
        return execute().then(resolve, reject);
      },
    };

    async function execute() {
      const store = tableName === 'users' ? users : resetTokens;

      const matches = (row) => {
        for (const [c, v] of state.filters) {
          if (row[c] !== v) return false;
        }
        for (const c of state.isNullCols) {
          if (row[c] !== null && row[c] !== undefined) return false;
        }
        return true;
      };

      if (state.op === 'insert') {
        const inserted = state.inserts.map((r) => {
          const rec = {
            id: tableName === 'password_reset_tokens' ? `00000000-0000-4000-8000-${String(tokenSeq++).padStart(12, '0')}` : users.length + 1,
            used_at: null,
            created_at: new Date().toISOString(),
            ...r,
          };
          store.push(rec);
          return { ...rec };
        });
        return { data: inserted, error: null };
      }

      if (state.op === 'update') {
        const updatedRows = [];
        for (const row of store) {
          if (matches(row)) {
            Object.assign(row, state.updates);
            updatedRows.push({ ...row });
          }
        }
        if (state.singleMode === 'maybeSingle') {
          return { data: updatedRows[0] || null, error: null };
        }
        return { data: updatedRows, error: null };
      }

      const found = store.filter(matches).map((r) => ({ ...r }));
      if (state.singleMode === 'maybeSingle') {
        return { data: found[0] || null, error: null };
      }
      return { data: found, error: null };
    }

    return builder;
  }

  return {
    users,
    resetTokens,
    from: (tableName) => makeQuery(tableName),
  };
}

describe('Password Reset & Forgot Password Tests', () => {
  it('requestPasswordReset returns generic anti-enumeration message for unknown email', async () => {
    const origFrom = supabase.from;
    const origSend = emailService.sendPasswordResetEmail;
    const stub = createInMemorySupabaseStub([]);
    let emailSentCount = 0;

    supabase.from = stub.from;
    emailService.sendPasswordResetEmail = async () => {
      emailSentCount++;
    };

    try {
      const res = await authService.requestPasswordReset({ email: 'missing@example.com' });
      assert.strictEqual(res.message, 'If an account with that email exists, a password reset link has been sent.');
      assert.strictEqual(emailSentCount, 0);
      assert.strictEqual(stub.resetTokens.length, 0);
    } finally {
      supabase.from = origFrom;
      emailService.sendPasswordResetEmail = origSend;
    }
  });

  it('requestPasswordReset stores only SHA-256 hash (~30m expiry), invalidates prior unused tokens, and sends raw token', async () => {
    const origFrom = supabase.from;
    const origSend = emailService.sendPasswordResetEmail;
    const initialHash = await bcrypt.hash('OldPass123', 10);
    const stub = createInMemorySupabaseStub([
      { id: 7, name: 'Alice', email: 'alice@example.com', password: initialHash, is_email_verified: false },
    ]);

    const sentPayloads = [];
    supabase.from = stub.from;
    emailService.sendPasswordResetEmail = async (toEmail, toName, rawToken) => {
      sentPayloads.push({ toEmail, toName, rawToken });
    };

    try {
      await authService.requestPasswordReset({ email: '  ALICE@example.com  ' });
      await authService.requestPasswordReset({ email: 'alice@example.com' });

      assert.strictEqual(sentPayloads.length, 2);
      assert.strictEqual(stub.resetTokens.length, 2);

      // First token must be invalidated when second token is requested
      assert.ok(stub.resetTokens[0].used_at, 'Expected previous unused token to be invalidated');
      assert.strictEqual(stub.resetTokens[1].used_at, null);

      const rawToken = sentPayloads[1].rawToken;
      assert.match(rawToken, /^[a-f0-9]{64}$/);
      assert.notStrictEqual(stub.resetTokens[1].token_hash, rawToken);
      assert.strictEqual(stub.resetTokens[1].token_hash, hashSha256(rawToken));

      // Verify ~30-minute expiry window
      const ttlMs = new Date(stub.resetTokens[1].expires_at).getTime() - Date.now();
      assert.ok(ttlMs > 29 * 60 * 1000 && ttlMs <= 30 * 60 * 1000 + 2000);
      // Must not alter existing user's verification status
      assert.strictEqual(stub.users[0].is_email_verified, false);
    } finally {
      supabase.from = origFrom;
      emailService.sendPasswordResetEmail = origSend;
    }
  });

  it('resetPassword resets password with bcrypt, enforces single-use token, and leaves verification status unchanged', async () => {
    const origFrom = supabase.from;
    const origSend = emailService.sendPasswordResetEmail;
    const oldHash = await bcrypt.hash('InitialPass1', 10);
    const stub = createInMemorySupabaseStub([
      { id: 9, name: 'Bob', email: 'bob@example.com', password: oldHash, is_email_verified: false },
    ]);

    let capturedToken = null;
    supabase.from = stub.from;
    emailService.sendPasswordResetEmail = async (_e, _n, rawToken) => {
      capturedToken = rawToken;
    };

    try {
      await authService.requestPasswordReset({ email: 'bob@example.com' });
      const res = await authService.resetPassword({
        token: capturedToken,
        newPassword: 'NewStrongPassword99',
      });

      assert.strictEqual(res.userId, 9);
      assert.match(res.message, /Password reset successfully/);

      // Password is stored as a fresh bcrypt hash and matches new password
      assert.notStrictEqual(stub.users[0].password, 'NewStrongPassword99');
      assert.notStrictEqual(stub.users[0].password, oldHash);
      assert.strictEqual(await bcrypt.compare('NewStrongPassword99', stub.users[0].password), true);
      assert.strictEqual(await bcrypt.compare('InitialPass1', stub.users[0].password), false);
      assert.strictEqual(stub.users[0].is_email_verified, false);

      // Reusing the same token must fail (single-use)
      await assert.rejects(
        () => authService.resetPassword({ token: capturedToken, newPassword: 'AnotherPassword1' }),
        (err) => err.statusCode === 400 && /already been used/i.test(err.message)
      );
    } finally {
      supabase.from = origFrom;
      emailService.sendPasswordResetEmail = origSend;
    }
  });

  it('resetPassword rejects invalid, malformed, and expired tokens with HTTP 400', async () => {
    const origFrom = supabase.from;
    const oldHash = await bcrypt.hash('InitialPass1', 10);
    const stub = createInMemorySupabaseStub([
      { id: 12, name: 'Carol', email: 'carol@example.com', password: oldHash, is_email_verified: true },
    ]);

    const expiredRaw = crypto.randomBytes(32).toString('hex');
    stub.resetTokens.push({
      id: '00000000-0000-4000-8000-000000000099',
      user_id: 12,
      token_hash: hashSha256(expiredRaw),
      expires_at: new Date(Date.now() - 60 * 1000).toISOString(),
      used_at: null,
      created_at: new Date(Date.now() - 31 * 60 * 1000).toISOString(),
    });

    supabase.from = stub.from;

    try {
      // Malformed / short tokens
      for (const badToken of ['', null, 'short', 'not-hex-!@#$']) {
        await assert.rejects(
          () => authService.resetPassword({ token: badToken, newPassword: 'ValidPassword123' }),
          (err) => err.statusCode === 400
        );
      }

      // Unknown valid-format hex token
      const unknownHex = crypto.randomBytes(32).toString('hex');
      await assert.rejects(
        () => authService.resetPassword({ token: unknownHex, newPassword: 'ValidPassword123' }),
        (err) => err.statusCode === 400 && /invalid/i.test(err.message)
      );

      // Expired token
      await assert.rejects(
        () => authService.resetPassword({ token: expiredRaw, newPassword: 'ValidPassword123' }),
        (err) => err.statusCode === 400 && err.code === 'TOKEN_EXPIRED' && /expired/i.test(err.message)
      );

      // Ensure password remained unchanged
      assert.strictEqual(stub.users[0].password, oldHash);
    } finally {
      supabase.from = origFrom;
    }
  });

  it('POST /api/auth/forgot-password enforces input validation and rate limiting (429)', async () => {
    const origFrom = supabase.from;
    const stub = createInMemorySupabaseStub([]);
    supabase.from = stub.from;

    const app = express();
    app.use(express.json());
    app.use('/api/auth', authRoutes);
    app.use(errorMiddleware);

    let server = null;

    function postJson(port, path, body) {
      return new Promise((resolve, reject) => {
        const payload = JSON.stringify(body);
        const req = http.request(
          {
            hostname: '127.0.0.1',
            port,
            path,
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(payload),
              Connection: 'close',
            },
          },
          (res) => {
            let data = '';
            res.on('data', (c) => { data += c; });
            res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(data) }));
          }
        );
        req.on('error', reject);
        req.write(payload);
        req.end();
      });
    }

    try {
      await new Promise((resolve, reject) => {
        server = app.listen(0, '127.0.0.1', resolve);
        server.once('error', reject);
      });
      const { port } = server.address();

      // Invalid email payload rejected with 400 (count 1 against forgotPasswordLimiter)
      const badReq = await postJson(port, '/api/auth/forgot-password', { email: 'not-an-email' });
      assert.strictEqual(badReq.status, 400);

      // Next 4 valid requests hit anti-enumeration 200 (counts 2..5 against forgotPasswordLimiter max=5)
      for (let i = 0; i < 4; i++) {
        const okRes = await postJson(port, '/api/auth/forgot-password', { email: `nobody${i}@example.com` });
        assert.strictEqual(okRes.status, 200);
        assert.strictEqual(okRes.body.success, true);
      }

      // 6th request exceeds forgotPasswordLimiter (max=5) -> 429 Too Many Requests
      const limitedRes = await postJson(port, '/api/auth/forgot-password', { email: 'nobody5@example.com' });
      assert.strictEqual(limitedRes.status, 429);
      assert.strictEqual(limitedRes.body.success, false);
      assert.ok(limitedRes.headers['retry-after']);
    } finally {
      supabase.from = origFrom;
      if (server) {
        server.closeAllConnections?.();
        await new Promise((resolve) => server.close(resolve));
      }
    }
  });
});
