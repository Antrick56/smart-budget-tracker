'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const express = require('express');

const { generateToken } = require('../utils/jwt');
const { supabase } = require('../config/supabase');
const { validate } = require('../middleware/validationMiddleware');
const { toCsv } = require('../utils/csv');
const budgetService = require('../services/budgetService');
const goalRoutes = require('../routes/goalRoutes');
const goalController = require('../controllers/goalController');
const { errorMiddleware } = require('../middleware/errorMiddleware');

describe('Phase 2 — Critical Budget Fix, Validation Hardening & CSV Tests', () => {
  it('budgetService.create succeeds with valid expense category (no ReferenceError on updates)', async () => {
    const origFrom = supabase.from;
    supabase.from = (table) => {
      if (table === 'categories') {
        return {
          select() { return this; },
          eq() { return this; },
          maybeSingle: async () => ({ data: { id: 3, type: 'expense' }, error: null }),
        };
      }
      if (table === 'budgets') {
        return {
          insert(row) {
            return {
              select() { return this; },
              single: async () => ({
                data: { id: 99, ...row, limit_amount: String(row.limit_amount) },
                error: null,
              }),
            };
          },
        };
      }
      throw new Error(`Unexpected table ${table}`);
    };

    try {
      const created = await budgetService.create(4, {
        category_id: 3,
        month: 12,
        year: 2026,
        limit_amount: 5000,
      });
      assert.strictEqual(created.id, 99);
      assert.strictEqual(created.limit_amount, 5000);
    } finally {
      supabase.from = origFrom;
    }
  });

  it('validationMiddleware rejects empty strings, arrays, booleans, and Infinity on optional numeric/integer fields', () => {
    const mw = validate({
      amount: { required: false, type: 'number', gte: 0 },
      qty:    { required: false, type: 'integer', gt: 0 },
    });

    for (const bad of ['', '   ', [5], true, Infinity, -Infinity, NaN]) {
      let statusCode = null;
      let nextCalled = false;
      mw(
        { body: { amount: bad } },
        { status: (c) => ({ json: () => { statusCode = c; } }) },
        () => { nextCalled = true; }
      );
      assert.strictEqual(nextCalled, false, `Expected number ${String(bad)} to be rejected`);
      assert.strictEqual(statusCode, 400);

      statusCode = null;
      nextCalled = false;
      mw(
        { body: { qty: bad } },
        { status: (c) => ({ json: () => { statusCode = c; } }) },
        () => { nextCalled = true; }
      );
      assert.strictEqual(nextCalled, false, `Expected integer ${String(bad)} to be rejected`);
      assert.strictEqual(statusCode, 400);
    }
  });

  it('goalRoutes validates target_date & optional numbers, and goalController.update rejects empty payloads', async () => {
    const app = express();
    app.use(express.json());
    app.use('/api/goals', goalRoutes);
    app.use(errorMiddleware);

    const token = generateToken(1);
    let server = null;

    function send(port, method, path, body) {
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
            res.on('data', (c) => { data += c; });
            res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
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

      const badDate = await send(port, 'POST', '/api/goals', {
        name: 'Emergency Fund',
        target_amount: 1000,
        target_date: '2026-02-31',
      });
      assert.strictEqual(badDate.status, 400);

      const blankCurrent = await send(port, 'PUT', '/api/goals/1', {
        current_amount: '',
      });
      assert.strictEqual(blankCurrent.status, 400);

      const emptyPut = await send(port, 'PUT', '/api/goals/1', {});
      assert.strictEqual(emptyPut.status, 400);
      assert.match(emptyPut.body.message, /No valid fields/i);
    } finally {
      if (server) {
        server.closeAllConnections?.();
        await new Promise((resolve) => server.close(resolve));
      }
    }

    // Verify goalController.create returns consistent progress
    const origFrom = supabase.from;
    supabase.from = (table) => {
      if (table === 'goals') {
        return {
          insert(row) {
            return {
              select() { return this; },
              single: async () => ({
                data: { id: 7, ...row, target_amount: String(row.target_amount), current_amount: String(row.current_amount) },
                error: null,
              }),
            };
          },
        };
      }
      return { insert: async () => ({ error: null }) };
    };

    try {
      let outStatus = 200;
      let outJson = null;
      const res = {
        status(c) { outStatus = c; return res; },
        json(p) { outJson = p; return res; },
      };
      await goalController.create(
        { user: { id: 1 }, body: { name: 'Laptop', target_amount: 1000, current_amount: 250 } },
        res,
        (e) => { throw e; }
      );
      assert.strictEqual(outStatus, 201);
      assert.strictEqual(outJson.data.progress, 25);
    } finally {
      supabase.from = origFrom;
    }
  });

  it('toCsv wraps fields containing carriage returns in double quotes', () => {
    const csv = toCsv([{ note: 'Line1\rLine2', amount: 50 }]);
    const lines = csv.split('\n');
    assert.strictEqual(lines[1], '"Line1\rLine2",50');
  });
});
