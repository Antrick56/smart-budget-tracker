-- =============================================================
-- Smart Budget Tracker — Database Schema (Supabase / PostgreSQL)
-- =============================================================
-- To apply:
-- 1. Open your Supabase Project Dashboard
-- 2. Go to "SQL Editor" -> "New query"
-- 3. Paste and run this SQL script
-- =============================================================

-- ── Users ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100)  NOT NULL,
  email         VARCHAR(255)  NOT NULL UNIQUE,
  password      VARCHAR(255)  NOT NULL,          -- bcrypt hash, never plaintext
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON public.users (email);

-- ── Categories ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.categories (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER       NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name          VARCHAR(100)  NOT NULL,
  type          VARCHAR(10)   NOT NULL CHECK (type IN ('income', 'expense')),
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_categories_user_id ON public.categories (user_id);

-- ── Transactions ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.transactions (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER       NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  category_id   INTEGER       NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  amount        NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  type          VARCHAR(10)   NOT NULL CHECK (type IN ('income', 'expense')),
  note          TEXT,
  date          DATE          NOT NULL,
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_user_id     ON public.transactions (user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_category_id ON public.transactions (category_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date        ON public.transactions (date);

-- ── Budgets ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.budgets (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER       NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  category_id   INTEGER       NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  month         INTEGER       NOT NULL CHECK (month BETWEEN 1 AND 12),
  year          INTEGER       NOT NULL CHECK (year BETWEEN 2000 AND 2100),
  limit_amount  NUMERIC(12,2) NOT NULL CHECK (limit_amount >= 0),
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, category_id, month, year)
);

CREATE INDEX IF NOT EXISTS idx_budgets_user_id ON public.budgets (user_id);

-- ── Financial Goals ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.goals (
  id              SERIAL PRIMARY KEY,
  user_id         INTEGER       NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name            VARCHAR(200)  NOT NULL,
  target_amount   NUMERIC(12,2) NOT NULL CHECK (target_amount > 0),
  current_amount  NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (current_amount >= 0),
  target_date     DATE,
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_goals_user_id ON public.goals (user_id);

-- ── Audit Logs ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER       NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  action        VARCHAR(50)   NOT NULL,
  entity_type   VARCHAR(50)   NOT NULL,
  entity_id     INTEGER,
  description   TEXT,
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON public.audit_logs (user_id);
