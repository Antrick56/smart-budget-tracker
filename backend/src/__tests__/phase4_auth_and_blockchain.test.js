'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');

const { supabase } = require('../config/supabase');
const authService = require('../services/authService');
const emailService = require('../services/emailService');
const integrityService = require('../services/integrityService');
const transactionController = require('../controllers/transactionController');

describe('Phase 4 — Auth Verification Hardening & Blockchain Integrity Tests', () => {
  it('signup rejects existing unverified email with verification_pending=true without calling sendVerificationEmail', async () => {
    const origFrom = supabase.from;
    const origSend = emailService.sendVerificationEmail;
    let sendCalled = false;

    emailService.sendVerificationEmail = async () => { sendCalled = true; };
    supabase.from = () => ({
      select(cols) {
        return {
          eq() { return this; },
          maybeSingle: async () => {
            if (cols === 'id') return { data: { id: 5 }, error: null };
            return { data: { is_email_verified: false }, error: null };
          },
        };
      },
    });

    try {
      await assert.rejects(
        () => authService.signup({ name: 'Spoofed', email: 'unverified@example.com', password: 'Password123' }),
        (err) => err.statusCode === 409 && err.verification_pending === true
      );
      assert.strictEqual(sendCalled, false);
    } finally {
      supabase.from = origFrom;
      emailService.sendVerificationEmail = origSend;
    }
  });

  it('verifyEmail rolls back token used_at if users.is_email_verified update fails', async () => {
    const origFrom = supabase.from;
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    const tokenRow = {
      id: 'tok-1',
      user_id: 4,
      token_hash: tokenHash,
      expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      used_at: null,
    };

    supabase.from = (table) => {
      if (table === 'email_verification_tokens') {
        let mode = 'select';
        let updatePayload = null;
        return {
          select() { return this; },
          update(vals) {
            mode = 'update';
            updatePayload = vals;
            return this;
          },
          eq() { return this; },
          is() { return this; },
          maybeSingle: async () => {
            if (mode === 'update') {
              tokenRow.used_at = updatePayload.used_at;
              return { data: { id: tokenRow.id }, error: null };
            }
            return { data: { ...tokenRow }, error: null };
          },
          then(resolve) {
            if (mode === 'update') tokenRow.used_at = updatePayload.used_at;
            return Promise.resolve({ error: null }).then(resolve);
          },
        };
      }
      if (table === 'users') {
        return {
          update() { return this; },
          eq: async () => ({ error: new Error('transient db write error') }),
        };
      }
      throw new Error(`Unexpected table ${table}`);
    };

    try {
      await assert.rejects(() => authService.verifyEmail(rawToken));
      assert.strictEqual(tokenRow.used_at, null, 'Expected used_at rollback when users update fails');
    } finally {
      supabase.from = origFrom;
    }
  });

  it('resendVerification cleans up newly inserted token if email sending fails', async () => {
    const origFrom = supabase.from;
    const origSend = emailService.sendVerificationEmail;
    const tokens = [];

    emailService.sendVerificationEmail = async () => {
      throw new Error('SMTP down');
    };

    supabase.from = (table) => {
      if (table === 'users') {
        return {
          select() { return this; },
          eq() { return this; },
          maybeSingle: async () => ({
            data: { id: 8, name: 'Test', email: 'test@example.com', is_email_verified: false },
            error: null,
          }),
        };
      }
      if (table === 'email_verification_tokens') {
        let mode = 'select';
        let filterHash = null;
        return {
          select() { return this; },
          update() { mode = 'update'; return this; },
          insert(row) {
            tokens.push({ ...row, used_at: null });
            return Promise.resolve({ error: null });
          },
          delete() { mode = 'delete'; return this; },
          eq(col, val) {
            if (col === 'token_hash') filterHash = val;
            return this;
          },
          is() { return this; },
          order() { return this; },
          limit() { return this; },
          maybeSingle: async () => ({ data: null, error: null }),
          then(resolve) {
            if (mode === 'delete' && filterHash) {
              const idx = tokens.findIndex((t) => t.token_hash === filterHash);
              if (idx !== -1) tokens.splice(idx, 1);
            }
            return Promise.resolve({ error: null }).then(resolve);
          },
        };
      }
      throw new Error(`Unexpected table ${table}`);
    };

    try {
      await assert.rejects(
        () => authService.resendVerification({ email: 'test@example.com' }),
        (err) => err.statusCode === 502
      );
      assert.strictEqual(tokens.length, 0, 'Expected failed delivery token to be deleted');
    } finally {
      supabase.from = origFrom;
      emailService.sendVerificationEmail = origSend;
    }
  });

  it('anchorTransactionAsync skips without creating FAILED rows when blockchain env is unconfigured', async () => {
    const origFrom = supabase.from;
    let dbTouched = false;
    supabase.from = () => {
      dbTouched = true;
      return {};
    };

    const origRpc = process.env.BLOCKCHAIN_RPC_URL;
    delete process.env.BLOCKCHAIN_RPC_URL;

    try {
      await integrityService.anchorTransactionAsync({
        id: 101,
        user_id: 1,
        category_id: 2,
        amount: 250,
        type: 'expense',
        date: '2026-12-01',
        created_at: '2026-12-01T00:00:00Z',
      });
      assert.strictEqual(dbTouched, false);
    } finally {
      supabase.from = origFrom;
      if (origRpc !== undefined) process.env.BLOCKCHAIN_RPC_URL = origRpc;
    }
  });

  it('transactionController.update blocks amount edits on CONFIRMED anchored transactions (409) while allowing note edits', async () => {
    const origFrom = supabase.from;
    const baseTx = {
      id: 42,
      user_id: 1,
      category_id: 3,
      amount: '500.00',
      type: 'expense',
      note: 'Old note',
      date: '2026-12-01',
      created_at: '2026-12-01T00:00:00Z',
      categories: { name: 'Food' },
    };

    supabase.from = (table) => {
      if (table === 'transactions') {
        let mode = 'select';
        let updatePayload = null;
        return {
          select() { return this; },
          update(vals) { mode = 'update'; updatePayload = vals; return this; },
          eq() { return this; },
          maybeSingle: async () => ({ data: { ...baseTx }, error: null }),
          single: async () => ({
            data: mode === 'update' ? { ...baseTx, ...updatePayload } : { ...baseTx },
            error: null,
          }),
        };
      }
      if (table === 'blockchain_records') {
        return {
          select() { return this; },
          eq() { return this; },
          maybeSingle: async () => ({ data: { id: 1, transaction_id: 42, status: 'CONFIRMED' }, error: null }),
        };
      }
      return { insert: async () => ({ error: null }) };
    };

    try {
      let status = 200;
      let body = null;
      const res = {
        status(c) { status = c; return res; },
        json(p) { body = p; return res; },
      };

      await transactionController.update(
        { user: { id: 1 }, params: { id: '42' }, body: { amount: 999 } },
        res,
        (e) => { throw e; }
      );
      assert.strictEqual(status, 409);
      assert.match(body.message, /blockchain-confirmed transaction/i);

      // Note-only update must succeed
      status = 200;
      body = null;
      await transactionController.update(
        { user: { id: 1 }, params: { id: '42' }, body: { note: 'Updated description' } },
        res,
        (e) => { throw e; }
      );
      assert.strictEqual(status, 200);
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.note, 'Updated description');
    } finally {
      supabase.from = origFrom;
    }
  });
});
