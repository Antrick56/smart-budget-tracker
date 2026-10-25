-- =============================================================
-- Migration: 002_email_verification.sql
-- Description: Adds is_email_verified column to users and
--              creates email_verification_tokens table.
-- =============================================================
-- INSTRUCTIONS TO APPLY:
-- 1. Log in to your Supabase project dashboard (https://supabase.com/dashboard).
-- 2. Navigate to SQL Editor -> New Query.
-- 3. Paste the contents of this file and click "Run".
-- 4. Verify completion via:
--      SELECT column_name, data_type, column_default 
--      FROM information_schema.columns 
--      WHERE table_name = 'users' AND column_name = 'is_email_verified';
-- =============================================================

-- Step 1: Add is_email_verified column to users table with DEFAULT FALSE
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS is_email_verified BOOLEAN NOT NULL DEFAULT FALSE;

-- Step 2: Policy for existing accounts
-- Mark existing active accounts with financial records (transactions, budgets, or goals) as verified
-- to prevent locking out existing users while requiring verification for unverified/new accounts.
UPDATE public.users
   SET is_email_verified = TRUE
 WHERE id IN (
   SELECT user_id FROM public.transactions
   UNION
   SELECT user_id FROM public.budgets
   UNION
   SELECT user_id FROM public.goals
 );

-- Step 3: Create email_verification_tokens table
CREATE TABLE IF NOT EXISTS public.email_verification_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  token_hash VARCHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Step 4: Create indexes for fast lookup and cleanup
CREATE INDEX IF NOT EXISTS idx_email_verification_tokens_token_hash
  ON public.email_verification_tokens (token_hash);

CREATE INDEX IF NOT EXISTS idx_email_verification_tokens_user_id
  ON public.email_verification_tokens (user_id);

CREATE INDEX IF NOT EXISTS idx_email_verification_tokens_expires_at
  ON public.email_verification_tokens (expires_at);

-- Step 5: Enable Row-Level Security
-- Tokens are managed backend-side using the Supabase service role key.
-- Enabling RLS prevents unauthorized direct client access via PostgREST.
ALTER TABLE public.email_verification_tokens ENABLE ROW LEVEL SECURITY;
