# Contributing to Smart Budget Tracker

Thank you for helping improve **BudgetTracker — Fintech Suite**. Please follow these engineering, security, and verification guidelines when submitting changes.

---

## Development Workflow

1. **Fork & Branch**: Create a focused feature or fix branch off the main development branch:
   ```bash
   git checkout -b fix/short-descriptive-name
   ```
2. **Keep Changes Scoped**: Reuse existing shared UI primitives under `frontend/src/components/ui/` (`Modal`, `ConfirmDialog`, `Button`, `FormField`, `Input`, `Select`, `KpiCard`, `StatusBadge`, `StatePanel`, `AuthLayout`) and backend utilities (`validationMiddleware`, `queryHelpers`, `withDbRetry`).
3. **Preserve Existing Data & Contracts**:
   - Never alter existing database schemas without adding an incremental SQL migration under `supabase/migrations/` and updating `supabase/schema.sql` + `supabase/MIGRATIONS.md`.
   - Maintain per-user `user_id` scoping and `service_role`-only RLS access on all database operations.

---

## Security & Privacy Rules

- **Zero Secrets in Git**: Never commit `.env`, API keys, JWT secrets, database connection strings, `.dump` backups, or real user records.
- **No PII in Docs or Tests**: Use synthetic placeholder identities (`user@example.com`) in unit tests, fixtures, and documentation.
- **Password & Crypto Standards**: Passwords use `bcrypt` with a 72-character maximum bound enforced at both frontend UI and backend route validation.
- **Safe Rendering & Exports**: Never use `dangerouslySetInnerHTML`. Ensure CSV exports sanitize formula-injection characters (`=`, `+`, `-`, `@`, `\t`, `\r`) via `backend/src/utils/csv.js`.

---

## Mandatory Checks Before Opening a Pull Request

Run all automated checks locally and confirm zero failures:

```bash
# Backend tests (requires network access for DNS/resilience coverage or local mock checks)
cd backend && npm test

# Frontend tests
cd frontend && npm test

# Frontend production build
cd frontend && npm run build
```

Also inspect `git status` and `git diff` to confirm no build artifacts, logs, `.env` files, or unintended modifications are staged.
