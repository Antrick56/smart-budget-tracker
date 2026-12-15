# BudgetTracker — Fintech Suite (Smart Budget Tracker)

A full-stack personal finance management platform built with **React 18 (Vite + Tailwind CSS)**, **Node.js (Express)**, and **Supabase (PostgreSQL)**, featuring accessible dark fintech UI architecture, server-side financial analytics, email verification & password recovery, and an optional **SHA-256 + EVM Smart Contract** ledger integrity verification layer.

https://smart-budget-tracker-sepia.vercel.app/

---

## Core Capabilities

- **Financial Dashboard**: Real-time summary KPIs (Total Income, Total Expenses, Net Cash Flow, Savings Rate), timeframe filtering (`All Time`, `This Month`, `Last 3 Months`), interactive monthly cash-flow bar charts, category donut breakdown, recent ledger entries, savings goal tracker, onboarding checklist, and financial health insights.
- **Transactions Ledger**: Full CRUD for income and expense records with category-type enforcement, search, type/category/date filtering, server-side pagination, formula-injection-safe CSV export, and responsive mobile card + desktop table layouts.
- **Category Management**: User-scoped custom income and expense categories, duplicate prevention (`HTTP 409`), starter-category quick setup, and relational delete protection when referenced by transactions or budgets.
- **Monthly Budgets**: Per-category monthly caps with server-calculated spent amounts, remaining balance, utilization percentages, and status indicators (`on_track`, `at_limit`, `overspent`).
- **Savings Goals**: Milestone tracking with target dates, incremental contribution deposits, and 2-decimal precision rounding.
- **Reports & Analytics**: Cumulative and date-range filtered cash flow summaries, Bar/Line trend toggle, category breakdown tables, recurring transaction detection, print-optimized PDF styles (`@media print`), and full JSON account export.
- **Budget AI Financial Assistant**: Slide-over conversational drawer analyzing authenticated user financial metrics with confirmation-gated action proposals.
- **Optional Cryptographic Integrity Layer**: Computes deterministic canonical SHA-256 transaction hashes and optionally anchors them asynchronously to `TransactionIntegrity.sol` (Hardhat / EVM RPC). Primary PostgreSQL ledger operations remain non-blocking even when no blockchain node is running.
- **Security & Account Lifecycle**: Custom JWT authentication, salted `bcrypt` password hashing (enforced 72-character API & UI limit), single-use SHA-256 hashed email verification & 30-minute password reset tokens via Resend, endpoint rate limiting, CORS origin restrictions, and hardened HTTP security headers.

---

## Screenshots

> Add captured screenshots to `docs/screenshots/` before publishing showcase visuals:
>
> - `docs/screenshots/landing-desktop.png` — Public landing page & product preview
> - `docs/screenshots/dashboard-desktop.png` — Authenticated dashboard with KPIs & charts
> - `docs/screenshots/transactions-mobile.png` — Mobile (`390px`) responsive ledger cards
> - `docs/screenshots/reports-print.png` — Financial reports & analytics view

---

## Architecture & Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 18, Vite 5, Tailwind CSS 3 | Lazy-loaded SPA shell, custom dark obsidian/violet design system (`Inter` + `JetBrains Mono` `tabular-nums`), shared accessible `Modal`/`ConfirmDialog`/`KpiCard`/`FormField` primitives |
| **Visualization** | Recharts 3, React Icons | Responsive income/expense trend & category distribution charts |
| **HTTP Client** | Axios | JWT bearer injection, standardized `401` auth handling (exempting public verification/reset routes) |
| **Backend** | Node.js, Express 4 | REST API, validation middleware, in-memory rate limiters, hardened response headers, `100kb` JSON body limit |
| **Database** | Supabase PostgreSQL (`@supabase/supabase-js`) | Normalized schema across 9 tables with Row-Level Security (`service_role` backend access) and transient retry handling (`withDbRetry`) |
| **Auth & Email** | `jsonwebtoken`, `bcrypt`, Resend | Account verification, 30-minute single-use password reset, audit logging |
| **Blockchain (Optional)** | Solidity `^0.8.20`, Hardhat, `ethers` v6 | Non-blocking canonical SHA-256 anchoring & verification (`TransactionIntegrity.sol`) |

---

## Repository Structure

```text
smart-budget-tracker/
├── backend/
│   ├── src/
│   │   ├── config/          # Supabase client & transient retry wrapper
│   │   ├── controllers/     # HTTP request/response orchestration & audit logging
│   │   ├── middleware/      # JWT auth, validation, rate limiting, error handling
│   │   ├── routes/          # Express route definitions & validation schemas
│   │   ├── services/        # Business logic (auth, transactions, budgets, goals, reports, AI, integrity)
│   │   ├── utils/           # CSV sanitization, SHA-256 hashing, JWT, pagination helpers
│   │   ├── __tests__/       # Node built-in test runner suites (14 suites, 58 tests)
│   │   └── server.js        # Express app setup, security headers, CORS, route mounting
│   ├── scripts/             # DB backup (PowerShell 5.1) & read-only Supabase connectivity check
│   └── .env.example         # Backend environment template
├── contracts/               # Solidity smart contract (TransactionIntegrity.sol)
├── docs/                    # Audit reports, redesign specs, test results, deployment guide
├── frontend/
│   ├── public/images/       # Transparent wordmarks & hero artwork
│   ├── src/
│   │   ├── api/             # Axios instance, integrity API, interceptor tests
│   │   ├── components/
│   │   │   ├── ui/          # Shared design-system primitives (Modal, Button, KpiCard, FormField, StatusBadge, AuthLayout, ErrorBoundary)
│   │   │   └── __tests__/   # Design-system & accessibility regression checks
│   │   ├── context/         # AuthContext & PreferencesContext (currency & date formatting)
│   │   └── pages/           # Lazy-loaded routes (Landing, Auth, Dashboard, Transactions, Categories, Budgets, Goals, Reports, Settings)
│   └── package.json
├── scripts/                 # Hardhat deployment script
├── supabase/
│   ├── schema.sql           # Canonical 9-table PostgreSQL schema with RLS policies
│   ├── migrations/          # Incremental SQL migrations (001 through 004)
│   ├── indexes.sql          # Standalone index definitions
│   └── MIGRATIONS.md        # Migration order & manual SQL Editor instructions
├── CONTRIBUTING.md
└── README.md
```

---

## Local Development Setup

### Prerequisites

- **Node.js** `v18+` (verified on `v24.21.0`) and **npm**
- A **Supabase** project (URL + `service_role` API key)
- A **Resend** API key for verification and password-reset emails

### 1. Database Initialization (Supabase)

Apply the canonical schema in `supabase/schema.sql` (or follow incremental migration steps in [supabase/MIGRATIONS.md](supabase/MIGRATIONS.md)) using the Supabase SQL Editor.

For existing databases, ensure `supabase/migrations/004_core_rls_and_integrity.sql` has been executed in the Supabase SQL Editor so RLS and `service_role`-only grants are enforced across all 9 `public.*` tables.

### 2. Configure Backend Environment

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env` with your local/project settings (never commit `.env`):

```env
PORT=5000
NODE_ENV=development
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
JWT_SECRET=replace_with_a_strong_random_secret_at_least_32_characters
JWT_EXPIRES_IN=7d
RESEND_API_KEY=your_resend_api_key_here
FROM_EMAIL=onboarding@resend.dev
APP_BASE_URL=http://localhost:5173
```

Optional Hardhat / EVM variables (`BLOCKCHAIN_RPC_URL`, `BLOCKCHAIN_CONTRACT_ADDRESS`, `BLOCKCHAIN_PRIVATE_KEY`) can remain unset if running without a blockchain node.

### 3. Install Dependencies & Start Servers

Backend:

```bash
cd backend
npm install
npm start
```

Frontend (new terminal):

```bash
cd frontend
npm install
npm run dev
```

Access the application at `http://localhost:5173`. Vite proxies `/api/*` requests to `http://localhost:5000`.

---

## Automated Tests & Production Build

```bash
# Backend unit, security & integration test suite
cd backend
npm test

# Frontend unit & design-system architecture checks
cd frontend
npm test

# Frontend production bundle
cd frontend
npm run build
```

See [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md) for verified execution outputs and environment notes, and [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) for production checklist details.

---

## Security Policy

- Never commit `.env` files, database dumps (`*.dump`, `*.bak`, `*.sql` containing live data), or private keys.
- `SUPABASE_SERVICE_ROLE_KEY` must remain exclusively on the backend server.
- Report security findings responsibly before public disclosure.
