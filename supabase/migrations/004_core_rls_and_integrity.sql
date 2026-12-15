-- =============================================================
-- Migration: 004_core_rls_and_integrity.sql
-- Description: Enables Row-Level Security (RLS) across all core
--              public tables, locks down anon/authenticated
--              PostgREST access in favor of backend service_role,
--              and adds missing performance/lookup indexes.
-- =============================================================
-- SAFETY:
-- - Non-destructive: Does NOT drop, truncate, or modify any existing rows.
-- - Preserves full backend functionality via service_role grants.
-- - Run in Supabase Dashboard -> SQL Editor -> New query.
-- =============================================================

-- 1. Enable Row-Level Security on ALL 9 application tables
ALTER TABLE public.users                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_verification_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.password_reset_tokens     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blockchain_records        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs                ENABLE ROW LEVEL SECURITY;

-- 2. Revoke direct table & sequence access from unauthenticated/client roles
--    (Backend authenticates users with custom JWT + bcrypt and accesses Postgres via service_role.)
REVOKE ALL ON TABLE
  public.users,
  public.email_verification_tokens,
  public.password_reset_tokens,
  public.categories,
  public.transactions,
  public.budgets,
  public.goals,
  public.blockchain_records,
  public.audit_logs
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated;

-- 3. Explicitly grant full backend access to service_role
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.users,
  public.email_verification_tokens,
  public.password_reset_tokens,
  public.categories,
  public.transactions,
  public.budgets,
  public.goals,
  public.blockchain_records,
  public.audit_logs
TO service_role;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- 4. Ensure all essential and composite indexes exist
CREATE INDEX IF NOT EXISTS idx_users_email                        ON public.users (email);
CREATE INDEX IF NOT EXISTS idx_categories_user_id                 ON public.categories (user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id               ON public.transactions (user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_category_id           ON public.transactions (category_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date                  ON public.transactions (date);
CREATE INDEX IF NOT EXISTS idx_transactions_user_date             ON public.transactions (user_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_budgets_user_id                    ON public.budgets (user_id);
CREATE INDEX IF NOT EXISTS idx_budgets_user_period                ON public.budgets (user_id, year, month);
CREATE INDEX IF NOT EXISTS idx_goals_user_id                      ON public.goals (user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id                 ON public.audit_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_blockchain_records_transaction_id  ON public.blockchain_records (transaction_id);
CREATE INDEX IF NOT EXISTS idx_blockchain_records_status          ON public.blockchain_records (status);
CREATE INDEX IF NOT EXISTS idx_email_verification_tokens_hash     ON public.email_verification_tokens (token_hash);
CREATE INDEX IF NOT EXISTS idx_email_verification_tokens_user_id  ON public.email_verification_tokens (user_id);
CREATE INDEX IF NOT EXISTS idx_email_verification_tokens_expires  ON public.email_verification_tokens (expires_at);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_token_hash   ON public.password_reset_tokens (token_hash);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_id      ON public.password_reset_tokens (user_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_expires_at   ON public.password_reset_tokens (expires_at);

-- =============================================================
-- VERIFICATION QUERIES (run after applying migration):
--
-- 1) Confirm RLS enabled on all 9 tables:
-- SELECT tablename, rowsecurity
-- FROM pg_tables
-- WHERE schemaname = 'public'
-- ORDER BY tablename;
--
-- 2) Confirm zero privileges for anon/authenticated and full CRUD for service_role:
-- SELECT grantee, table_name, privilege_type
-- FROM information_schema.role_table_grants
-- WHERE table_schema = 'public'
--   AND grantee IN ('anon', 'authenticated', 'service_role')
-- ORDER BY table_name, grantee, privilege_type;
-- =============================================================
