'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { validate } = require('../middleware/validationMiddleware');
const transactionService = require('../services/transactionService');

describe('Validation Middleware & Transaction Integrity Tests', () => {
  const transactionSchema = {
    category_id: { required: true, type: 'integer', gt: 0 },
    amount:      { required: true, type: 'number', gt: 0 },
    type:        { required: true, type: 'string', oneOf: ['income', 'expense'] },
    date:        { required: true, type: 'date' },
  };

  function runValidation(body) {
    const middleware = validate(transactionSchema);
    const req = { body };
    let status = null;
    let jsonBody = null;
    let nextCalled = false;

    const res = {
      status: (code) => {
        status = code;
        return {
          json: (data) => {
            jsonBody = data;
            return res;
          },
        };
      },
    };

    const next = () => {
      nextCalled = true;
    };

    middleware(req, res, next);
    return { status, jsonBody, nextCalled };
  }

  it('passes validation for valid transaction payload', () => {
    const { status, nextCalled } = runValidation({
      category_id: 3,
      amount: 150.50,
      type: 'expense',
      date: '2026-10-25',
    });

    assert.strictEqual(nextCalled, true);
    assert.strictEqual(status, null);
  });

  it('rejects missing category_id with HTTP 400', () => {
    const { status, jsonBody, nextCalled } = runValidation({
      amount: 50,
      type: 'expense',
      date: '2026-10-25',
    });

    assert.strictEqual(nextCalled, false);
    assert.strictEqual(status, 400);
    assert.match(jsonBody.message, /category_id is required/);
  });

  it('rejects string literals "undefined", "null", "NaN" preventing Postgres 22P02', () => {
    const literals = ['undefined', 'null', 'nan', 'NaN', 'Undefined'];
    for (const lit of literals) {
      const { status, jsonBody, nextCalled } = runValidation({
        category_id: lit,
        amount: 50,
        type: 'expense',
        date: '2026-10-25',
      });

      assert.strictEqual(nextCalled, false);
      assert.strictEqual(status, 400);
      assert.match(jsonBody.message, /category_id/);
    }
  });

  it('rejects non-integer category_id (floats or strings)', () => {
    const invalidCategoryIds = [1.5, 'abc', true, false, 0, -1];
    for (const catId of invalidCategoryIds) {
      const { status, jsonBody, nextCalled } = runValidation({
        category_id: catId,
        amount: 50,
        type: 'expense',
        date: '2026-10-25',
      });

      assert.strictEqual(nextCalled, false);
      assert.strictEqual(status, 400);
    }
  });

  it('rejects non-positive or zero amount', () => {
    const invalidAmounts = [0, -10, 'abc', null];
    for (const amt of invalidAmounts) {
      const { status, nextCalled } = runValidation({
        category_id: 1,
        amount: amt,
        type: 'expense',
        date: '2026-10-25',
      });

      assert.strictEqual(nextCalled, false);
      assert.strictEqual(status, 400);
    }
  });

  it('rejects invalid transaction type', () => {
    const { status, jsonBody, nextCalled } = runValidation({
      category_id: 1,
      amount: 100,
      type: 'transfer', // not in ['income', 'expense']
      date: '2026-10-25',
    });

    assert.strictEqual(nextCalled, false);
    assert.strictEqual(status, 400);
    assert.match(jsonBody.message, /type must be one of/);
  });

  it('rejects invalid or malformed date strings', () => {
    const invalidDates = ['invalid-date', '2026-99-99', '', 12345];
    for (const d of invalidDates) {
      const { status, nextCalled } = runValidation({
        category_id: 1,
        amount: 100,
        type: 'income',
        date: d,
      });

      assert.strictEqual(nextCalled, false);
      assert.strictEqual(status, 400);
    }
  });

  it('transactionService rejects invalid ID parameter to prevent Postgres 22P02', async () => {
    const invalidIds = ['undefined', 'NaN', 'abc', 0, -5, null];
    for (const id of invalidIds) {
      await assert.rejects(
        () => transactionService.getById(1, id),
        (err) => err.statusCode === 400
      );
      await assert.rejects(
        () => transactionService.remove(1, id),
        (err) => err.statusCode === 400
      );
    }
  });
});
