'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const express = require('express');

const { generateToken } = require('../utils/jwt');
const { supabase } = require('../config/supabase');
const budgetRoutes = require('../routes/budgetRoutes');
const budgetService = require('../services/budgetService');
const { errorMiddleware } = require('../middleware/errorMiddleware');

describe('Budget Validation Consistency Regression Tests', () => {
  function createApp() {
    const app = express();
    app.use(express.json());
    app.use('/api/budgets', budgetRoutes);
    app.use(errorMiddleware);
    return app;
  }

  function requestJson(port, method, path, token, body) {
    return new Promise((resolve, reject) => {
      const payload = JSON.stringify(body);
      const req = http.request(
        {
          hostname: '127.0.0.1',
          port,
          path,
          method,
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(payload),
            Authorization: `Bearer ${token}`,
            Connection: 'close',
          },
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => { data += chunk; });
          res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
        }
      );
      req.on('error', reject);
      req.write(payload);
      req.end();
    });
  }

  it('POST /api/budgets and PUT /api/budgets/:id reject zero and negative limit_amount at route validation (HTTP 400)', async () => {
    const app = createApp();
    const token = generateToken(1);
    let server = null;

    try {
      await new Promise((resolve, reject) => {
        server = app.listen(0, '127.0.0.1', resolve);
        server.once('error', reject);
      });
      const { port } = server.address();

      for (const badLimit of [0, -1, -50.25, '0']) {
        const postRes = await requestJson(port, 'POST', '/api/budgets', token, {
          category_id: 1,
          month: 12,
          year: 2026,
          limit_amount: badLimit,
        });
        assert.strictEqual(postRes.status, 400, `POST expected 400 for limit_amount=${badLimit}`);
        assert.strictEqual(postRes.body.success, false);
        assert.match(postRes.body.message, /limit_amount must be greater than 0/);

        const putRes = await requestJson(port, 'PUT', '/api/budgets/1', token, {
          limit_amount: badLimit,
        });
        assert.strictEqual(putRes.status, 400, `PUT expected 400 for limit_amount=${badLimit}`);
        assert.strictEqual(putRes.body.success, false);
        assert.match(putRes.body.message, /limit_amount must be greater than 0/);
      }
    } finally {
      if (server) {
        server.closeAllConnections?.();
        await new Promise((resolve) => server.close(resolve));
      }
    }
  });

  it('budgetService.create and budgetService.update enforce limit_amount > 0 consistently', async () => {
    for (const badLimit of [0, -10, '0']) {
      await assert.rejects(
        () => budgetService.create(1, { category_id: 1, month: 12, year: 2026, limit_amount: badLimit }),
        (err) => err.statusCode === 400 && /limit_amount must be a positive number/i.test(err.message)
      );
    }

    const origFrom = supabase.from;
    supabase.from = () => ({
      select() { return this; },
      eq() { return this; },
      maybeSingle: async () => ({ data: { id: 1 }, error: null }),
    });

    try {
      for (const badLimit of [0, -5, '0']) {
        await assert.rejects(
          () => budgetService.update(1, 1, { limit_amount: badLimit }),
          (err) => err.statusCode === 400 && /limit_amount must be a positive number/i.test(err.message)
        );
      }
    } finally {
      supabase.from = origFrom;
    }
  });
});
