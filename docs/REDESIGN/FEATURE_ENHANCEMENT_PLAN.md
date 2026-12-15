# Smart Budget Tracker — Feature & Redesign Enhancement Plan

**Date:** 2026-12-15  
**Scope:** Prioritized improvements across database security, UI architecture, accessibility, user onboarding, and production readiness. All existing features and user financial data remain intact.

---

### Priority: CRITICAL

#### FE-01: Execute Core Database RLS Migration (`004_core_rls_and_integrity.sql`)
- **Purpose:** Lock down direct PostgREST access across all `9` tables (`users`, `categories`, `transactions`, `budgets`, `goals`, `blockchain_records`, `audit_logs`, `email_verification_tokens`, `password_reset_tokens`) while preserving `service_role` backend access.
- **Affected Files:** `supabase/migrations/004_core_rls_and_integrity.sql` (manual run in Supabase SQL Editor).
- **Dependencies:** Supabase Dashboard SQL Editor access.
- **Testing Requirements:** Run the two SQL verification queries inside `004_core_rls_and_integrity.sql` (`pg_tables` `rowsecurity = true` on all `9` tables; `role_table_grants` showing zero `anon`/`authenticated` grants and full CRUD for `service_role`), plus `backend/npm test` and live `GET /api/health`.

---

### Priority: HIGH

#### FE-02: Shared Accessible Component Primitives (`Modal`, `ConfirmDialog`, `FormField`, `Button`, `StatePanel`)
- **Purpose:** Eliminate duplicated inline modal backdrops, replace native `window.confirm()`, fix missing `BudgetsPage` `Escape`/backdrop close, add WCAG 2.1 AA focus trapping, `htmlFor` labels, `aria-label`s, and consistent `>= 4.5:1` contrast tokens.
- **Affected Files:**
  - `frontend/tailwind.config.js`, `frontend/src/index.css`
  - New `frontend/src/components/ui/` (`Modal.jsx`, `ConfirmDialog.jsx`, `FormField.jsx`, `Button.jsx`, `StatusBadge.jsx`, `StatePanel.jsx`)
  - Refactored `DashboardPage.jsx`, `TransactionsPage.jsx`, `CategoriesPage.jsx`, `BudgetsPage.jsx`, `GoalsPage.jsx`, `TransactionForm.jsx`, `BudgetForm.jsx`, `CategoryForm.jsx`, `GoalForm.jsx`, `TransactionDetailModal.jsx`, `BlockchainIntegrityModal.jsx`, `AiAssistantModal.jsx`, `SettingsPage.jsx`.
- **Dependencies:** None (pure React + Tailwind).
- **Testing Requirements:** Frontend unit tests for `Modal` (`Escape`, backdrop click, `role="dialog"`), `ConfirmDialog`, `FormField` (`aria-invalid` + label linkage); full responsive browser verification at `390px`, `768px`, and `1440px`; `vite build` exit code `0`.

#### FE-03: Auth Shell Unification & Password / Input Ergonomics
- **Purpose:** Extract a shared `AuthLayout` for `LoginPage`, `SignupPage`, `ForgotPasswordPage`, `ResetPasswordPage`, and `VerifyEmailPage`; add password visibility toggles, client/backend `72`-byte bcrypt cap alignment, and smooth resend verification feedback.
- **Affected Files:** New `frontend/src/components/AuthLayout.jsx`; `LoginPage.jsx`, `SignupPage.jsx`, `ForgotPasswordPage.jsx`, `ResetPasswordPage.jsx`, `VerifyEmailPage.jsx`; `backend/src/routes/authRoutes.js` (`max: 72` alignment optional).
- **Dependencies:** FE-02 (`FormField`, `Button`).
- **Testing Requirements:** Auth backend tests (`npm test`), browser E2E checks for signup validation, login error & `EMAIL_NOT_VERIFIED` resend, forgot/reset password forms.

#### FE-04: First-Run Default Starter Categories Provisioning (Optional Helper)
- **Purpose:** Prevent empty-category friction when new users open `TransactionsPage` or `DashboardPage` (`0` categories) by offering an optional "Add Starter Categories" action on `CategoriesPage` / `OnboardingChecklist` (preserving zero unexpected DB writes during signup).
- **Affected Files:** `frontend/src/pages/CategoriesPage.jsx`, `frontend/src/components/OnboardingChecklist.jsx` (or optional backend `POST /api/categories/starter`).
- **Dependencies:** Existing `POST /api/categories`.
- **Testing Requirements:** Backend unit test verifying idempotent duplicate skipping (`409` safe skip) + frontend test confirming starter pack populates Income/Expense categories cleanly.

---

### Priority: MEDIUM

#### FE-05: Safe Rich-Text Formatter in `AiAssistantModal.jsx` + Chat History Reset Control
- **Purpose:** Render `**bold**` markers from `aiService.js` cleanly as styled `<strong>` elements in JSX (no `dangerouslySetInnerHTML`) and add a "Clear conversation" button.
- **Affected Files:** `frontend/src/components/AiAssistantModal.jsx`.
- **Dependencies:** FE-02 (`Modal`).
- **Testing Requirements:** Unit test verifying `**text**` renders `<strong>` safely and raw HTML tags (`<script>`) remain escaped as plain text; `vite build` pass.

#### FE-06: React `ErrorBoundary`, Lazy Route Loading & Print Stylesheet
- **Purpose:** Prevent white-screen crashes on unexpected render errors, shrink initial JS chunk size (`317 kB` -> split route chunks via `React.lazy` + `Suspense`), and support clean printed reports (`window.print()`).
- **Affected Files:** `frontend/src/App.jsx`, new `frontend/src/components/ErrorBoundary.jsx`, `frontend/src/index.css`.
- **Dependencies:** React `18.3.1` `lazy`/`Suspense`.
- **Testing Requirements:** Unit test for `ErrorBoundary` fallback + recovery; `vite build` verifying chunk split; print preview media query verification.

#### FE-07: Express Security Headers (`helmet`) & Audit Trail Completeness
- **Purpose:** Add HTTP security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Frame-Options` / CSP) and log `CHANGE_PASSWORD` events to `audit_logs` cleanly (without logging secrets).
- **Affected Files:** `backend/package.json` (`helmet` if approved), `backend/src/server.js`, `backend/src/controllers/authController.js`.
- **Dependencies:** User approval to install `helmet` (or lightweight zero-dependency custom security-headers middleware).
- **Testing Requirements:** Express HTTP integration test verifying `X-Content-Type-Options: nosniff` and `X-Frame-Options` headers on `/api/health`; full `npm test`.

#### FE-08: Dead Code Removal & Schema Cleanup
- **Purpose:** Remove unreachable `settingsModalOpen` modal (`Sidebar.jsx:835-902`), unused duplicate helpers (`frontend/src/utils/currency.js`, `date.js`), unused imports, and clearly mark legacy SQL files (`backend/schema.sql`, `supabase/database_setup.sql`) as deprecated in favor of `supabase/schema.sql` + `migrations/`.
- **Affected Files:** `Sidebar.jsx`, `DashboardPage.jsx`, `Navbar.jsx`, `ReportsPage.jsx`, `SettingsPage.jsx`, `CommandCenter.jsx`, `OnboardingChecklist.jsx`, `frontend/src/utils/`, `backend/schema.sql`, `supabase/database_setup.sql`.
- **Dependencies:** Verification that no component imports `utils/currency.js` or `utils/date.js`.
- **Testing Requirements:** `vite build` + regression tests confirming zero missing imports.

#### FE-09: Production Environment & Custom Email Domain Setup
- **Purpose:** Enable real external verification & password-reset emails and strict production CORS/JWT/blockchain guards.
- **Affected Files:** Hosting environment variables (`NODE_ENV=production`, `ALLOWED_ORIGINS`), Resend verified domain (`FROM_EMAIL`).
- **Dependencies:** External Resend DNS domain verification (SPF/DKIM).
- **Testing Requirements:** Live health check, blocked-origin `403` check, real verification/reset email delivery test to a non-owner inbox.

---

### Priority: LOW

#### FE-10: Dashboard Timeframe Switcher & Charts EmptyState Refinement
- **Purpose:** Allow toggling Dashboard overview between "All Time", "This Month", and "Last 3 Months" (reusing `/api/reports/advanced`) and fix fixed `h-72` chart container clipping on small `EmptyState` views.
- **Affected Files:** `frontend/src/pages/DashboardPage.jsx`, `frontend/src/components/EmptyState.jsx`.
- **Dependencies:** Existing `GET /api/reports/advanced`.
- **Testing Requirements:** `vite build` + interactive desktop/mobile browser test.

#### FE-11: ESLint + Frontend Component Test Runner Setup
- **Purpose:** Add automated static linting (`eslint`) and component tests (`@testing-library/react` or Node test harness) to catch regressions early.
- **Affected Files:** `backend/package.json`, `frontend/package.json`, `.eslintrc.*`.
- **Dependencies:** Approval to install devDependencies.
- **Testing Requirements:** `npm run lint` and component test scripts passing with 0 errors.
