-- =============================================================
-- Smart Budget Tracker — Database Indexes (Supabase / PostgreSQL)
-- =============================================================
-- To apply:
-- Run after schema.sql in Supabase Dashboard -> SQL Editor
-- =============================================================

-- Users index
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users (email);

-- Categories index
CREATE INDEX IF NOT EXISTS idx_categories_user_id ON public.categories (user_id);

-- Transactions indexes
CREATE INDEX IF NOT EXISTS idx_transactions_user_id     ON public.transactions (user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_category_id ON public.transactions (category_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date        ON public.transactions (date);

-- Budgets index
CREATE INDEX IF NOT EXISTS idx_budgets_user_id ON public.budgets (user_id);

-- Goals index
CREATE INDEX IF NOT EXISTS idx_goals_user_id ON public.goals (user_id);

-- Audit logs index
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON public.audit_logs (user_id);
