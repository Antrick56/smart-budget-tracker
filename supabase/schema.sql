CREATE TABLE IF NOT EXISTS public.users (
  id                 SERIAL PRIMARY KEY,
  name               VARCHAR(100)  NOT NULL,
  email              VARCHAR(255)  NOT NULL UNIQUE,
  password           VARCHAR(255)  NOT NULL,          -- bcrypt hash, never plaintext
  is_email_verified  BOOLEAN       NOT NULL DEFAULT FALSE,
  created_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── Email Verification Tokens ────────────────────────────────
CREATE TABLE IF NOT EXISTS public.email_verification_tokens (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            INTEGER       NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  token_hash         VARCHAR(64)   NOT NULL UNIQUE,
  expires_at         TIMESTAMPTZ   NOT NULL,
  used_at            TIMESTAMPTZ,
  created_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── Password Reset Tokens ────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.password_reset_tokens (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            INTEGER       NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  token_hash         VARCHAR(64)   NOT NULL UNIQUE,
  expires_at         TIMESTAMPTZ   NOT NULL,
  used_at            TIMESTAMPTZ,
  created_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW()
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

-- ── Blockchain Integrity Records ─────────────────────────────
CREATE TABLE IF NOT EXISTS public.blockchain_records (
  id                  SERIAL PRIMARY KEY,
  transaction_id      INTEGER NOT NULL UNIQUE
                        REFERENCES public.transactions(id) ON DELETE CASCADE,
  record_hash         VARCHAR(64) NOT NULL,
  blockchain_tx_hash  VARCHAR(66),
  block_number        BIGINT,
  status              VARCHAR(20) NOT NULL DEFAULT 'PENDING'
                        CHECK (status IN ('PENDING', 'CONFIRMED', 'FAILED')),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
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

-- ── Row-Level Security & Least-Privilege Grants ─────────────
ALTER TABLE public.users                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_verification_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.password_reset_tokens     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blockchain_records        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs                ENABLE ROW LEVEL SECURITY;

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
