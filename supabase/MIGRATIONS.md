# BudgetTracker Database Schema & Migration Guide

## 1. Canonical Schema Source
The authoritative, canonical schema source for all table structures, constraints, and relationships is:
- **`supabase/schema.sql`**

All new environments and full database initializations must refer to `supabase/schema.sql` as the single source of truth.

`supabase/database_setup.sql` is a consolidated reference script combining schema definitions, performance indexes, and initial seeds.

---

## 2. Migration History & Status

| Migration File | Description | Target Objects | Status on Remote DB |
|---|---|---|---|
| `001_blockchain_records.sql` | Adds blockchain integrity ledger table | `blockchain_records` table, foreign keys, indexes | Applied (Verified table exists) |
| `002_email_verification.sql` | Adds email verification column and token storage | `users.is_email_verified`, `email_verification_tokens` table | Applied (Verified column & table exist) |
| `003_password_reset.sql` | Adds single-use 30-minute password reset token storage with RLS | `password_reset_tokens` table, indexes, RLS, `service_role` grants | Applied (Verified table exists) |
| `004_core_rls_and_integrity.sql` | Enables RLS across all 9 tables, revokes `anon`/`authenticated`, grants `service_role`, adds missing indexes | All 9 `public.*` tables & sequences | **Pending Manual Application** |

---

## 3. How to Apply Pending Migrations Safely

To apply `supabase/migrations/002_email_verification.sql` to your Supabase project:

1. **Back up current database**:
   Before running any migration on a production environment, take a backup via the Supabase Dashboard (`Database` -> `Backups`).

2. **Open the Supabase SQL Editor**:
   Navigate to [https://supabase.com/dashboard](https://supabase.com/dashboard), select your project, and open the **SQL Editor**.

3. **Execute `002_email_verification.sql`**:
   Copy and paste the entire contents of `supabase/migrations/002_email_verification.sql` into a new query tab and click **Run**.

4. **Verify Application**:
   Run the following verification query:
   ```sql
   -- Verify column added
   SELECT column_name, data_type, column_default
   FROM information_schema.columns
   WHERE table_name = 'users' AND column_name = 'is_email_verified';

   -- Verify table created
   SELECT table_name
   FROM information_schema.tables
   WHERE table_name = 'email_verification_tokens';
   ```

5. **Existing Account Policy**:
   Migration 002 includes a safe transition policy: existing accounts that already have transaction, budget, or goal history are marked as `is_email_verified = TRUE` so legitimate existing users are not locked out. Newly registered accounts start as `is_email_verified = FALSE` and require email verification.

---

## 4. Primary Key & Identifier Conventions
- All primary keys for business entities (`users`, `categories`, `transactions`, `budgets`, `goals`, `audit_logs`, `blockchain_records`) use PostgreSQL `SERIAL` integers.
- ID types are strictly preserved as integers across all backend services, validations, and routes.
- `email_verification_tokens` uses a `UUID` primary key (`gen_random_uuid()`) for token entity identification with a `VARCHAR(64)` SHA-256 hash for secure token lookup.
