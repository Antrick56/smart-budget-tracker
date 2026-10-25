-- =============================================================
-- Smart Budget Tracker — Complete Database Setup
-- =============================================================
-- Execution Order:
--   1. schema.sql    (Tables, Primary Keys, Constraints, Foreign Keys)
--   2. indexes.sql   (Performance & Query Indexes)
--   3. functions.sql (Stored Procedures / Functions / Triggers)
--   4. seed.sql      (Initial Seed / Demo Data)
-- =============================================================


-- =============================================================
-- SECTION 1: SCHEMA (schema.sql)
-- =============================================================

-- ── Users ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100)  NOT NULL,
  email         VARCHAR(255)  NOT NULL UNIQUE,
  password      VARCHAR(255)  NOT NULL,          -- bcrypt hash, never plaintext
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── Categories ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.categories (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER       NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name          VARCHAR(100)  NOT NULL,
  type          VARCHAR(10)   NOT NULL CHECK (type IN ('income', 'expense')),
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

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


-- =============================================================
-- SECTION 2: INDEXES (indexes.sql)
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


-- =============================================================
-- SECTION 3: FUNCTIONS & PROCEDURES (functions.sql)
-- =============================================================

-- Placeholder for future PostgreSQL / Supabase custom stored procedures,
-- triggers, or functions.
--
-- Note: Currently, business logic and aggregations are handled
-- at the application service layer. Custom database functions or
-- triggers can be added here as needed.


-- =============================================================
-- SECTION 4: SEED DATA (seed.sql)
-- =============================================================

-- ── Demo user ────────────────────────────────────────────────
INSERT INTO public.users (name, email, password) VALUES
  ('Demo User', 'demo@example.com',
   '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36PqKe1g0bCDMx3xPMRkqKy')
ON CONFLICT (email) DO NOTHING;

-- Grab the demo user's id and populate records
DO $$
DECLARE
  uid INTEGER;
BEGIN
  SELECT id INTO uid FROM public.users WHERE email = 'demo@example.com';

  -- ── Income categories ──────────────────────────────────────
  INSERT INTO public.categories (user_id, name, type) VALUES
    (uid, 'Salary',      'income'),
    (uid, 'Freelancing',  'income'),
    (uid, 'Business',     'income')
  ON CONFLICT DO NOTHING;

  -- ── Expense categories ─────────────────────────────────────
  INSERT INTO public.categories (user_id, name, type) VALUES
    (uid, 'Food',           'expense'),
    (uid, 'Transport',      'expense'),
    (uid, 'Rent',           'expense'),
    (uid, 'Shopping',       'expense'),
    (uid, 'Education',      'expense'),
    (uid, 'Entertainment',  'expense'),
    (uid, 'Utilities',      'expense'),
    (uid, 'Healthcare',     'expense')
  ON CONFLICT DO NOTHING;

  -- ── Transactions — 6 months of realistic data ──────────────
  -- Jan 2026
  INSERT INTO public.transactions (user_id, category_id, amount, type, note, date) VALUES
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Salary'       LIMIT 1), 40000, 'income',  'January salary',        '2026-01-05'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Freelancing'  LIMIT 1),  5000, 'income',  'Logo design project',   '2026-01-10'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Food'         LIMIT 1),  4500, 'expense', 'Groceries & dining',    '2026-01-08'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Transport'    LIMIT 1),  2000, 'expense', 'Metro & cab',           '2026-01-12'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Rent'         LIMIT 1), 12000, 'expense', 'Monthly rent',          '2026-01-01'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Utilities'    LIMIT 1),  1800, 'expense', 'Electricity & Wi-Fi',   '2026-01-15'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Entertainment' LIMIT 1), 1500, 'expense', 'Movie & Netflix',       '2026-01-20');

  -- Feb 2026
  INSERT INTO public.transactions (user_id, category_id, amount, type, note, date) VALUES
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Salary'       LIMIT 1), 40000, 'income',  'February salary',       '2026-02-05'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Freelancing'  LIMIT 1),  8000, 'income',  'Web app project',       '2026-02-12'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Food'         LIMIT 1),  5200, 'expense', 'Groceries & dining',    '2026-02-07'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Transport'    LIMIT 1),  2500, 'expense', 'Metro & fuel',          '2026-02-10'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Shopping'     LIMIT 1),  6000, 'expense', 'Amazon order',          '2026-02-14'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Healthcare'   LIMIT 1),  3000, 'expense', 'Doctor visit',          '2026-02-18'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Rent'         LIMIT 1), 12000, 'expense', 'Monthly rent',          '2026-02-01');

  -- Mar 2026
  INSERT INTO public.transactions (user_id, category_id, amount, type, note, date) VALUES
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Salary'       LIMIT 1), 42000, 'income',  'March salary',          '2026-03-05'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Business'     LIMIT 1), 10000, 'income',  'Consulting fee',        '2026-03-15'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Food'         LIMIT 1),  4800, 'expense', 'Groceries & dining',    '2026-03-09'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Transport'    LIMIT 1),  3000, 'expense', 'Uber & fuel',           '2026-03-11'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Education'    LIMIT 1),  5000, 'expense', 'Online course',         '2026-03-20'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Rent'         LIMIT 1), 12000, 'expense', 'Monthly rent',          '2026-03-01'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Shopping'     LIMIT 1),  3500, 'expense', 'Clothing',              '2026-03-22');

  -- Apr 2026
  INSERT INTO public.transactions (user_id, category_id, amount, type, note, date) VALUES
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Salary'       LIMIT 1), 42000, 'income',  'April salary',          '2026-04-05'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Freelancing'  LIMIT 1),  6000, 'income',  'UI design gig',         '2026-04-10'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Food'         LIMIT 1),  5500, 'expense', 'Groceries & dining',    '2026-04-08'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Transport'    LIMIT 1),  2200, 'expense', 'Metro',                 '2026-04-12'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Rent'         LIMIT 1), 12000, 'expense', 'Monthly rent',          '2026-04-01'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Entertainment' LIMIT 1), 2000, 'expense', 'Concert tickets',       '2026-04-15'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Utilities'    LIMIT 1),  2100, 'expense', 'Electricity & internet','2026-04-18');

  -- May 2026
  INSERT INTO public.transactions (user_id, category_id, amount, type, note, date) VALUES
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Salary'       LIMIT 1), 45000, 'income',  'May salary',            '2026-05-05'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Food'         LIMIT 1),  6000, 'expense', 'Groceries & eating out','2026-05-07'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Shopping'     LIMIT 1),  8000, 'expense', 'Electronics',           '2026-05-12'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Transport'    LIMIT 1),  2800, 'expense', 'Fuel',                  '2026-05-14'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Healthcare'   LIMIT 1),  1500, 'expense', 'Medicines',             '2026-05-20'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Rent'         LIMIT 1), 12000, 'expense', 'Monthly rent',          '2026-05-01');

  -- Jun 2026
  INSERT INTO public.transactions (user_id, category_id, amount, type, note, date) VALUES
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Salary'       LIMIT 1), 45000, 'income',  'June salary',           '2026-06-05'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Freelancing'  LIMIT 1),  7000, 'income',  'Mobile app project',    '2026-06-10'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Food'         LIMIT 1),  5000, 'expense', 'Groceries & dining',    '2026-06-08'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Transport'    LIMIT 1),  2500, 'expense', 'Cab rides',             '2026-06-11'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Rent'         LIMIT 1), 12000, 'expense', 'Monthly rent',          '2026-06-01'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Education'    LIMIT 1),  4000, 'expense', 'Books & courses',       '2026-06-18'),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Entertainment' LIMIT 1), 1800, 'expense', 'Gaming & movies',       '2026-06-22');

  -- ── Budgets — month 9 (September) 2026 ──────────────────────
  INSERT INTO public.budgets (user_id, category_id, month, year, limit_amount) VALUES
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Food'          LIMIT 1), 9, 2026, 6000),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Transport'     LIMIT 1), 9, 2026, 3000),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Shopping'      LIMIT 1), 9, 2026, 5000),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Entertainment' LIMIT 1), 9, 2026, 2000),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Utilities'     LIMIT 1), 9, 2026, 2500),
    (uid, (SELECT id FROM public.categories WHERE user_id=uid AND name='Education'     LIMIT 1), 9, 2026, 4000)
  ON CONFLICT (user_id, category_id, month, year) DO NOTHING;

  -- ── Financial Goals ────────────────────────────────────────
  INSERT INTO public.goals (user_id, name, target_amount, current_amount, target_date) VALUES
    (uid, 'New Laptop',        60000, 35000, '2026-12-31'),
    (uid, 'Emergency Fund',   200000, 80000, '2027-06-30'),
    (uid, 'Vacation Trip',     50000, 12000, '2026-11-15')
  ON CONFLICT DO NOTHING;

END $$;
