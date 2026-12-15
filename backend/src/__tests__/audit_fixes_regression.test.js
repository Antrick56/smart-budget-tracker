'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { toCsv } = require('../utils/csv');
const { validate } = require('../middleware/validationMiddleware');
const transactionService = require('../services/transactionService');
const budgetService = require('../services/budgetService');
const reportService = require('../services/reportService');

describe('Controlled Audit Fixes Regression Tests', () => {
  it('toCsv neutralizes formula injection characters (=, +, -, @, tab, CR)', () => {
    const csv = toCsv([
      { note: '=cmd|calc', amount: '100', safe: 'Groceries' },
      { note: '+1+1', amount: '-50', safe: '@SUM(A1)' },
    ]);
    const lines = csv.split('\n');
    assert.strictEqual(lines[1], "'=cmd|calc,100,Groceries");
    assert.strictEqual(lines[2], "'+1+1,'-50,'@SUM(A1)");
  });

  it('validationMiddleware rejects calendar rollover dates like 2026-02-31 and trailing chars', () => {
    const mw = validate({ date: { required: true, type: 'date' } });
    for (const badDate of ['2026-02-31', '2026-04-31', '2026-01-01abc', '2026-02-29']) {
      let statusCode = null;
      let calledNext = false;
      mw(
        { body: { date: badDate } },
        { status: (c) => ({ json: () => { statusCode = c; } }) },
        () => { calledNext = true; }
      );
      assert.strictEqual(calledNext, false, `Expected ${badDate} to fail validation`);
      assert.strictEqual(statusCode, 400);
    }

    let validNext = false;
    mw(
      { body: { date: '2024-02-29' } }, // leap year
      { status: () => ({ json: () => {} }) },
      () => { validNext = true; }
    );
    assert.strictEqual(validNext, true);
  });

  it('reportService exports getByCategory and getMonthlyTrend cleanly', () => {
    assert.strictEqual(typeof reportService.getByCategory, 'function');
    assert.strictEqual(typeof reportService.getMonthlyTrend, 'function');
  });

  it('transactionService and budgetService export update functions', () => {
    assert.strictEqual(typeof transactionService.update, 'function');
    assert.strictEqual(typeof budgetService.update, 'function');
  });
});
