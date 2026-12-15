# Phase 1 Report — Database Security & Integrity

**Date:** 2026-12-14  
**Scope:** Canonical schema alignment, Supabase RLS & least-privilege migration, seed idempotency, and category referential integrity.

---

## 1. Findings Verified

1. **Missing RLS & Grants on Core Schema (`supabase/schema.sql`, `001_blockchain_records.sql`):**
   - Verified only `email_verification_tokens` (`002`) and `password_reset_tokens` (`003`) enabled Row-Level Security (`ENABLE ROW LEVEL SECURITY`). Core tables (`users`, `categories`, `transactions`, `budgets`, `goals`, `blockchain_records`, `audit_logs`) lacked RLS and `REVOKE ALL ... FROM PUBLIC, anon, authenticated` guards.
2. **Category Deletion Referential & Cascade Gap (`backend/src/controllers/categoryController.js:154-198`):**
   - Verified `remove()` checked only `transactions` before `DELETE`, allowing PostgreSQL `ON DELETE CASCADE` on `budgets.category_id` to silently wipe existing category budgets, and did not map concurrent FK `23503` errors to HTTP `400`.
   - Verified `create()` and `update()` lacked duplicate-name conflict protection per `(user_id, type)` and trimming.
3. **Schema / Index / Seed Inconsistencies (`supabase/indexes.sql`, `supabase/seed.sql`, `supabase/MIGRATIONS.md`):**
   - Verified `supabase/indexes.sql` omitted composite `(user_id, date)` / `(user_id, year, month)` indexes and token/blockchain table indexes.
   - Verified `supabase/seed.sql` omitted `is_email_verified = TRUE` for `demo@example.com` and used ineffective `ON CONFLICT DO NOTHING` on `categories` and `goals` despite lacking unique constraints on `(user_id, name)`.
   - Verified `supabase/MIGRATIONS.md` marked `002` and `003` as pending even though live DB checks confirmed both tables already exist.

---

## 2. Bugs Fixed & Migrations Created

- Created **[supabase/migrations/004_core_rls_and_integrity.sql](file:///d:/smart-budget-tracker/supabase/migrations/004_core_rls_and_integrity.sql)**:
  - Enables RLS (`ENABLE ROW LEVEL SECURITY`) on all `9` tables (`users`, `email_verification_tokens`, `password_reset_tokens`, `categories`, `transactions`, `budgets`, `goals`, `blockchain_records`, `audit_logs`).
  - Revokes table and sequence access from `PUBLIC, anon, authenticated`.
  - Grants `SELECT, INSERT, UPDATE, DELETE` and sequence `USAGE, SELECT` exclusively to `service_role`.
  - Adds missing single-column and composite indexes (`IF NOT EXISTS`) without destructive changes.
- Updated **[supabase/schema.sql](file:///d:/smart-budget-tracker/supabase/schema.sql)** and **[supabase/indexes.sql](file:///d:/smart-budget-tracker/supabase/indexes.sql)** to match migration `004`.
- Updated **[supabase/seed.sql](file:///d:/smart-budget-tracker/supabase/seed.sql)** (`is_email_verified = TRUE` and idempotent `WHERE NOT EXISTS` inserts) and **[supabase/MIGRATIONS.md](file:///d:/smart-budget-tracker/supabase/MIGRATIONS.md)**.
- Updated **[backend/src/controllers/categoryController.js](file:///d:/smart-budget-tracker/backend/src/controllers/categoryController.js)**:
  - Added name trimming + empty check, case-insensitive `(user_id, type, name)` duplicate checks (`HTTP 409`), `budgets` reference protection in `remove()` (preventing cascade deletion), and `23503` FK error handling (`HTTP 400`).
- Created **[backend/src/__tests__/phase1_db_and_category_integrity.test.js](file:///d:/smart-budget-tracker/backend/src/__tests__/phase1_db_and_category_integrity.test.js)** (`4` regression tests).

---

## 3. Verification Results

- **Live Supabase Read-Only Check (`dtdwcdpcgblqigpuhwje.supabase.co` via `service_role`):**
  - **PASS** — All `9` tables accessible (`users=6`, `email_verification_tokens=5`, `password_reset_tokens=1`, `audit_logs=1`, `categories=0`, `transactions=0`, `budgets=0`, `goals=0`, `blockchain_records=0`).
- **Backend Test Suite (`npm test`, `BypassSandbox: true`):**
  - **PASS** — **`41` passed, `0` failed, `0` skipped** across **`9` suites** (`1449.89ms`), including `4/4` in `Phase 1 — Database Security SQL & Category Referential Integrity Tests`.

---

## 4. Remaining Blockers

- **Manual SQL Execution Required in Supabase Dashboard:** Only `SUPABASE_SERVICE_ROLE_KEY` (PostgREST REST) is configured in `backend/.env` with no direct Postgres DDL connection string or database password available. Therefore, **[supabase/migrations/004_core_rls_and_integrity.sql](file:///d:/smart-budget-tracker/supabase/migrations/004_core_rls_and_integrity.sql)** is **created and verified statically, NOT yet executed live** against Supabase (`dtdwcdpcgblqigpuhwje`). After running it in Supabase SQL Editor, execute the two verification queries inside that migration file to confirm `rowsecurity = true` and `service_role`-only grants across all `9` tables.
