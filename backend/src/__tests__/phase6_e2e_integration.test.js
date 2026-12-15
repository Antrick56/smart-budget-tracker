'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');

const { generateToken } = require('../utils/jwt');
const { supabase } = require('../config/supabase');
const app = require('../server');

function createStatefulInMemorySupabase(userId = 77) {
  const categories = [];
  const transactions = [];
  const budgets = [];
  const goals = [];
  const blockchainRecords = [];
  const auditLogs = [];
  let seq = { categories: 1, transactions: 1, budgets: 1, goals: 1, audit_logs: 1 };

  function storeFor(table) {
    if (table === 'categories') return categories;
    if (table === 'transactions') return transactions;
    if (table === 'budgets') return budgets;
    if (table === 'goals') return goals;
    if (table === 'blockchain_records') return blockchainRecords;
    if (table === 'audit_logs') return auditLogs;
    return [];
  }

  function hydrateRow(table, row) {
    const out = { ...row };
    if (table === 'transactions' || table === 'budgets') {
      const cat = categories.find((c) => c.id === row.category_id);
      out.categories = cat ? { name: cat.name } : null;
    }
    return out;
  }

  return function from(table) {
    const state = {
      op: 'select',
      head: false,
      countMode: null,
      filters: [],
      gteFilters: [],
      lteFilters: [],
      ilikeFilters: [],
      inserts: null,
      updates: null,
      orders: [],
      rangeBounds: null,
      singleMode: null,
    };

    const builder = {
      select(_cols, opts = {}) {
        if (opts.head) state.head = true;
        if (opts.count) state.countMode = opts.count;
        return builder;
      },
      insert(rows) {
        state.op = 'insert';
        state.inserts = Array.isArray(rows) ? rows : [rows];
        return builder;
      },
      update(vals) {
        state.op = 'update';
        state.updates = { ...vals };
        return builder;
      },
      delete() {
        state.op = 'delete';
        return builder;
      },
      eq(col, val) {
        state.filters.push([col, val]);
        return builder;
      },
      gte(col, val) {
        state.gteFilters.push([col, val]);
        return builder;
      },
      lte(col, val) {
        state.lteFilters.push([col, val]);
        return builder;
      },
      ilike(col, pattern) {
        state.ilikeFilters.push([col, String(pattern).replace(/%/g, '').toLowerCase()]);
        return builder;
      },
      order(col, { ascending = true } = {}) {
        state.orders.push([col, ascending]);
        return builder;
      },
      range(fromIdx, toIdx) {
        state.rangeBounds = [fromIdx, toIdx];
        return builder;
      },
      single() {
        state.singleMode = 'single';
        return execute();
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
      const store = storeFor(table);
      const matches = (row) => {
        for (const [c, v] of state.filters) {
          if (row[c] !== v) return false;
        }
        for (const [c, v] of state.gteFilters) {
          if (String(row[c] || '') < String(v)) return false;
        }
        for (const [c, v] of state.lteFilters) {
          if (String(row[c] || '') > String(v)) return false;
        }
        for (const [c, v] of state.ilikeFilters) {
          if (!String(row[c] || '').toLowerCase().includes(v)) return false;
        }
        return true;
      };

      if (state.op === 'insert') {
        const created = state.inserts.map((r) => {
          const rec = {
            id: seq[table]++,
            created_at: '2026-12-14T10:00:00.000Z',
            ...r,
          };
          if (rec.amount !== undefined) rec.amount = String(Number(rec.amount).toFixed(2));
          if (rec.limit_amount !== undefined) rec.limit_amount = String(Number(rec.limit_amount).toFixed(2));
          if (rec.target_amount !== undefined) rec.target_amount = String(Number(rec.target_amount).toFixed(2));
          if (rec.current_amount !== undefined) rec.current_amount = String(Number(rec.current_amount).toFixed(2));
          store.push(rec);
          return hydrateRow(table, rec);
        });
        if (state.singleMode === 'single') return { data: created[0], error: null };
        return { data: created, error: null };
      }

      if (state.op === 'update') {
        const updated = [];
        for (const row of store) {
          if (matches(row)) {
            Object.assign(row, state.updates);
            updated.push(hydrateRow(table, row));
          }
        }
        if (state.singleMode === 'single' || state.singleMode === 'maybeSingle') {
          return { data: updated[0] || null, error: null };
        }
        return { data: updated, error: null };
      }

      if (state.op === 'delete') {
        const deleted = [];
        for (let i = store.length - 1; i >= 0; i--) {
          if (matches(store[i])) {
            deleted.push({ ...store[i] });
            store.splice(i, 1);
          }
        }
        if (state.singleMode === 'maybeSingle') return { data: deleted[0] || null, error: null };
        return { data: deleted, error: null };
      }

      let found = store.filter(matches).map((r) => hydrateRow(table, r));
      const total = found.length;

      for (let i = state.orders.length - 1; i >= 0; i--) {
        const [col, asc] = state.orders[i];
        found.sort((a, b) => {
          if (a[col] === b[col]) return 0;
          return (a[col] < b[col] ? -1 : 1) * (asc ? 1 : -1);
        });
      }

      if (state.rangeBounds) {
        const [f, t] = state.rangeBounds;
        found = found.slice(f, t + 1);
      }

      if (state.head) return { data: null, count: total, error: null };
      if (state.singleMode === 'maybeSingle') return { data: found[0] || null, error: null };
      if (state.singleMode === 'single') return { data: found[0] || null, error: null };
      return { data: found, count: state.countMode ? total : undefined, error: null };
    }

    return builder;
  };
}

function httpRequest(port, method, path, token, body) {
  return new Promise((resolve, reject) => {
    const payload = body !== undefined ? JSON.stringify(body) : null;
    const headers = { Connection: 'close' };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (payload) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(payload);
    }

    const req = http.request({ hostname: '127.0.0.1', port, path, method, headers }, (res) => {
      let raw = '';
      res.on('data', (c) => { raw += c; });
      res.on('end', () => {
        let parsed = raw;
        try { parsed = JSON.parse(raw); } catch {}
        resolve({ status: res.statusCode, headers: res.headers, body: parsed });
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

describe('Phase 6 — Full Authenticated End-to-End API Lifecycle & Financial Math Verification', () => {
  it('verifies categories, transactions, budgets, goals, reports, CSV formula protection, AI health score, and cleanup', async () => {
    const origFrom = supabase.from;
    const userId = 77;
    supabase.from = createStatefulInMemorySupabase(userId);
    const token = generateToken(userId);
    let server = null;

    try {
      await new Promise((resolve, reject) => {
        server = app.listen(0, '127.0.0.1', resolve);
        server.once('error', reject);
      });
      const { port } = server.address();

      // 1. Categories CRUD + Duplicate & Cascade Prevention
      const salaryCat = await httpRequest(port, 'POST', '/api/categories', token, { name: 'Salary', type: 'income' });
      const foodCat = await httpRequest(port, 'POST', '/api/categories', token, { name: 'Food', type: 'expense' });
      assert.strictEqual(salaryCat.status, 201);
      assert.strictEqual(foodCat.status, 201);

      const dupCat = await httpRequest(port, 'POST', '/api/categories', token, { name: '  food ', type: 'expense' });
      assert.strictEqual(dupCat.status, 409);

      // 2. Budgets CRUD (verifies budgetService.create fix & limit_amount > 0 validation)
      const zeroBudget = await httpRequest(port, 'POST', '/api/budgets', token, {
        category_id: foodCat.body.data.id,
        month: 12,
        year: 2026,
        limit_amount: 0,
      });
      assert.strictEqual(zeroBudget.status, 400);

      const foodBudget = await httpRequest(port, 'POST', '/api/budgets', token, {
        category_id: foodCat.body.data.id,
        month: 12,
        year: 2026,
        limit_amount: 300.3,
      });
      assert.strictEqual(foodBudget.status, 201);

      // Attempting to delete category referenced by a budget must fail (no cascade wipe)
      const delFoodCat = await httpRequest(port, 'DELETE', `/api/categories/${foodCat.body.data.id}`, token);
      assert.strictEqual(delFoodCat.status, 400);

      // 3. Transactions CRUD (with decimal precision and CSV formula note)
      const tx1 = await httpRequest(port, 'POST', '/api/transactions', token, {
        category_id: salaryCat.body.data.id,
        amount: 1000.5,
        type: 'income',
        date: '2026-12-01',
        note: 'Monthly paycheck',
      });
      const tx2 = await httpRequest(port, 'POST', '/api/transactions', token, {
        category_id: foodCat.body.data.id,
        amount: 100.1,
        type: 'expense',
        date: '2026-12-05',
        note: '=CMD|calc',
      });
      const tx3 = await httpRequest(port, 'POST', '/api/transactions', token, {
        category_id: foodCat.body.data.id,
        amount: 200.2,
        type: 'expense',
        date: '2026-12-10',
        note: 'Groceries',
      });
      assert.strictEqual(tx1.status, 201);
      assert.strictEqual(tx2.status, 201);
      assert.strictEqual(tx3.status, 201);

      // 4. Budget Utilization & Precision Check (100.10 + 200.20 === 300.30 -> at_limit)
      const budgetsRes = await httpRequest(port, 'GET', '/api/budgets?month=12&year=2026', token);
      assert.strictEqual(budgetsRes.status, 200);
      assert.strictEqual(budgetsRes.body.data[0].spent, 300.3);
      assert.strictEqual(budgetsRes.body.data[0].remaining, 0);
      assert.strictEqual(budgetsRes.body.data[0].status, 'at_limit');

      // 5. Goals CRUD & Progress Calculation
      const goalRes = await httpRequest(port, 'POST', '/api/goals', token, {
        name: 'Emergency Reserve',
        target_amount: 1000,
        current_amount: 500,
        target_date: '2027-06-30',
      });
      assert.strictEqual(goalRes.status, 201);
      assert.strictEqual(goalRes.body.data.progress, 50);

      // 6. Reports & Independent Math Check
      const summaryRes = await httpRequest(port, 'GET', '/api/reports/summary', token);
      assert.strictEqual(summaryRes.status, 200);
      assert.strictEqual(summaryRes.body.data.income, 1000.5);
      assert.strictEqual(summaryRes.body.data.expense, 300.3);
      assert.strictEqual(summaryRes.body.data.balance, 700.2);
      assert.strictEqual(summaryRes.body.data.incomeCount, 1);
      assert.strictEqual(summaryRes.body.data.expenseCount, 2);

      const advRes = await httpRequest(
        port,
        'GET',
        '/api/reports/advanced?start_date=2026-12-01&end_date=2026-12-31',
        token
      );
      assert.strictEqual(advRes.status, 200);
      assert.strictEqual(advRes.body.data.summary.netSavings, 700.2);
      assert.strictEqual(advRes.body.data.summary.transactionCount, 3);

      // 7. CSV Export + Formula Neutralization Check
      const csvRes = await httpRequest(port, 'GET', '/api/transactions/export/csv', token);
      assert.strictEqual(csvRes.status, 200);
      assert.match(csvRes.body, /'=CMD\|calc/);

      // 8. AI Insights & Chat Goal Progress Check
      const aiChatRes = await httpRequest(port, 'POST', '/api/ai/chat', token, { message: 'Show my goals progress' });
      assert.strictEqual(aiChatRes.status, 200);
      assert.match(aiChatRes.body.data.text, /\(50%\)/);

      // 9. Blockchain Node Status Check
      const integrityStatus = await httpRequest(port, 'GET', '/api/integrity/status', token);
      assert.strictEqual(integrityStatus.status, 200);
      assert.strictEqual(integrityStatus.body.data.status, 'unconfigured');

      // 10. Clean deletion of created records
      assert.strictEqual((await httpRequest(port, 'DELETE', `/api/transactions/${tx1.body.data.id}`, token)).status, 200);
      assert.strictEqual((await httpRequest(port, 'DELETE', `/api/transactions/${tx2.body.data.id}`, token)).status, 200);
      assert.strictEqual((await httpRequest(port, 'DELETE', `/api/transactions/${tx3.body.data.id}`, token)).status, 200);
      assert.strictEqual((await httpRequest(port, 'DELETE', `/api/budgets/${foodBudget.body.data.id}`, token)).status, 200);
      assert.strictEqual((await httpRequest(port, 'DELETE', `/api/goals/${goalRes.body.data.id}`, token)).status, 200);
      assert.strictEqual((await httpRequest(port, 'DELETE', `/api/categories/${foodCat.body.data.id}`, token)).status, 200);
      assert.strictEqual((await httpRequest(port, 'DELETE', `/api/categories/${salaryCat.body.data.id}`, token)).status, 200);
    } finally {
      supabase.from = origFrom;
      if (server) {
        server.closeAllConnections?.();
        await new Promise((resolve) => server.close(resolve));
      }
    }
  });
});
