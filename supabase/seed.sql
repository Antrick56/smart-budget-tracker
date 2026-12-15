-- =============================================================
-- Smart Budget Tracker — Seed Data (Supabase / PostgreSQL)
-- =============================================================
-- Run AFTER schema.sql and indexes.sql in Supabase Dashboard -> SQL Editor
--
-- Creates demo user with categories, transactions, budgets,
-- and goals to immediately test charts and reports.
--
-- Demo credentials:
--   email:    demo@example.com
--   password: Demo1234
-- =============================================================

-- ── Demo user ────────────────────────────────────────────────
INSERT INTO public.users (name, email, password, is_email_verified) VALUES
  ('Demo User', 'demo@example.com',
   '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36PqKe1g0bCDMx3xPMRkqKy',
   TRUE)
ON CONFLICT (email) DO NOTHING;

-- Grab the demo user's id and populate records
DO $$
DECLARE
  uid INTEGER;
BEGIN
  SELECT id INTO uid FROM public.users WHERE email = 'demo@example.com';

  -- ── Income categories ──────────────────────────────────────
  INSERT INTO public.categories (user_id, name, type)
  SELECT uid, v.name, v.type
  FROM (VALUES
    ('Salary',      'income'),
    ('Freelancing', 'income'),
    ('Business',    'income')
  ) AS v(name, type)
  WHERE NOT EXISTS (
    SELECT 1 FROM public.categories c
    WHERE c.user_id = uid AND LOWER(c.name) = LOWER(v.name) AND c.type = v.type
  );

  -- ── Expense categories ─────────────────────────────────────
  INSERT INTO public.categories (user_id, name, type)
  SELECT uid, v.name, v.type
  FROM (VALUES
    ('Food',          'expense'),
    ('Transport',     'expense'),
    ('Rent',          'expense'),
    ('Shopping',      'expense'),
    ('Education',     'expense'),
    ('Entertainment', 'expense'),
    ('Utilities',     'expense'),
    ('Healthcare',    'expense')
  ) AS v(name, type)
  WHERE NOT EXISTS (
    SELECT 1 FROM public.categories c
    WHERE c.user_id = uid AND LOWER(c.name) = LOWER(v.name) AND c.type = v.type
  );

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
  INSERT INTO public.goals (user_id, name, target_amount, current_amount, target_date)
  SELECT uid, v.name, v.target_amount, v.current_amount, v.target_date::DATE
  FROM (VALUES
    ('New Laptop',      60000,  35000, '2026-12-31'),
    ('Emergency Fund', 200000,  80000, '2027-06-30'),
    ('Vacation Trip',   50000,  12000, '2026-11-15')
  ) AS v(name, target_amount, current_amount, target_date)
  WHERE NOT EXISTS (
    SELECT 1 FROM public.goals g
    WHERE g.user_id = uid AND LOWER(g.name) = LOWER(v.name)
  );

END $$;
