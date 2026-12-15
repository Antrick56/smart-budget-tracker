'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');

const app = require('../server');
const { supabase } = require('../config/supabase');
const { generateToken } = require('../utils/jwt');
const budgetService = require('../services/budgetService');

function sendHttpRequest(port, method, path, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const reqHeaders = { Connection: 'close', ...headers };
    if (payload) {
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(payload);
    }

    const req = http.request(
      { hostname: '127.0.0.1', port, path, method, headers: reqHeaders },
      (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          let parsed = null;
          try {
            parsed = JSON.parse(data);
          } catch {
            parsed = data;
          }
          resolve({ status: res.statusCode, headers: res.headers, body: parsed });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

describe('Final Cycle — Security Headers, Password Limits & Budget Update Consistency', () => {
  it('Express server emits hardened security headers on API responses', async () => {
    let server = null;
    try {
      await new Promise((resolve, reject) => {
        server = app.listen(0, '127.0.0.1', resolve);
        server.once('error', reject);
      });
      const { port } = server.address();

      const res = await sendHttpRequest(port, 'GET', '/api/unknown-route-security-check');
      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.headers['x-content-type-options'], 'nosniff');
      assert.strictEqual(res.headers['x-frame-options'], 'DENY');
      assert.strictEqual(res.headers['referrer-policy'], 'strict-origin-when-cross-origin');
      assert.strictEqual(res.headers['permissions-policy'], 'camera=(), microphone=(), geolocation=()');
      assert.strictEqual(res.headers['cross-origin-resource-policy'], 'same-site');
      assert.strictEqual(res.headers['content-security-policy'], "default-src 'none'; frame-ancestors 'none'");
    } finally {
      if (server) {
        server.closeAllConnections?.();
        await new Promise((resolve) => server.close(resolve));
      }
    }
  });

  it('authRoutes enforces bcrypt 72-character maximum on signup, reset-password, and change-password', async () => {
    let server = null;
    try {
      await new Promise((resolve, reject) => {
        server = app.listen(0, '127.0.0.1', resolve);
        server.once('error', reject);
      });
      const { port } = server.address();
      const overLimitPassword = 'A'.repeat(73);
      const token = generateToken(1);

      const signupRes = await sendHttpRequest(port, 'POST', '/api/auth/signup', {}, {
        name: 'Test User',
        email: 'bcrypt-limit-check@example.com',
        password: overLimitPassword,
      });
      assert.strictEqual(signupRes.status, 400);
      assert.match(signupRes.body.message, /at most 72/);

      const resetRes = await sendHttpRequest(port, 'POST', '/api/auth/reset-password', {}, {
        token: 'sampletoken123456',
        newPassword: overLimitPassword,
      });
      assert.strictEqual(resetRes.status, 400);
      assert.match(resetRes.body.message, /at most 72/);

      const changeRes = await sendHttpRequest(
        port,
        'PUT',
        '/api/auth/change-password',
        { Authorization: `Bearer ${token}` },
        {
          currentPassword: 'oldPassword123',
          newPassword: overLimitPassword,
        }
      );
      assert.strictEqual(changeRes.status, 400);
      assert.match(changeRes.body.message, /at most 72/);
    } finally {
      if (server) {
        server.closeAllConnections?.();
        await new Promise((resolve) => server.close(resolve));
      }
    }
  });

  it('budgetService.update recalculates spent, remaining, utilization, and status matching list()', async () => {
    const origFrom = supabase.from;
    supabase.from = (table) => {
      if (table === 'budgets') {
        const chain = {
          select() { return chain; },
          update(updates) {
            chain._updates = updates;
            return chain;
          },
          eq() { return chain; },
          maybeSingle: async () => ({ data: { id: 12 }, error: null }),
          single: async () => ({
            data: {
              id: 12,
              user_id: 7,
              category_id: 3,
              month: 12,
              year: 2026,
              limit_amount: String(chain._updates?.limit_amount ?? 5000),
              created_at: '2026-12-01T00:00:00.000Z',
              categories: { name: 'Groceries' },
            },
            error: null,
          }),
        };
        return chain;
      }

      if (table === 'transactions') {
        const chain = {
          select() { return chain; },
          eq() { return chain; },
          gte() { return chain; },
          lte() { return chain; },
          order() { return chain; },
          range: async () => ({
            data: [
              { category_id: 3, amount: '1250.50', date: '2026-12-03' },
              { category_id: 3, amount: '749.50', date: '2026-12-10' },
            ],
            error: null,
          }),
        };
        return chain;
      }

      throw new Error(`Unexpected table ${table}`);
    };

    try {
      const updated = await budgetService.update(7, 12, { limit_amount: 4000 });
      assert.strictEqual(updated.id, 12);
      assert.strictEqual(updated.category_name, 'Groceries');
      assert.strictEqual(updated.limit_amount, 4000);
      assert.strictEqual(updated.spent, 2000);
      assert.strictEqual(updated.remaining, 2000);
      assert.strictEqual(updated.utilization, 50);
      assert.strictEqual(updated.status, 'on_track');

      const overspentUpdate = await budgetService.update(7, 12, { limit_amount: 1500 });
      assert.strictEqual(overspentUpdate.limit_amount, 1500);
      assert.strictEqual(overspentUpdate.spent, 2000);
      assert.strictEqual(overspentUpdate.remaining, -500);
      assert.strictEqual(overspentUpdate.utilization, 133);
      assert.strictEqual(overspentUpdate.status, 'overspent');
    } finally {
      supabase.from = origFrom;
    }
  });
});
