# Smart Budget Tracker — Controlled Fix Log

**Date:** 2026-12-13

Only safe, minimal, non-destructive code fixes were applied. No database schema, RLS, or privilege SQL was executed without explicit user approval.

---

## Changes Applied

### 1. [backend/src/routes/healthRoutes.js](file:///d:/smart-budget-tracker/backend/src/routes/healthRoutes.js)
- **Change:** Raised database ping timeout from `3000ms` to `7000ms` (accommodating observed `3383ms–3552ms` cold PostgREST responses), cleared `timeoutId` in `finally` to prevent timer leaks, and added `console.warn` logging of `err.code || err.message` when health check fails.
- **Verification:** Ephemeral Express probe returned `HTTP 200` (`status: "healthy"`).

### 2. [backend/src/services/reportService.js](file:///d:/smart-budget-tracker/backend/src/services/reportService.js)
- **Change:** Removed accidental stray `33` expression statement on line 96 inside `getMonthlyTrend`. Updated `getByCategory` to query both `income` and `expense` categories/transactions and include `type` in returned objects (fixing `ReportsPage` Income by Category while preserving `DashboardPage` filtering).
- **Verification:** Regression unit test passes; requires DB `42501` fix for live query test.

### 3. [backend/src/services/authService.js](file:///d:/smart-budget-tracker/backend/src/services/authService.js) & [backend/src/controllers/authController.js](file:///d:/smart-budget-tracker/backend/src/controllers/authController.js)
- **Change:** Checked Supabase `.update()` error on `email_verification_tokens` inside `_issueAndSendToken` instead of ignoring it; distinguished DB permission/schema errors (`42501`, `PGRST205`, `isTokenStorageError`) from email provider delivery errors during `signup`; preserved `err.statusCode || 409` in `authController.signup` instead of overwriting `503` with `409`.
- **Verification:** `npm test` (`auth_and_email.test.js`) passes `5/5`.

### 4. [backend/src/services/transactionService.js](file:///d:/smart-budget-tracker/backend/src/services/transactionService.js)
- **Change:** Selected `category_id` alongside `id, type` in `update()`, enforced category ownership + type match even when only `type` is changed without `category_id`, and rejected empty `updates` payloads with HTTP `400`.
- **Verification:** `npm test` passes.

### 5. [backend/src/services/budgetService.js](file:///d:/smart-budget-tracker/backend/src/services/budgetService.js)
- **Change:** Extracted shared `_assertExpenseCategory()` helper and enforced it on `budgetService.update` when `category_id` changes, and rejected empty `updates` payloads with HTTP `400`.
- **Verification:** `npm test` passes.

### 6. [backend/src/controllers/categoryController.js](file:///d:/smart-budget-tracker/backend/src/controllers/categoryController.js)
- **Change:** Rejected empty `updates` payloads with HTTP `400` and blocked changing category `type` (`income` <-> `expense`) while referenced by existing `transactions` or `budgets`.
- **Verification:** Ephemeral `PUT /api/categories/1 {}` returned `HTTP 400`.

### 7. [backend/src/services/integrityService.js](file:///d:/smart-budget-tracker/backend/src/services/integrityService.js)
- **Change:** Wrapped `markFailed()` Supabase `.update()` in `try/catch` to eliminate unhandled promise rejections during background transaction anchoring.
- **Verification:** `npm test` (`blockchain_and_cors.test.js`) passes.

### 8. [backend/src/middleware/validationMiddleware.js](file:///d:/smart-budget-tracker/backend/src/middleware/validationMiddleware.js)
- **Change:** Replaced loose date regex + rollover `new Date()` with strict `YYYY-MM-DD` UTC calendar round-trip validation.
- **Verification:** Verified `2026-02-31`, `2026-04-31`, `2026-01-01abc` return HTTP `400` in unit tests and ephemeral `PUT /api/transactions/1`.

### 9. [backend/src/utils/csv.js](file:///d:/smart-budget-tracker/backend/src/utils/csv.js)
- **Change:** Prefixed leading `=`, `+`, `-`, `@`, `\t`, `\r` characters with `'` to neutralize CSV formula injection.
- **Verification:** Verified in `audit_fixes_regression.test.js`.

### 10. [frontend/src/components/BudgetForm.jsx](file:///d:/smart-budget-tracker/frontend/src/components/BudgetForm.jsx)
- **Change:** Updated `limit_amount` client validation (`<= 0`) and input `min="0.01"` to match backend `budgetService.js`.
- **Verification:** `npx vite build` succeeded (`5.99s`).

### 11. [backend/src/__tests__/audit_fixes_regression.test.js](file:///d:/smart-budget-tracker/backend/src/__tests__/audit_fixes_regression.test.js)
- **Change:** Added regression unit tests covering CSV formula injection, calendar date validation, and service exports.
- **Verification:** All `30/30` backend unit tests pass.

---

## Remaining Actions Requiring User Approval / External Setup

1. **Apply Supabase `service_role` Grants + RLS SQL** (see `docs/diagnostics/PROJECT_AUDIT.md` Section 3) to eliminate all `SQLSTATE 42501` errors across the 7 restricted tables and sequences.
2. **Restart Backend Process on Port `5000`** so the edits above take effect on the live dev server.
3. **Configure Verified Custom Domain in Resend (`FROM_EMAIL`)** to allow verification email delivery to non-owner email addresses.
4. **Enable Chrome Remote Debugging** (`chrome://inspect/#remote-debugging`) if you want automated browser E2E testing re-run after DB permissions are granted.
