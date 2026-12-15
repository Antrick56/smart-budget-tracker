-- =============================================================
-- Migration: 003_password_reset.sql
-- Description: Creates public.password_reset_tokens table for
--              secure single-use, 30-minute password reset tokens.
-- =============================================================
-- INSTRUCTIONS TO APPLY IN SUPABASE:
-- 1. Open your Supabase Dashboard -> SQL Editor -> New query.
-- 2. Paste and run this entire script.
-- 3. Verify table & RLS:
--      SELECT tablename, rowsecurity
--      FROM pg_tables
--      WHERE schemaname = 'public' AND tablename = 'password_reset_tokens';
-- =============================================================

CREATE TABLE IF NOT EXISTS public.password_reset_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  token_hash VARCHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_token_hash
  ON public.password_reset_tokens (token_hash);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_id
  ON public.password_reset_tokens (user_id);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_expires_at
  ON public.password_reset_tokens (expires_at);

-- Enable Row-Level Security so anon/authenticated PostgREST clients cannot access tokens
ALTER TABLE public.password_reset_tokens ENABLE ROW LEVEL SECURITY;

-- Restrict table access exclusively to backend service_role
REVOKE ALL ON TABLE public.password_reset_tokens FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.password_reset_tokens TO service_role;
