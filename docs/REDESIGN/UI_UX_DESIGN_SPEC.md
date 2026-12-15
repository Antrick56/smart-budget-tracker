# Smart Budget Tracker — UI/UX Redesign Specification

**Date:** 2026-12-15  
**Scope:** Complete design specification preserving all existing routes, endpoints, and user financial workflows while unifying layout, accessibility, responsiveness, and visual clarity.

---

## 1. Navigation System & App Shell (`Layout`, `Sidebar`, `Navbar`, `CommandCenter`, `Breadcrumbs`)

- **Desktop Expanded Sidebar (`260px`) / Collapsed (`72px`):**
  - Clean single-tier navigation groups: **Overview** (`/dashboard`), **Ledger** (`/transactions`), **Planning** (`/budgets`, `/goals`, `/categories`), **Analytics** (`/reports`), **Account** (`/settings`).
  - Remove dead `settingsModalOpen` JSX from `Sidebar.jsx`; unify hover/active tokens without conflicting `text-[#...]` overrides.
- **Mobile Navigation (`< 768px`):**
  - Slide-over drawer with focus trap, backdrop dismiss, `Escape` close, and `aria-expanded` toggle on hamburger button.
- **Top Navbar (`64px` fixed-height sticky header):**
  - Left: Mobile menu button + `Breadcrumbs` (every page title + crumb synced).
  - Center/Right: `Ctrl+K` Command Center trigger pill, Notification bell (live `/ai/insights` + real `/integrity/status` only when `status === 'online'`), Profile dropdown (`Settings`, `Sign out`).
- **Command Center (`Ctrl+K`):**
  - Keyboard arrow navigation + Enter selection, refreshing transactions/categories on open, direct `/settings` shortcut, and `{ openAddModal: true }` deep-link to `/transactions`.

---

## 2. Reusable Component Design System (`frontend/src/components/ui/`)

Replace duplicated inline modal/input/button markup with 8 standardized primitives:

1. **`<Modal>`:** Unified accessible dialog (`role="dialog"`, `aria-modal="true"`, `aria-labelledby`, focus trap, focus return on close, `Escape` handler, backdrop click dismissal, consistent `#08060D/80` + `backdrop-blur-md` + `animate-modal` styling).
2. **`<ConfirmDialog>`:** Styled replacement for native `window.confirm()` on transaction/budget/goal/category deletion, showing affected item details and loading state.
3. **`<Button>`:** Variants `primary` (gradient CTA), `secondary` (`#1B1429` bordered), `ghost`, `danger` (`#FB7185` outline/fill); guaranteed `>= 40px` touch target (`min-h-[40px]`) and visible `focus-visible:ring-2 focus-visible:ring-[#8B5CF6]`.
4. **`<FormField>`:** Connects `<label htmlFor={id}>` explicitly to `<input>`/`<select>`, renders inline error text (`aria-invalid`, `aria-describedby`), and supports currency prefix (`currencySymbol` from `PreferencesContext`).
5. **`<KpiCard>`:** Standardized metric card (`tabular-nums`, semantic icon badge, delta/record subtitle, skeleton state).
6. **`<StatusBadge>`:** Unified semantic pill (`INCOME`, `EXPENSE`, `HEALTHY`, `MODERATE`, `WARNING`, `CRITICAL`, `EXCEEDED`, `VERIFIED`, `TAMPERED`, `PENDING`, `FAILED`, `ERROR`, `NOT_ANCHORED`).
7. **`<StatePanel>`:** Consistent `loading` (skeleton matching target geometry), `empty` (bounded height inside charts so no overflow occurs), and `error` (retry action button + clear message) states.
8. **`<DataTable>`:** Sticky header, horizontal scroll wrapper on small screens, optional card-list transformation on `< 640px` viewports.

---

## 3. Page-by-Page Redesign Specifications

### A. Authentication Pages (`LandingPage`, `LoginPage`, `SignupPage`, `VerifyEmailPage`, `ForgotPasswordPage`, `ResetPasswordPage`)
- **Split-Screen Auth Shell (`AuthLayout`):** Extract shared split-panel hero + obsidian glass card used across `LoginPage`, `SignupPage`, `ForgotPasswordPage`, `ResetPasswordPage`, and `VerifyEmailPage` (`<= 440px` form container, `max-w-md`).
- **LoginPage:** Clear email/password `htmlFor` labels, password show/hide toggle (`aria-label`), inline `Forgot password?` link, and inline **Resend Verification Email** card on `403 EMAIL_NOT_VERIFIED`.
- **SignupPage:** Inline password strength hint (`>= 6` chars, max `72` bytes), verification-sent confirmation screen with direct **Resend** button.
- **VerifyEmailPage / ForgotPasswordPage / ResetPasswordPage:** Consistent 4-state card (`loading`, `success`, `expired/invalid` with inline resend/retry, and `ResetPasswordPage` missing-token recovery link to `/forgot-password`).
- **LandingPage:** High-contrast hero CTA (`Get Started`, `Sign In`), clean feature grid honoring real system capabilities (clarifying local Hardhat blockchain layer as optional cryptographic integrity), smooth mobile hamburger drawer.

### B. Dashboard (`/dashboard`)
- **Top Row:** Greeting + quick timeframe context + **Record Transaction** primary CTA.
- **KPI Grid (`4` columns desktop -> `2` tablet -> `1` mobile):** Total Income (`incomeCount` subtitle), Total Expenses (`expenseCount` subtitle), Net Cash Flow (`Surplus`/`Deficit`), Savings Rate (`%`), all `tabular-nums`.
- **Analytics Row (`12`-col grid):** Left `8` cols: Income vs Expense Monthly Trend BarChart; Right `4` cols: Financial Health Score radial gauge + 4 weighted sub-scores (`Savings`, `Budgeting`, `Expenses`, `Goals`).
- **Action & Breakdown Row:** Left `6` cols: Expense Donut Chart + Category Legend (with bounded `<EmptyState>`); Right `6` cols: Active Budget Watchlist + Top Savings Goals + Onboarding Checklist (for accounts with `0` records).
- **Bottom Row:** Recent 5 Transactions quick-audit table with direct link to `/transactions`, plus Quick Add `<Modal>`.

### C. Transactions (`/transactions`)
- **Header:** Total record badge + **Export CSV** (passes active filters) + **Record Transaction** button.
- **Filter Toolbar:** Debounced search input (`aria-label`), Type select, Category select, `From` / `To` date inputs with explicit labels, and **Clear Filters** chip when active.
- **Table / Mobile Cards:** Desktop table with sortable date/amount columns (`tabular-nums`), explicit Blockchain Integrity badge (`Verified`, `Tampered`, `Pending`, `Failed`, `Check Failed`, `Not Anchored` — clickable to open `BlockchainIntegrityModal`), and row actions (`View`, `Edit`, `Delete` via `<ConfirmDialog>`). On `< 640px`, render compact stacked cards to prevent horizontal crowding.
- **Modals:** Shared `<Modal>` for `TransactionForm` (using React Router `<Link to="/categories">`), `TransactionDetailModal` (with danger/success badge colors and copyable hash), and `BlockchainIntegrityModal` (using `usePreferences().formatCurrency`).

### D. Categories (`/categories`)
- **Header & Summary Tabs:** `All`, `Income`, `Expense` tabs with live counts + **New Category** CTA (plus optional one-click **"Seed Starter Categories"** helper for empty new accounts).
- **Category Grid:** Cards clearly badged as `Income` (`#34D399`) or `Expense` (`#FB7185`), showing usage guard notice if linked to transactions or budgets, with accessible `Edit` & `Delete` `<ConfirmDialog>` buttons.

### E. Budgets (`/budgets`)
- **Header & Period Switcher:** Accessible Month + Year dropdowns + **Set Category Budget** CTA.
- **Monthly Rollup Banner + Alert Strip:** Total Budgeted, Total Spent, Overall Utilization bar, and warning/overspent alert chips (`>= 75%` and `> 100%`).
- **Budget Cards (`3`-col -> `2`-col -> `1`-col):** 5-tier semantic progress bar (`Healthy`, `Moderate`, `Warning`, `Critical`, `Exceeded`), exact `Used`, `Limit`, and `Remaining` (`tabular-nums`), `Edit`/`Delete` buttons (`<ConfirmDialog>`), and shared `<Modal>` with `Escape` & backdrop close.

### F. Goals (`/goals`)
- **Header & Totals Bar:** Total Saved across goals, Total Target, Active vs Completed count, **Create Goal** CTA.
- **Goal Cards:** Goal title + pacing pill (`Completed`, `On track`, `Needs attention`, `Deadline Passed` — computed in local end-of-day, suppressing empty `target_date`), animated progress bar, 4 milestone checkpoints (`25%`, `50%`, `75%`, `100%`), **Add Funds** button (quick deposit modal respecting `usePreferences().currencySymbol`), `Edit`, and `Delete` (`<ConfirmDialog>`).

### G. Reports (`/reports`)
- **Top Controls:** Date Range filter (`Start Date`, `End Date` with `startDate <= endDate` check), Apply/Clear, **Export Filtered CSV**, and **Print Report** (`@media print` hides shell chrome).
- **Net Worth Card:** Explicitly displays `Cumulative Cash Surplus` (all-time `summary.balance`) + `Goal Reserves` separately from period KPI cards (`Income`, `Expense`, `Net Savings`, `Savings Rate`).
- **Visualizations:** Bar/Line Monthly Trend chart synced with active date filter + side-by-side Expense & Income Category Breakdown bars/tables + Recurring Transactions & Savings Recommendations panels.

### H. AI Financial Assistant (`AiAssistantModal`)
- **Slide-Over / Modal Panel:** Accessible `<Modal>` with `Escape` close, clean formatted rich-text renderer (replacing raw `**bold**` asterisks with styled `<strong>` spans safely in React JSX — zero `dangerouslySetInnerHTML`), suggestion chips, navigation action buttons, and explicit `CREATE_BUDGET` confirmation preview card.

### I. Profile & Settings (`/settings`)
- **3-Tab / Section Layout (`Profile & Preferences`, `Security`, `Data & Danger Zone`):**
  - Account identity card with verification status (`Verified Account` or live **Resend Verification** action button).
  - User-scoped Currency (`8` supported currencies) and Date Format (`4` formats) selectors with live preview.
  - Change Password form (`6–72` chars, visibility toggles, strength feedback).
  - Full JSON Account Backup (`Blob` download) + guarded Danger Zone (`Clear All Transactions` requiring typed confirmation).

---

## 4. Responsive Breakpoints & Print Rules

| Breakpoint | Width | Layout Rules |
|---|---|---|
| **Mobile (`base`)** | `320px–639px` (`390px` target) | Collapsed top header + slide-over sidebar drawer, 1-column KPI/card grids, stacked transaction cards or `overflow-x-auto` table wrapper, `16px` horizontal page padding, minimum `40x40px` touch targets, `scrollWidth <= innerWidth` guaranteed. |
| **Tablet (`md`)** | `768px–1023px` (`768px` target) | `72px` collapsed icon sidebar + flyouts, 2-column KPI & budget/goal grids, 2-column filter bar. |
| **Desktop (`lg` / `xl`)** | `1024px–1440px+` (`1440px` target) | Persistent `260px` sidebar (collapsible), `max-w-7xl` content container, 4-column KPI strip, 12-col asymmetric chart grids, full `DataTable`. |
| **Print (`@media print`)** | — | Hide `Sidebar`, `Navbar`, floating AI button, and action buttons; light-ink-friendly print margins on `#reports` analytics. |

---

## 5. Accessibility (WCAG 2.1 AA) Checklist
1. Skip-to-main-content link (`<a href="#main-content" class="sr-only focus:not-sr-only">`).
2. `htmlFor` + unique `id` on every `<input>` and `<select>`.
3. `aria-label` on every icon-only button (`Edit`, `Delete`, `Close`, `Menu`, `Notifications`).
4. Focus-visible ring (`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]`) on all interactive controls.
5. Modal focus trap + return focus to opener + `role="dialog"` + `aria-modal="true"`.
6. Minimum `4.5:1` text contrast (`#9494A6` muted text floor) and `3:1` UI/chart border contrast; never convey state by color alone (pair icon + text label on all status badges).
7. Respect `prefers-reduced-motion: reduce` (already in `index.css:83-90`).
