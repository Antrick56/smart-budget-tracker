-- ============================================================
-- Migration: Add email verification support
-- File: add_email_verification.sql
-- Date: 2026-10-12
--
-- SAFE TO RUN ON EXISTING DATA:
-- - is_email_verified defaults to TRUE for existing rows so that
--   existing verified users are not locked out.
-- - New rows will have is_email_verified = FALSE until confirmed.
-- ============================================================


-- ── Step 1: Add is_email_verified column to users ───────────────────────────
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS is_email_verified BOOLEAN NOT NULL DEFAULT TRUE;

-- For NEW registrations after this migration, the application will
-- explicitly set is_email_verified = FALSE. The DEFAULT TRUE ensures
-- existing users remain accessible.


-- ── Step 2: Create email_verification_tokens table ──────────────────────────
CREATE TABLE IF NOT EXISTS email_verification_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  -- SHA-256 hex of the raw token — never store the raw token
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at    TIMESTAMPTZ,       -- NULL = unused, set on successful verification
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Indexes ──────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_evtokens_token_hash ON email_verification_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_evtokens_user_id    ON email_verification_tokens(user_id);


-- ── Step 3: Enable Row-Level Security ────────────────────────────────────────
-- Token lookups are done via service-role key so no RLS policies are needed
-- on this table. Just enable RLS to prevent accidental direct client access.
ALTER TABLE email_verification_tokens ENABLE ROW LEVEL SECURITY;

-- Service-role bypasses RLS by default in Supabase. No explicit policy needed.


-- ── Verification ─────────────────────────────────────────────────────────────
-- Run to confirm columns and table exist:
--   SELECT column_name, data_type, column_default
--     FROM information_schema.columns
--    WHERE table_name = 'users'
--      AND column_name = 'is_email_verified';
--
--   SELECT table_name FROM information_schema.tables
--    WHERE table_name = 'email_verification_tokens';
