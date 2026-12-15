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
CREATE INDEX IF NOT EXISTS idx_transactions_user_date   ON public.transactions (user_id, date DESC);

-- Budgets indexes
CREATE INDEX IF NOT EXISTS idx_budgets_user_id     ON public.budgets (user_id);
CREATE INDEX IF NOT EXISTS idx_budgets_user_period ON public.budgets (user_id, year, month);

-- Goals index
CREATE INDEX IF NOT EXISTS idx_goals_user_id ON public.goals (user_id);

-- Audit logs index
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON public.audit_logs (user_id);

-- Blockchain records indexes
CREATE INDEX IF NOT EXISTS idx_blockchain_records_transaction_id ON public.blockchain_records (transaction_id);
CREATE INDEX IF NOT EXISTS idx_blockchain_records_status         ON public.blockchain_records (status);

-- Email verification token indexes
CREATE INDEX IF NOT EXISTS idx_email_verification_tokens_token_hash ON public.email_verification_tokens (token_hash);
CREATE INDEX IF NOT EXISTS idx_email_verification_tokens_user_id    ON public.email_verification_tokens (user_id);
CREATE INDEX IF NOT EXISTS idx_email_verification_tokens_expires_at ON public.email_verification_tokens (expires_at);

-- Password reset token indexes
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_token_hash ON public.password_reset_tokens (token_hash);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_id    ON public.password_reset_tokens (user_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_expires_at ON public.password_reset_tokens (expires_at);
