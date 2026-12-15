'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const { supabase } = require('../config/supabase');
const categoryController = require('../controllers/categoryController');

function mockRes() {
  const out = { statusCode: 200, body: null };
  const res = {
    status(code) {
      out.statusCode = code;
      return res;
    },
    json(payload) {
      out.body = payload;
      return res;
    },
  };
  return { out, res };
}

describe('Phase 1 — Database Security SQL & Category Referential Integrity Tests', () => {
  const allTables = [
    'users',
    'email_verification_tokens',
    'password_reset_tokens',
    'categories',
    'transactions',
    'budgets',
    'goals',
    'blockchain_records',
    'audit_logs',
  ];

  it('004_core_rls_and_integrity.sql and schema.sql enable RLS and restrict access to service_role across all 9 tables', () => {
    const migPath = path.resolve(__dirname, '../../../supabase/migrations/004_core_rls_and_integrity.sql');
    const schemaPath = path.resolve(__dirname, '../../../supabase/schema.sql');
    const migSql = fs.readFileSync(migPath, 'utf8');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');

    for (const sql of [migSql, schemaSql]) {
      for (const tbl of allTables) {
        assert.match(sql, new RegExp(`ALTER TABLE public\\.${tbl}\\s+ENABLE ROW LEVEL SECURITY`, 'i'));
        assert.match(sql, new RegExp(`public\\.${tbl}[\\s\\S]*FROM PUBLIC, anon, authenticated`, 'i'));
        assert.match(sql, new RegExp(`public\\.${tbl}[\\s\\S]*TO service_role`, 'i'));
      }
      const nonCommentSql = sql.replace(/--.*$/gm, '');
      assert.doesNotMatch(nonCommentSql, /\bDROP\s+TABLE\b/i);
      assert.doesNotMatch(nonCommentSql, /\bTRUNCATE\b/i);
      assert.doesNotMatch(nonCommentSql, /\bDISABLE ROW LEVEL SECURITY\b/i);
    }
  });

  it('categoryController.create rejects duplicate category names case-insensitively with HTTP 409', async () => {
    const origFrom = supabase.from;
    supabase.from = (table) => {
      assert.strictEqual(table, 'categories');
      return {
        select() { return this; },
        eq() { return this; },
        then(resolve) {
          return Promise.resolve({ data: [{ id: 10, name: 'Food' }], error: null }).then(resolve);
        },
      };
    };

    try {
      const { out, res } = mockRes();
      let nextErr = null;
      await categoryController.create(
        { user: { id: 1 }, body: { name: '  food ', type: 'expense' } },
        res,
        (e) => { nextErr = e; }
      );
      assert.strictEqual(nextErr, null);
      assert.strictEqual(out.statusCode, 409);
      assert.strictEqual(out.body.success, false);
    } finally {
      supabase.from = origFrom;
    }
  });

  it('categoryController.remove blocks deletion when budgets reference the category (prevents CASCADE budget wipe)', async () => {
    const origFrom = supabase.from;
    let deleteCalled = false;

    supabase.from = (table) => ({
      select() { return this; },
      eq() { return this; },
      delete() {
        deleteCalled = true;
        return this;
      },
      maybeSingle: async () => ({ data: null, error: null }),
      then(resolve) {
        if (table === 'transactions') return Promise.resolve({ count: 0, error: null }).then(resolve);
        if (table === 'budgets') return Promise.resolve({ count: 2, error: null }).then(resolve);
        return Promise.resolve({ count: 0, error: null }).then(resolve);
      },
    });

    try {
      const { out, res } = mockRes();
      let nextErr = null;
      await categoryController.remove(
        { user: { id: 1 }, params: { id: '5' } },
        res,
        (e) => { nextErr = e; }
      );
      assert.strictEqual(nextErr, null);
      assert.strictEqual(deleteCalled, false);
      assert.strictEqual(out.statusCode, 400);
      assert.match(out.body.message, /existing budgets/i);
    } finally {
      supabase.from = origFrom;
    }
  });

  it('categoryController.remove maps PostgreSQL 23503 FK race condition to HTTP 400', async () => {
    const origFrom = supabase.from;
    supabase.from = () => {
      let mode = 'select';
      return {
        select() { return this; },
        eq() { return this; },
        delete() {
          mode = 'delete';
          return this;
        },
        maybeSingle: async () => {
          if (mode === 'delete') return { data: null, error: { code: '23503', message: 'fk violation' } };
          return { data: null, error: null };
        },
        then(resolve) {
          return Promise.resolve({ count: 0, error: null }).then(resolve);
        },
      };
    };

    try {
      const { out, res } = mockRes();
      let nextErr = null;
      await categoryController.remove(
        { user: { id: 1 }, params: { id: '5' } },
        res,
        (e) => { nextErr = e; }
      );
      assert.strictEqual(nextErr, null);
      assert.strictEqual(out.statusCode, 400);
      assert.match(out.body.message, /referenced by existing financial records/i);
    } finally {
      supabase.from = origFrom;
    }
  });
});
