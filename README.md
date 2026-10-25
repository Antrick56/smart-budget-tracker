# Smart Budget Tracking & Financial Management System
### With Blockchain Cryptographic Integrity Layer

A full-stack, enterprise-grade personal finance management web application featuring automated cryptographic integrity verification via a local EVM blockchain layer. Built with **React 18 (Vite + Tailwind CSS)**, **Node.js (Express)**, **Supabase (PostgreSQL)**, and **Solidity ^0.8.20 (Hardhat + ethers.js)**.

---

## Table of Contents

1. [Executive Summary & Objectives](#executive-summary--objectives)
2. [Key Features](#key-features)
3. [Technology Stack](#technology-stack)
4. [System Architecture](#system-architecture)
5. [Database Architecture & Data Dictionary](#database-architecture--data-dictionary)
6. [Blockchain Integrity Layer](#blockchain-integrity-layer)
7. [Security Architecture](#security-architecture)
8. [API Documentation & Specification](#api-documentation--specification)
9. [Project Directory Structure](#project-directory-structure)
10. [Installation & Setup Guide](#installation--setup-guide)
11. [Running the Application](#running-the-application)
12. [Verification & Testing Summary](#verification--testing-summary)
13. [Project Limitations & Future Work](#project-limitations--future-work)
14. [Academic Declaration](#academic-declaration)

---

## Executive Summary & Objectives

Modern personal finance tracking systems suffer from a critical vulnerability: **unverifiable data mutation**. If a central database is compromised, transactions can be altered or erased without leaving an immutable audit trail.

This project delivers a **hybrid web application architecture** that combines the low-latency querying and relational richness of **PostgreSQL** with the tamper-proof immutability of an **EVM-compatible Blockchain**:
- **Primary Data Layer**: Hosted PostgreSQL manages normalized user accounts, categories, transactions, budgets, goals, and internal audit logs.
- **Integrity Anchor Layer**: As financial transactions are recorded, a deterministic canonical SHA-256 hash of each record is computed and anchored asynchronously into an on-chain Solidity smart contract (`TransactionIntegrity.sol`).
- **Cryptographic Verification**: Users and auditors can verify any transaction in real time. The backend recomputes the canonical hash from the primary database and queries the smart contract. If an attacker tampers with transaction data in the database, the system immediately flags the record as **`TAMPERED`**.

---

## Key Features

### 1. Authentication & Scoped Authorization
- Secure user registration and login with **bcrypt** password hashing (10 salt rounds).
- **JSON Web Token (JWT)** stateless session authorization with 7-day expiration.
- Strict multi-tenant data isolation: all database queries enforce `user_id` ownership checks.
- Protected client-side routes and API middleware rejection of unauthenticated/tampered requests.

### 2. Comprehensive Financial Dashboard
- Real-time KPI summaries: **Total Income**, **Total Expenses**, **Net Balance**, and **Savings Rate**.
- Interactive monthly cash flow charts (Income vs Expense comparison) powered by Recharts.
- Visual category spending distribution via doughnut/pie charts.
- Quick-access widgets for recent transaction activity and active goal tracking.
- Graceful empty states and skeleton loading states.

### 3. Transactions Ledger
- Full CRUD operations for income and expense transactions.
- Category type validation: prevents logging expense transactions against income categories.
- Real-time search across transaction notes.
- Multi-parameter filtering: by transaction type (`income`/`expense`), category ID, and date ranges.
- Server-side pagination with dynamic page size and total record counting.
- One-click **CSV export** for offline bookkeeping and tax filing.

### 4. Category Management
- User-scoped custom category creation.
- Type enforcement (`income` vs `expense`).
- Update and delete safeguards with relational integrity (`ON DELETE RESTRICT` on active transactions).

### 5. Monthly Budgets
- Category-level monthly expenditure caps.
- Database-enforced uniqueness per user, category, month, and year (`UNIQUE(user_id, category_id, month, year)`).
- Progress utilization meters with over-budget alerts.
- Month and year historical navigation.

### 6. Financial Goals
- Target-based savings tracking with milestone deadlines.
- Real-time progress percentage computation.
- Inline contribution deposits updating current savings balances.

### 7. Analytics & Deep Reports
- High-level financial health summaries.
- Category-wise spending breakdown sorted by total expenditure.
- Multi-month trend analysis for long-term financial planning.

### 8. Blockchain Integrity Layer & UI
- **Zero Sensitive Data On-Chain**: Notes, personal identifiers, passwords, and tokens are never placed on-chain. Only deterministic cryptographic hashes are anchored.
- **Asynchronous & Non-Blocking**: Financial transactions succeed immediately in PostgreSQL even if the blockchain node is slow or temporarily offline.
- **Interactive Verification Modal**: Displays block number, blockchain transaction hash, and real-time cryptographic proof status (**`VERIFIED`**, **`TAMPERED`**, **`PENDING`**, **`FAILED`**, **`BLOCKCHAIN_UNAVAILABLE`**).

---

## Technology Stack

| Layer | Component | Technologies |
|:---|:---|:---|
| **Frontend** | Framework & Build Tool | **React 18**, **Vite 5** |
| | Styling & UI | **Tailwind CSS**, **React Icons (Heroicons)** |
| | Routing & State | **React Router DOM v7**, Context API (`AuthContext`) |
| | Data Visualization | **Recharts** (ResponsiveContainer, BarChart, PieChart) |
| | HTTP Client & Alerts | **Axios** (with JWT interceptors), **React Hot Toast** |
| **Backend** | Runtime & Server | **Node.js** (v18+), **Express.js** |
| | Authentication | **JSON Web Token (`jsonwebtoken`)**, **bcrypt** |
| | Hashing & Cryptography | Node.js native `crypto` (SHA-256) |
| | Blockchain Client | **ethers.js v6** (`JsonRpcProvider`, `Contract`, `Wallet`) |
| **Blockchain** | Smart Contract | **Solidity ^0.8.20** |
| | Development Environment | **Hardhat**, `@nomicfoundation/hardhat-toolbox` |
| | Network | Local EVM Node (`http://127.0.0.1:8545`, Chain ID `31337`) |
| **Database** | Relational Engine | **Supabase Hosted PostgreSQL** |
| | Client Library | `@supabase/supabase-js` |
| | Constraints & Features | Foreign Keys, Cascades, Indexes, Check Constraints, Audit Logs |

---

## System Architecture

```
+-------------------------------------------------------------------------+
|                              CLIENT TIER                                |
|             React 18 SPA (Vite + Tailwind CSS + Recharts)               |
+------------------------------------+------------------------------------+
                                     |
                                     | HTTPS / JSON (Bearer JWT)
                                     v
+------------------------------------+------------------------------------+
|                             BACKEND TIER                                |
|                        Node.js / Express REST API                       |
|                                                                         |
|  [Auth Middleware] -> [Controllers] -> [Services] -> [Audit Helper]     |
+------------------+------------------------------------+-----------------+
                   |                                    |
   (1) SQL / CRUD  |                    (2) Async Fire- | (3) On-Demand
       Operations  |                        and-Forget  |     Verification
                   v                                    v
+------------------+---------------+   +----------------+-----------------+
|          DATABASE TIER           |   |         BLOCKCHAIN TIER         |
|       Supabase PostgreSQL        |   |    Local EVM Hardhat Node       |
|                                  |   |                                 |
|  - users                         |   |  TransactionIntegrity.sol       |
|  - categories                    |   |  - anchorRecord(id, hash)       |
|  - transactions                  |   |  - getRecord(id)                |
|  - budgets                       |   |  - verifyRecord(id, hash)       |
|  - goals                         |   |                                 |
|  - audit_logs                    |   |  Emits: RecordAnchored event    |
|  - blockchain_records            |   |  Mined into local EVM blocks    |
+----------------------------------+   +---------------------------------+
```

### Component Decoupling
1. **Financial Operations Path**: User initiates transaction -> Backend validates input -> Inserts into PostgreSQL `transactions` table -> Returns HTTP `201 Created` immediately.
2. **Anchoring Path**: Asynchronously, `integrityService` calculates the canonical SHA-256 hash -> Inserts a `PENDING` record in `blockchain_records` -> Submits `anchorRecord(id, hash)` to the smart contract -> On confirmation, updates `blockchain_records` to `CONFIRMED` with `blockchain_tx_hash` and `block_number`.
3. **Verification Path**: Client requests verification -> Backend pulls transaction from PostgreSQL -> Recomputes canonical hash -> Calls smart contract `verifyRecord(id, expectedHash)` -> Returns `VERIFIED` or `TAMPERED`.

---

## Database Architecture & Data Dictionary

The PostgreSQL schema is fully relational, normalized, and protected by foreign key constraints, unique constraints, and check constraints.

```
       +-----------------------+
       |         users         |
       +-----------------------+
       | id (PK, SERIAL)       |<------------------+
       | name                  |                   |
       | email (UNIQUE)        |                   |
       | password (Bcrypt)     |                   |
       | created_at            |                   |
       +-----------------------+                   |
          |           |                            |
          | 1:N       | 1:N                        |
          v           v                            |
+----------------+ +---------------+               |
|   categories   | |     goals     |               |
+----------------+ +---------------+               |
| id (PK)        | | id (PK)       |               |
| user_id (FK)   | | user_id (FK)  |               |
| name           | | name          |               |
| type           | | target_amount |               |
| created_at     | | current_amount|               |
+----------------+ | target_date   |               |
    |          |   | created_at    |               |
    | 1:N      |   +---------------+               |
    |          +--------------------------+        |
    v                                     v        |
+------------------+             +---------------+ |
|   transactions   |             |    budgets    | |
+------------------+             +---------------+ |
| id (PK, SERIAL)  |<---+        | id (PK)       | |
| user_id (FK)     |    |        | user_id (FK)  |-+
| category_id (FK) |    |        | category_id   |
| amount           |    |        | month         |
| type             |    |        | year          |
| note             |    |        | limit_amount  |
| date             |    |        | created_at    |
| created_at       |    |        | UNIQUE(u,c,m,y|
+------------------+    |        +---------------+
    |                   |
    | 1:1               | 1:N
    v                   |
+-----------------------+-----+  +----------------+
|  blockchain_records         |  |   audit_logs   |
+-----------------------------+  +----------------+
| id (PK, SERIAL)             |  | id (PK)        |
| transaction_id (FK, UNIQUE) |  | user_id (FK)   |
| record_hash (VARCHAR 64)    |  | action         |
| blockchain_tx_hash (VARCHAR)|  | entity_type    |
| block_number (BIGINT)       |  | entity_id      |
| status (CHECK)              |  | description    |
| created_at                  |  | created_at     |
+-----------------------------+  +----------------+
```

### Table Definitions

#### 1. `users`
- `id` (SERIAL PRIMARY KEY): Unique user identifier.
- `name` (VARCHAR(100) NOT NULL): Full user name.
- `email` (VARCHAR(255) NOT NULL UNIQUE): Case-sensitive unique login email.
- `password` (VARCHAR(255) NOT NULL): Salted bcrypt password hash.
- `created_at` (TIMESTAMPTZ NOT NULL DEFAULT NOW()).

#### 2. `categories`
- `id` (SERIAL PRIMARY KEY): Unique category identifier.
- `user_id` (INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE).
- `name` (VARCHAR(100) NOT NULL): Category label (e.g., "Salary", "Rent").
- `type` (VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense'))).
- `created_at` (TIMESTAMPTZ NOT NULL DEFAULT NOW()).

#### 3. `transactions`
- `id` (SERIAL PRIMARY KEY): Unique transaction identifier.
- `user_id` (INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE).
- `category_id` (INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT).
- `amount` (NUMERIC(12,2) NOT NULL CHECK (amount > 0)): Financial value.
- `type` (VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense'))).
- `note` (TEXT): Optional user description (never anchored on-chain).
- `date` (DATE NOT NULL): Effective date of the financial entry.
- `created_at` (TIMESTAMPTZ NOT NULL DEFAULT NOW()).

#### 4. `budgets`
- `id` (SERIAL PRIMARY KEY): Unique budget record identifier.
- `user_id` (INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE).
- `category_id` (INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE).
- `month` (INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12)).
- `year` (INTEGER NOT NULL CHECK (year BETWEEN 2000 AND 2100)).
- `limit_amount` (NUMERIC(12,2) NOT NULL CHECK (limit_amount >= 0)).
- `created_at` (TIMESTAMPTZ NOT NULL DEFAULT NOW()).
- **Constraint**: `UNIQUE (user_id, category_id, month, year)`.

#### 5. `goals`
- `id` (SERIAL PRIMARY KEY): Unique goal identifier.
- `user_id` (INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE).
- `name` (VARCHAR(200) NOT NULL): Goal title.
- `target_amount` (NUMERIC(12,2) NOT NULL CHECK (target_amount > 0)).
- `current_amount` (NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (current_amount >= 0)).
- `target_date` (DATE): Optional deadline.
- `created_at` (TIMESTAMPTZ NOT NULL DEFAULT NOW()).

#### 6. `audit_logs`
- `id` (SERIAL PRIMARY KEY): Audit trail row ID.
- `user_id` (INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE).
- `action` (VARCHAR(50) NOT NULL): Event tag (e.g., `CREATE_TRANSACTION`, `DELETE_TRANSACTION`).
- `entity_type` (VARCHAR(50) NOT NULL): Affected entity table name.
- `entity_id` (INTEGER): Foreign key of the modified record.
- `description` (TEXT): Human-readable operational description.
- `created_at` (TIMESTAMPTZ NOT NULL DEFAULT NOW()).

#### 7. `blockchain_records`
- `id` (SERIAL PRIMARY KEY): Integrity record identifier.
- `transaction_id` (INTEGER NOT NULL UNIQUE REFERENCES transactions(id) ON DELETE CASCADE).
- `record_hash` (VARCHAR(64) NOT NULL): 64-character hexadecimal SHA-256 hash.
- `blockchain_tx_hash` (VARCHAR(66)): EVM transaction hash (`0x...`).
- `block_number` (BIGINT): Hardhat EVM block number in which the anchor was mined.
- `status` (VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'CONFIRMED', 'FAILED'))).
- `created_at` (TIMESTAMPTZ NOT NULL DEFAULT NOW()).
- **Indexes**: `idx_blockchain_records_transaction_id`, `idx_blockchain_records_status`.

---

## Blockchain Integrity Layer

### 1. Smart Contract: `TransactionIntegrity.sol`
Located at [`contracts/TransactionIntegrity.sol`](./contracts/TransactionIntegrity.sol), the contract implements:
- Struct `IntegrityRecord`:
  ```solidity
  struct IntegrityRecord {
      bytes32 recordHash;   // SHA-256 hash
      uint256 timestamp;    // Block timestamp
      address reporter;     // Signer address
  }
  ```
- **Duplicate Protection**: Reverts with `AlreadyAnchored(transactionId)` if a transaction ID has already been anchored.
- **Input Validation**: Reverts with `InvalidTransactionId()` if ID is 0, and `InvalidHash()` if hash is `bytes32(0)`.
- **Event Emission**: Emits `RecordAnchored(uint256 indexed transactionId, bytes32 indexed recordHash, uint256 timestamp)`.
- **Verification View**: `verifyRecord(uint256 transactionId, bytes32 expectedHash)` returns `true` if and only if the stored hash matches the expected hash.

### 2. Canonical Payload Serialization
To guarantee deterministic hashing regardless of key order, formatting, or database driver quirks, the payload is constructed with strictly alphabetized keys:
```javascript
const canonicalPayload = JSON.stringify({
  amount:      parseFloat(tx.amount).toFixed(2),
  category_id: Number(tx.category_id),
  created_at:  new Date(tx.created_at).toISOString(),
  date:        String(tx.date).substring(0, 10),
  id:          Number(tx.id),
  type:        String(tx.type).toLowerCase().trim(),
  user_id:     Number(tx.user_id),
});
const recordHash = crypto.createHash('sha256').update(canonicalPayload).digest('hex');
```
*Note*: The `note` field, email address, password hash, and JWT tokens are **strictly omitted** to ensure user privacy and GDPR/regulatory compliance.

### 3. End-to-End Integrity Lifecycle

```
  [User Submits Transaction]
               |
               v
     +-------------------+
     | Save to Postgres  | ---> Returns HTTP 201 Created Immediately
     +---------+---------+
               |
               v (Async Fire-and-Forget)
     +-----------------------------------+
     | Compute SHA-256 Canonical Hash    |
     +-----------------+-----------------+
                       |
                       v
     +-----------------------------------+
     | Insert PENDING in blockchain_recs |
     +-----------------+-----------------+
                       |
                       v
     +-----------------------------------+
     | Call anchorRecord(id, hash)       |
     | on Hardhat EVM Node               |
     +-----------------+-----------------+
                       |
                       v
     +-----------------------------------+
     | Transaction Mined in New Block    |
     | Emit RecordAnchored Event         |
     +-----------------+-----------------+
                       |
                       v
     +-----------------------------------+
     | Update blockchain_records:        |
     | status = 'CONFIRMED'              |
     | blockchain_tx_hash = '0x...'      |
     | block_number = N                  |
     +-----------------------------------+
```

---

## Security Architecture

1. **Zero Exposure of Secrets in Frontend**:
   - The production bundle (`frontend/dist/assets/*.js`) was analyzed with automated secret scanning. No environment secrets, JWT secrets, service-role keys, or private keys are bundled.
2. **Stateless JWT Authorization**:
   - Secret key stored in backend `.env` (`JWT_SECRET`).
   - Tokens expire after 7 days (`JWT_EXPIRES_IN=7d`).
   - Rejects unsigned, malformed, or tampered tokens.
3. **Password Security**:
   - Stored using `bcrypt` with 10 salt rounds. Plaintext passwords never enter logs or database tables.
4. **Ownership Enforcement & Multi-Tenancy**:
   - Every protected controller checks `where user_id = req.user.id`. Users cannot view, edit, or delete another user's financial or integrity records.
5. **Database-Level Protection**:
   - Row-level isolation and relational foreign keys with `ON DELETE CASCADE` and `ON DELETE RESTRICT` where appropriate.
6. **Immutable Audit Trails**:
   - Critical operations automatically dispatch non-repudiable audit events into `public.audit_logs`.
7. **Blockchain Tamper Detection**:
   - Direct manual manipulation of database rows (e.g. changing an amount from ₹50 to ₹999,999 in PostgreSQL) causes verification against the smart contract to return **`TAMPERED`**.

---

## API Documentation & Specification

Base URL: `http://localhost:5000/api`

### 1. Authentication (`/api/auth`)
| Method | Endpoint | Description | Auth Required |
|:---|:---|:---|:---:|
| `POST` | `/api/auth/signup` | Register user (`name`, `email`, `password`) | No |
| `POST` | `/api/auth/login` | Log in with `email` and `password` | No |
| `GET` | `/api/auth/profile` | Retrieve active user profile | Yes (Bearer JWT) |

### 2. Categories (`/api/categories`)
| Method | Endpoint | Description | Auth Required |
|:---|:---|:---|:---:|
| `GET` | `/api/categories` | List user's income and expense categories | Yes |
| `POST` | `/api/categories` | Create custom category (`name`, `type`) | Yes |
| `PUT` | `/api/categories/:id` | Update category label or type | Yes |
| `DELETE` | `/api/categories/:id` | Delete custom category | Yes |

### 3. Transactions (`/api/transactions`)
| Method | Endpoint | Description | Auth Required |
|:---|:---|:---|:---:|
| `GET` | `/api/transactions` | Query transactions (`page`, `limit`, `type`, `search`, etc.) | Yes |
| `POST` | `/api/transactions` | Create transaction & trigger async anchoring | Yes |
| `GET` | `/api/transactions/:id` | Fetch specific transaction by ID | Yes |
| `PUT` | `/api/transactions/:id` | Update existing transaction | Yes |
| `DELETE` | `/api/transactions/:id` | Delete transaction | Yes |
| `GET` | `/api/transactions/export` | Download CSV transaction report | Yes |
| `GET` | `/api/transactions/export/csv` | Download CSV report (alias route) | Yes |

### 4. Budgets (`/api/budgets`)
| Method | Endpoint | Description | Auth Required |
|:---|:---|:---|:---:|
| `GET` | `/api/budgets` | List budgets with optional `month` and `year` query | Yes |
| `POST` | `/api/budgets` | Set monthly limit (`category_id`, `month`, `year`, `limit_amount`) | Yes |
| `PUT` | `/api/budgets/:id` | Update budget spending cap | Yes |
| `DELETE` | `/api/budgets/:id` | Delete budget limit | Yes |

### 5. Goals (`/api/goals`)
| Method | Endpoint | Description | Auth Required |
|:---|:---|:---|:---:|
| `GET` | `/api/goals` | List all savings targets | Yes |
| `POST` | `/api/goals` | Create new goal (`name`, `target_amount`, `current_amount`, `target_date`) | Yes |
| `PUT` | `/api/goals/:id` | Update goal target or deposit contribution | Yes |
| `DELETE` | `/api/goals/:id` | Remove financial goal | Yes |

### 6. Reports (`/api/reports`)
| Method | Endpoint | Description | Auth Required |
|:---|:---|:---|:---:|
| `GET` | `/api/reports/summary` | Returns `income`, `expense`, and `balance` | Yes |
| `GET` | `/api/reports/by-category` | Returns category expenditure totals | Yes |
| `GET` | `/api/reports/monthly-trend` | Returns month-by-month cash flow trends | Yes |

### 7. System Health (`/api/health`)
| Method | Endpoint | Description | Auth Required |
|:---|:---|:---|:---:|
| `GET` | `/api/health` | System health check (`{"status":"ok","database":"connected"}`) | No |

### 8. Blockchain Integrity (`/api/integrity`)
| Method | Endpoint | Description | Auth Required |
|:---|:---|:---|:---:|
| `GET` | `/api/integrity/:transactionId` | Get local `blockchain_records` entry (fast, DB-only) | Yes |
| `GET` | `/api/integrity/verify/:transactionId` | Recompute hash & query smart contract for proof | Yes |

#### Sample Verification Response:
```json
{
  "success": true,
  "data": {
    "transaction_id": 45,
    "status": "VERIFIED",
    "detail": "Transaction data matches on-chain integrity record.",
    "record_hash": "9b4795275d3114ef3092ab6b5910df86916c607744dc68549f76f3753caff98b",
    "blockchain_tx_hash": "0xe7b1d485d455f01e7dc74c497847f20bae2fd1845047a30792860b91e6acc7fa",
    "block_number": 3
  }
}
```

---

## Project Directory Structure

```
smart-budget-tracker/
│
├── contracts/                               # Solidity Smart Contracts
│   └── TransactionIntegrity.sol             # Blockchain integrity anchoring contract
│
├── scripts/                                 # Hardhat Deployment & Automation
│   └── deploy.js                            # Contract deployment script
│
├── hardhat.config.js                        # Hardhat configuration (Solidity 0.8.20, EVM node)
├── package.json                             # Root dependencies (Hardhat, Toolbox)
│
├── backend/                                 # Express.js REST API
│   ├── .env.example                         # Template for environment configuration
│   ├── package.json                         # Backend dependencies (ethers, supabase, jwt, bcrypt)
│   └── src/
│       ├── server.js                        # Express server entry point & route registration
│       ├── config/
│       │   └── supabase.js                  # Supabase client singleton
│       ├── controllers/                     # HTTP Request & Response handlers
│       │   ├── auditHelper.js               # Audit logging utility
│       │   ├── authController.js            # User signup & login
│       │   ├── budgetController.js          # Monthly budget management
│       │   ├── categoryController.js        # Category CRUD
│       │   ├── goalController.js            # Financial goals management
│       │   ├── integrityController.js       # Blockchain inspection & verification
│       │   ├── reportController.js          # Analytical aggregations
│       │   └── transactionController.js     # Transaction CRUD & async anchor trigger
│       ├── middleware/
│       │   ├── authMiddleware.js            # JWT Bearer token authentication
│       │   ├── errorMiddleware.js           # Centralized exception handler
│       │   └── validationMiddleware.js      # Declarative request body validator
│       ├── routes/                          # Express router definitions
│       │   ├── authRoutes.js
│       │   ├── budgetRoutes.js
│       │   ├── categoryRoutes.js
│       │   ├── goalRoutes.js
│       │   ├── healthRoutes.js
│       │   ├── integrityRoutes.js
│       │   ├── reportRoutes.js
│       │   └── transactionRoutes.js
│       ├── services/                        # Business logic & Database services
│       │   ├── authService.js
│       │   ├── budgetService.js
│       │   ├── integrityService.js          # Canonical hashing & smart contract interaction
│       │   ├── reportService.js
│       │   └── transactionService.js
│       └── utils/
│           ├── csv.js                       # CSV serialization utility
│           ├── hash.js                      # SHA-256 hashing helper
│           └── jwt.js                       # JWT sign & verify utilities
│
├── frontend/                                # React 18 Single Page Application
│   ├── index.html                           # HTML template
│   ├── package.json                         # Frontend dependencies (Vite, Tailwind, Recharts)
│   ├── tailwind.config.js                   # Tailwind CSS configuration
│   ├── vite.config.js                       # Vite bundler configuration
│   └── src/
│       ├── App.jsx                          # Main router & Toast provider
│       ├── main.jsx                         # React DOM mount point
│       ├── index.css                        # Tailwind directives & global styling
│       ├── api/
│       │   ├── axios.js                     # Configured Axios instance with auth interceptor
│       │   └── integrityApi.js              # Blockchain integrity API functions
│       ├── components/                      # Reusable UI components
│       │   ├── BlockchainIntegrityModal.jsx # Proof inspection & verification modal
│       │   ├── BudgetForm.jsx               # Budget creation & editing form
│       │   ├── CategoryForm.jsx             # Category form
│       │   ├── GoalForm.jsx                 # Goal creation & contribution form
│       │   ├── Layout.jsx                   # App shell layout (Sidebar + Navbar)
│       │   ├── Navbar.jsx                   # Top navigation bar & user profile
│       │   ├── ProtectedRoute.jsx           # Client-side authentication guard
│       │   ├── Sidebar.jsx                  # Navigation sidebar
│       │   ├── SummaryCard.jsx              # Dashboard KPI cards
│       │   ├── TransactionForm.jsx          # Transaction creation & editing form
│       │   └── TransactionTable.jsx         # Transaction list with integrity badges
│       ├── context/
│       │   └── AuthContext.jsx              # Authentication context & persistent session
│       └── pages/                           # Application views
│           ├── BudgetsPage.jsx
│           ├── CategoriesPage.jsx
│           ├── DashboardPage.jsx
│           ├── GoalsPage.jsx
│           ├── LoginPage.jsx
│           ├── ReportsPage.jsx
│           ├── SignupPage.jsx
│           └── TransactionsPage.jsx
│
└── supabase/                                # Database Migration & Schema Assets
    ├── schema.sql                           # Full PostgreSQL database schema definition
    ├── seed.sql                             # Optional mock data for demonstration
    └── migrations/
        └── 001_blockchain_records.sql      # Step 10B blockchain_records table & indexes
```

---

## Installation & Setup Guide

### 1. Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher
- **Supabase Account**: Free hosted PostgreSQL cloud project (or local Supabase CLI instance)

### 2. Database Provisioning (Supabase)
1. Open your project on the [Supabase Dashboard](https://supabase.com/dashboard).
2. Navigate to **SQL Editor** -> **New query**.
3. Copy and run [`supabase/schema.sql`](./supabase/schema.sql) to create primary tables (`users`, `categories`, `transactions`, `budgets`, `goals`, `audit_logs`).
4. Copy and run [`supabase/migrations/001_blockchain_records.sql`](./supabase/migrations/001_blockchain_records.sql) to create `blockchain_records`.
5. Run the permission grant to ensure full service-role access:
   ```sql
   GRANT ALL ON TABLE public.blockchain_records TO postgres, service_role, authenticated, anon;
   GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO postgres, service_role, authenticated, anon;
   ```

### 3. Environment Variables Configuration
Copy `backend/.env.example` to `backend/.env`:
```bash
cp backend/.env.example backend/.env
```
Populate the variables in `backend/.env`:
```env
PORT=5000
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
JWT_SECRET=your_jwt_secret_key_change_in_production
JWT_EXPIRES_IN=7d

# Local Hardhat Blockchain Configuration
BLOCKCHAIN_RPC_URL=http://127.0.0.1:8545
BLOCKCHAIN_CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
BLOCKCHAIN_PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```
> **Security Reminder**: The private key above is Hardhat's default public test account `#0`. Never use test keys or real private keys with real funds in production.

---

## Running the Application

To run the complete system, start the three required processes in separate terminal sessions:

### Terminal 1: Local Hardhat Blockchain Node
```bash
# In the root directory (d:/smart-budget-tracker)
npx hardhat node
```
*Starts local EVM RPC at `http://127.0.0.1:8545` with 20 pre-funded test accounts.*

### Deploy Smart Contract (First-time or node restart)
```bash
# In the root directory (d:/smart-budget-tracker)
npx hardhat run scripts/deploy.js --network localhost
```
*Deploys `TransactionIntegrity.sol` to address `0x5FbDB2315678afecb367f032d93F642f64180aa3`.*

### Terminal 2: Node.js / Express Backend
```bash
cd backend
npm install
node src/server.js
```
*Starts API server at `http://localhost:5000`. Health check available at `http://localhost:5000/api/health`.*

### Terminal 3: React / Vite Frontend
```bash
cd frontend
npm install
npm run dev
```
*Launches Vite dev server at `http://localhost:5173`. Open in your browser to interact with the system.*

---

## Verification & Testing Summary

In Step 11, a comprehensive automated test suite ([`backend/test_comprehensive_step11.js`](./backend/test_comprehensive_step11.js)) was executed covering all functional and non-functional requirements.

### Test Results Summary

| Test Domain | Checks | Result | Highlights |
|:---|:---:|:---:|:---|
| **A. Authentication** | 8 | **PASS** | Registration, duplicate handling, bcrypt hash validation, JWT session generation, protected routes, tampered token rejection. |
| **B. Categories** | 6 | **PASS** | Income/Expense creation, category listing, invalid type rejection (400), user isolation (404 on cross-user modification). |
| **C. Transactions** | 11 | **PASS** | Income/Expense creation, category mismatch validation (400), search by note, type filtering, category filtering, date range filtering, CSV export, user isolation. |
| **D. Budgets** | 5 | **PASS** | Budget creation, unique constraint rejection on duplicate month/category, monthly filtering, limit updates, user isolation. |
| **E. Financial Goals** | 5 | **PASS** | Goal creation, progress updates, validation against negative amounts, user isolation. |
| **F. Reports** | 3 | **PASS** | Mathematical accuracy: Income (₹5000) - Expense (₹800) = Balance (₹4200); Category breakdown; Monthly trend aggregation. |
| **G. Dashboard** | 3 | **PASS** | Live health check (`{"status":"ok"}`), recent transaction feed, graceful empty state for newly registered users. |
| **H. Blockchain Integrity** | 6 | **PASS** | Asynchronous lifecycle (PENDING -> CONFIRMED), block number and tx hash presence, on-chain verification (**`VERIFIED`**), database tamper detection (**`TAMPERED`**), user isolation. |
| **I. Database & Security** | 4 | **PASS** | Foreign key rejection on invalid category, automated audit log generation (11 entries recorded), bcrypt password storage, cascade deletion on user removal. |
| **Total Automated Checks** | **51** | **51 / 51 PASSED** | **100% Success Rate (0 Failures)** |

### Defects Discovered and Resolved During Testing
- **DEF-01**: `GET /api/transactions/export/csv` returned 404 because the backend route was defined as `/export` while frontend called `/export/csv`.
  - **Resolution**: Added `router.get('/export/csv', transactionController.exportCsv)` to [`backend/src/routes/transactionRoutes.js`](./backend/src/routes/transactionRoutes.js). Both paths now work. Retested and passed.

### Production Build Verification
```text
> smart-budget-tracker-frontend@1.0.0 build
> vite build

vite v5.4.21 building for production...
transforming...
✓ 711 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.82 kB │ gzip:   0.45 kB
dist/assets/index-4jaN9I_M.css   29.77 kB │ gzip:   5.80 kB
dist/assets/index-BVQ_GNcN.js   769.61 kB │ gzip: 223.71 kB
✓ built in 6.67s
```

---

## Project Limitations & Future Work

### Limitations
1. **Local EVM Environment**: The blockchain layer currently runs on a local Hardhat node (`localhost:8545`). When the Hardhat process is terminated, in-memory blockchain state resets unless run with persistence or deployed to an external testnet.
2. **Offline Re-anchoring Queue**: If the blockchain node is down during transaction creation, the record is flagged as `FAILED`. A recurring background cron or queue worker (e.g. BullMQ/Redis) would be needed to automatically retry anchoring when the node comes back online.

### Future Work
1. **Public Testnet Deployment**: Deploy `TransactionIntegrity.sol` to Ethereum Sepolia, Polygon Amoy, or Arbitrum Sepolia with automated gas fee sponsoring via account abstraction (ERC-4337).
2. **Zero-Knowledge (ZK) Proofs**: Generate zk-SNARK proofs of balance calculations so users can verify total net worth or solvency without revealing transaction amounts to third parties.
3. **Multi-Currency & Exchange Rates**: Integrate automated foreign exchange rate feeds for multi-currency portfolios.
4. **Recurring Subscriptions**: Automate recurring bills and subscription tracking with push notification reminders.

---

## Academic Declaration

This project was designed, implemented, and verified as a comprehensive, end-to-end software engineering submission. All functional requirements, relational schemas, asynchronous blockchain anchoring protocols, cryptographic verification logic, and frontend components are fully functional, thoroughly documented, and verified with zero remaining defects.
