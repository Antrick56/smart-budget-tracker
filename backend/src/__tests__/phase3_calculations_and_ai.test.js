'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { supabase } = require('../config/supabase');
const { fetchAllRows } = require('../utils/queryHelpers');
const reportService = require('../services/reportService');
const budgetService = require('../services/budgetService');
const transactionService = require('../services/transactionService');
const aiService = require('../services/aiService');

describe('Phase 3 — Financial Calculations, Pagination & AI Service Tests', () => {
  it('fetchAllRows iterates multi-page responses past PostgREST row limit', async () => {
    const dataset = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }];
    const rows = await fetchAllRows(async (from, to) => ({
      data: dataset.slice(from, to + 1),
      error: null,
    }), 2);

    assert.strictEqual(rows.length, 5);
    assert.deepStrictEqual(rows.map((r) => r.id), [1, 2, 3, 4, 5]);
  });

  it('reportService.getSummary and getAdvancedReport compute exact rounded figures and isolate same-named income/expense categories', async () => {
    const origFrom = supabase.from;
    const txs = [
      { id: 1, type: 'income', amount: '1000.10', date: '2026-10-01', category_id: 10, categories: { name: 'Bonus' } },
      { id: 2, type: 'expense', amount: '100.10', date: '2026-10-02', category_id: 11, categories: { name: 'Bonus' } },
      { id: 3, type: 'expense', amount: '200.20', date: '2026-10-03', category_id: 11, categories: { name: 'Bonus' } },
    ];

    supabase.from = () => ({
      select() { return this; },
      eq() { return this; },
      gte() { return this; },
      lte() { return this; },
      order() { return this; },
      range: async (from, to) => ({ data: txs.slice(from, to + 1), error: null }),
    });

    try {
      const summary = await reportService.getSummary(1);
      assert.strictEqual(summary.income, 1000.1);
      assert.strictEqual(summary.expense, 300.3);
      assert.strictEqual(summary.balance, 699.8);
      assert.strictEqual(summary.incomeCount, 1);
      assert.strictEqual(summary.expenseCount, 2);

      const adv = await reportService.getAdvancedReport(1, { start_date: '2026-10-01', end_date: '2026-10-31' });
      assert.strictEqual(adv.categories.length, 2);
      const incCat = adv.categories.find((c) => c.type === 'income');
      const expCat = adv.categories.find((c) => c.type === 'expense');
      assert.strictEqual(incCat.total, 1000.1);
      assert.strictEqual(expCat.total, 300.3);
      assert.strictEqual(typeof adv.summary.savingsRate, 'number');

      await assert.rejects(
        () => reportService.getAdvancedReport(1, { start_date: '2026-10-31', end_date: '2026-10-01' }),
        (err) => err.statusCode === 400
      );
      await assert.rejects(
        () => reportService.getAdvancedReport(1, { category_id: 'abc' }),
        (err) => err.statusCode === 400
      );
    } finally {
      supabase.from = origFrom;
    }
  });

  it('budgetService.list prevents floating-point drift on at_limit status and validates month/year query params', async () => {
    const origFrom = supabase.from;
    const budgets = [{ id: 1, user_id: 1, category_id: 5, month: 10, year: 2026, limit_amount: '300.30', categories: { name: 'Food' } }];
    const txs = [
      { category_id: 5, amount: '100.10', date: '2026-10-05' },
      { category_id: 5, amount: '200.20', date: '2026-10-12' },
    ];

    supabase.from = (table) => ({
      select() { return this; },
      eq() { return this; },
      gte() { return this; },
      lte() { return this; },
      order() { return this; },
      range: async (from, to) => ({
        data: (table === 'budgets' ? budgets : txs).slice(from, to + 1),
        error: null,
      }),
    });

    try {
      const list = await budgetService.list(1, { month: '10', year: '2026' });
      assert.strictEqual(list.length, 1);
      assert.strictEqual(list[0].spent, 300.3);
      assert.strictEqual(list[0].remaining, 0);
      assert.strictEqual(list[0].status, 'at_limit');

      await assert.rejects(
        () => budgetService.list(1, { month: 'abc' }),
        (err) => err.statusCode === 400
      );
      await assert.rejects(
        () => transactionService.list(1, { category_id: 'NaN' }),
        (err) => err.statusCode === 400
      );
      await assert.rejects(
        () => transactionService.list(1, { start_date: '2026-02-31' }),
        (err) => err.statusCode === 400
      );
    } finally {
      supabase.from = origFrom;
    }
  });

  it('aiService computes goal progress accurately in chat, refuses wrong budget category fallback, and tracks newest recurring amount', async () => {
    const recurring = aiService.detectRecurringTransactions([
      { note: 'Netflix Plan', amount: 649, type: 'expense', category_id: 2, category_name: 'Subscriptions', date: '2026-10-05' },
      { note: 'Netflix Plan', amount: 499, type: 'expense', category_id: 2, category_name: 'Subscriptions', date: '2026-09-05' },
    ]);
    assert.strictEqual(recurring.length, 1);
    assert.strictEqual(recurring[0].amount, 649);
    assert.strictEqual(recurring[0].nextExpectedDate, '2026-11-04');

    const origFrom = supabase.from;
    supabase.from = (table) => {
      const dataByTable = {
        goals: [{ id: 1, name: 'Laptop', target_amount: '1000', current_amount: '1000' }],
        categories: [{ id: 9, name: 'Food', type: 'expense' }],
      };
      const rows = dataByTable[table] || [];
      const chain = {
        select() { return chain; },
        eq() { return chain; },
        gte() { return chain; },
        lte() { return chain; },
        order() { return chain; },
        range: async () => ({ data: rows, count: rows.length, error: null }),
        then(resolve, reject) {
          return Promise.resolve({ data: rows, count: rows.length, error: null }).then(resolve, reject);
        },
      };
      return chain;
    };

    try {
      const goalReply = await aiService.processChatMessage(1, 'How are my goals progressing?');
      assert.match(goalReply.text, /\(100%\)/);

      const badBudgetReply = await aiService.processChatMessage(1, 'Create a 5000 budget for Travel');
      assert.strictEqual(badBudgetReply.proposal, undefined);
      assert.match(badBudgetReply.text, /could not find an expense category matching/i);
    } finally {
      supabase.from = origFrom;
    }
  });
});
