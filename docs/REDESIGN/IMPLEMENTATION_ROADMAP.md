# Smart Budget Tracker — Redesign & Hardening Implementation Roadmap

**Date:** 2026-12-15  
**Strategy:** Incremental, zero-downtime delivery that preserves existing API contracts, database records, and core user journeys at every stage.

---

## Preservation Guardrails (Enforced Across All Stages)
- Keep existing backend REST endpoints (`/api/auth`, `/api/categories`, `/api/transactions`, `/api/budgets`, `/api/goals`, `/api/reports`, `/api/integrity`, `/api/ai`, `/api/health`).
- Preserve Supabase schema compatibility (`users`, `categories`, `transactions`, `budgets`, `goals`, `blockchain_records`, `audit_logs`, `email_verification_tokens`, `password_reset_tokens`) — zero destructive SQL.
- Preserve existing `npm test` (`55/55`) and `axios.test.js` (`3/3`) regression suites cleanly after every stage.

---

## Stage 0 — Pre-Implementation Gate (Manual Prerequisites)
- **Tasks:**
  1. Execute [supabase/migrations/004_core_rls_and_integrity.sql](file:///d:/smart-budget-tracker/supabase/migrations/004_core_rls_and_integrity.sql) in Supabase Dashboard SQL Editor (`SEC-C1` / `FE-01`).
  2. Run the bundled `pg_tables` and `role_table_grants` verification queries to confirm `rowsecurity = true` and `service_role`-only grants across all `9` tables.
  3. Restart the local Express backend process on port `5000` so recent backend repairs are active.
- **Acceptance Criteria:** `004` applied and verified; `GET /api/health` returns `200 healthy`.

---

## Stage 1 — Design System Foundation & Shell Hardening (Priority: High)
- **Scope:** `BRANDING_GUIDELINES.md` tokens + `FE-02` + `FE-06` + `FE-08` (partial).
- **Tasks:**
  1. Update `frontend/tailwind.config.js` and `frontend/src/index.css` with accessible muted text contrast (`#9494A6`, `#B4B4C0`), focus-visible ring utilities, `tabular-nums`, and `@media print` rules.
  2. Create `frontend/src/components/ui/` primitives (`Modal.jsx`, `ConfirmDialog.jsx`, `FormField.jsx`, `Button.jsx`, `StatusBadge.jsx`, `StatePanel.jsx`, `KpiCard.jsx`, `DataTable.jsx`).
  3. Add `ErrorBoundary.jsx`, route-level `React.lazy` + `Suspense` in `App.jsx`, skip-to-content link in `Layout.jsx`, and clean dead modal/utility code (`Sidebar.jsx:835-902`, unused `utils/currency.js`, `utils/date.js`).
- **Verification Commands:**
  - `Set-Location d:\smart-budget-tracker\frontend; node --test src/api/__tests__/axios.test.js; npm run build`
  - Unit tests for `<Modal>`, `<ConfirmDialog>`, `<ErrorBoundary>`.
- **Acceptance Criteria:** Zero `vite build` errors, reduced initial main JS bundle size, keyboard `Tab`/`Escape` navigation works across shell & modals.

---

## Stage 2 — Public Landing & Authentication Suite Redesign (Priority: High)
- **Scope:** `FE-03` (`LandingPage`, `LoginPage`, `SignupPage`, `VerifyEmailPage`, `ForgotPasswordPage`, `ResetPasswordPage`).
- **Tasks:**
  1. Extract shared `AuthLayout.jsx` using `-transparent.png` brand lockups (`public/images/`).
  2. Refactor `LoginPage`, `SignupPage`, `VerifyEmailPage`, `ForgotPasswordPage`, `ResetPasswordPage` onto `FormField` + `Button` with password visibility toggles and `EMAIL_NOT_VERIFIED` / resend recovery UX.
  3. Refine `LandingPage` mobile drawer, high-contrast typography, and accurate blockchain status messaging.
- **Verification Commands:**
  - `npm run build` (`frontend`), `npm test` (`backend`), plus browser E2E checks across `/`, `/login`, `/signup`, `/forgot-password`, `/reset-password?token=...`, `/verify-email` at `390px`, `768px`, `1440px`.
- **Acceptance Criteria:** Zero console errors, `scrollWidth <= innerWidth` across all viewports, accessible labels & error announcements on all forms.

---

## Stage 3 — Core Ledger, Categories, Budgets & Goals Redesign (Priority: High)
- **Scope:** `FE-02` adoption + `FE-04` (`TransactionsPage`, `CategoriesPage`, `BudgetsPage`, `GoalsPage`, and forms/modals).
- **Tasks:**
  1. Migrate all add/edit/detail/blockchain modals to `<Modal>` (fixing missing `Escape`/backdrop close in `BudgetsPage.jsx:424` and focus trapping).
  2. Replace all native `window.confirm()` calls (`TransactionsPage`, `BudgetsPage`, `GoalsPage`) with `<ConfirmDialog>`.
  3. Implement `< 640px` responsive card view fallback on `TransactionTable`, explicit `From`/`To` filter labels, `tabular-nums` alignment, and optional starter-categories helper on `CategoriesPage` / `OnboardingChecklist`.
- **Verification Commands:**
  - `npm run build` (`frontend`), `npm test` (`backend`), browser CRUD verification with disposable test records.
- **Acceptance Criteria:** Full CRUD, CSV export, `409` duplicate category & confirmed-tx guards, and budget/goal math pass with zero layout overflow.

---

## Stage 4 — Dashboard, Reports, AI Assistant & Settings Redesign (Priority: Medium)
- **Scope:** `FE-05`, `FE-10`, plus `DashboardPage`, `ReportsPage`, `AiAssistantModal`, `SettingsPage`.
- **Tasks:**
  1. Standardize Dashboard KPI cards (`KpiCard`), bound `EmptyState` inside chart containers (`min-h-[288px]` flexible wrappers instead of clipping fixed heights), and add optional timeframe toggle.
  2. Upgrade `ReportsPage` layout clarity (separating cumulative Net Worth from filtered period cash flow visually) and verify `@media print` layout.
  3. Replace raw `**bold**` asterisks in `AiAssistantModal.jsx` with safe JSX rich-text bold rendering + clear-chat control.
  4. Organize `SettingsPage` cleanly into `Profile & Preferences`, `Security`, and `Data & Danger Zone` panels.
- **Verification Commands:**
  - `npm run build` (`frontend`), `npm test` (`backend`), `AiAssistantModal` rich-text XSS safety test, Reports print preview & date-filter E2E checks.
- **Acceptance Criteria:** Currency/date preferences apply consistently everywhere (`0` hardcoded `₹` leaks), AI responses render cleanly without raw markdown or unsafe HTML.

---

## Stage 5 — Backend Hardening, Security Headers & Launch Readiness (Priority: Medium–Low)
- **Scope:** `FE-07`, `FE-08`, `FE-09`, `FE-11`.
- **Tasks:**
  1. Add Express security HTTP headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, CSP) and `CHANGE_PASSWORD` audit logging (`SEC-H2`, `SEC-M4`).
  2. Deprecate/clean legacy SQL scripts (`backend/schema.sql`, `supabase/database_setup.sql`) clearly with migration pointers.
  3. Optional (upon approval): Configure ESLint + React Testing Library (`FE-11`), verify Resend custom sending domain (`FROM_EMAIL`), and set `NODE_ENV=production` + `ALLOWED_ORIGINS` for staging/production deployment.
- **Verification Commands:**
  - `Set-Location d:\smart-budget-tracker\backend; npm test`
  - `Set-Location d:\smart-budget-tracker\frontend; node --test src/api/__tests__/axios.test.js; npm run build`
  - Live Chrome browser E2E suite across desktop (`1440x900`), tablet (`768x1024`), and mobile (`390x844`).
- **Acceptance Criteria:** `0` failing tests, `0` console/page errors, RLS active on live Supabase, custom email domain verified.
