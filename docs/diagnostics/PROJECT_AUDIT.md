# Smart Budget Tracker — Project Diagnostic Audit

**Audit Date:** 2026-12-13  
**Project Root:** `D:\smart-budget-tracker`  
**Final Readiness Status:** **NOT READY FOR LAUNCH**

---

## 1. Project Health Summary

| Area | Status | Summary |
|---|---|---|
| **Backend Startup & Express** | **Online (Needs Restart for Fixes)** | Process running on port `5000`; `npm test` passes **30/30** tests after controlled fixes. |
| **Frontend Build & Vite Dev Server** | **Healthy** | `vite build` passes cleanly (`726` modules in `5.99s`); Vite serves on `[::1]:5173` and proxies `/api` to `localhost:5000`. |
| **Supabase Connectivity** | **Reachable (`dtdwcdpcgblqigpuhwje`)** | `users` table responds (`HTTP 200`, `4` unverified accounts). Cold queries take ~`3.3s–3.6s` (previously tripped `3000ms` health timeout). |
| **Supabase Permissions & RLS** | **BROKEN (`SQLSTATE 42501`)** | `categories`, `transactions`, `budgets`, `goals`, `blockchain_records`, `email_verification_tokens`, and `audit_logs` all fail with **`42501: permission denied for table ...`** for `service_role`. |
| **Authentication & Email Verification** | **Blocked by DB & Sender Domain** | `RESEND_API_KEY` is configured (`36`-char send-restricted key), `FROM_EMAIL` uses `@resend.dev`, `APP_BASE_URL` = `http://localhost:5173`. Signups hit `42501` on `email_verification_tokens`, leaving 4 unverified locked accounts; `@resend.dev` restricts delivery to owner email only. |
| **Blockchain Integrity Layer** | **Unconfigured / Offline** | `BLOCKCHAIN_RPC_URL`, `BLOCKCHAIN_CONTRACT_ADDRESS`, and `BLOCKCHAIN_PRIVATE_KEY` are not set in `backend/.env`; `/api/integrity/status` reports `unconfigured`. |
| **Browser E2E Verification** | **Blocked** | Chrome DevTools remote debugging (`DevToolsActivePort`) was unavailable during audit, and DB `42501` blocks dashboard/CRUD APIs. |

---

## 2. Environment & Configuration Audit (No Secret Values Exposed)

Inspected `backend/.env` and confirmed no secret `.env` files exist in `frontend/`.

| Variable | Status | Validation & Module Usage |
|---|---|---|
| `PORT` | Present (`5000`) | Used by `backend/src/server.js` |
| `SUPABASE_URL` | Present (`dtdwcdpcgblqigpuhwje.supabase.co`) | Valid HTTPS URL; used by `backend/src/config/supabase.js` |
| `SUPABASE_SERVICE_ROLE_KEY` | Present (`41`-char `sb_secret_...`) | Server-side only; used by `backend/src/config/supabase.js` |
| `JWT_SECRET` | Present (`88` chars) | Strong (`>= 32` chars, not on weak list); used by `backend/src/utils/jwt.js` |
| `JWT_EXPIRES_IN` | Present (`28d`) | Valid; used by `backend/src/utils/jwt.js` |
| `RESEND_API_KEY` | Present (`36` chars, `re_...`) | Valid sending-restricted key (`401` on `/domains` confirms send-only scope); used by `backend/src/services/emailService.js` |
| `FROM_EMAIL` | Present (`@resend.dev`) | Sandbox sender domain; restricts recipients to Resend account owner only |
| `APP_BASE_URL` | Present (`http://localhost:5173`) | Valid origin; used by `backend/src/services/emailService.js` |
| `ALLOWED_ORIGINS` | Missing | Falls back to `localhost:5173`, `127.0.0.1:5173`, `localhost:3000` defaults in `backend/src/server.js` |
| `BLOCKCHAIN_RPC_URL`, `BLOCKCHAIN_CONTRACT_ADDRESS`, `BLOCKCHAIN_PRIVATE_KEY` | Missing | Blockchain anchoring is safely disabled/unconfigured (`integrityService.js`) |

---

## 3. Supabase Database Audit (`dtdwcdpcgblqigpuhwje`)

Probed all 8 expected tables via `backend/src/config/supabase.js` (read-only `SELECT`):

| Table | Exists? | `service_role` Read Result | Row Count |
|---|---|---|---|
| `public.users` | Yes | **OK** (`id, name, email, password, is_email_verified, created_at`) | `4` (0 verified, 4 unverified) |
| `public.categories` | Unknown/Denied | **FAIL (`42501`)** `permission denied for table categories` | Not readable |
| `public.transactions` | Unknown/Denied | **FAIL (`42501`)** `permission denied for table transactions` | Not readable |
| `public.budgets` | Unknown/Denied | **FAIL (`42501`)** `permission denied for table budgets` | Not readable |
| `public.goals` | Unknown/Denied | **FAIL (`42501`)** `permission denied for table goals` | Not readable |
| `public.blockchain_records` | Unknown/Denied | **FAIL (`42501`)** `permission denied for table blockchain_records` | Not readable |
| `public.email_verification_tokens` | Unknown/Denied | **FAIL (`42501`)** `permission denied for table email_verification_tokens` | Not readable |
| `public.audit_logs` | Unknown/Denied | **FAIL (`42501`)** `permission denied for table audit_logs` | Not readable |

### Required Database SQL Fix (Awaiting User Approval)

**Why this happened:** Tables created or modified without `DEFAULT PRIVILEGES` for `service_role` (or after schema privilege restrictions) leave `service_role` without `SELECT/INSERT/UPDATE/DELETE` on tables and `USAGE/SELECT` on `SERIAL` sequences (`*_id_seq`).  
**Safe solution (preserves RLS defense-in-depth — do NOT disable RLS or grant to `anon`):**

```sql
-- 1. Allow schema lookup and full CRUD ONLY for backend service_role
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- Ensure future tables/sequences also grant service_role access automatically
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO service_role;

-- 2. Keep Row Level Security ENABLED on all 8 tables (blocks anon/authenticated client access)
ALTER TABLE public.users                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_verification_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blockchain_records        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs                ENABLE ROW LEVEL SECURITY;
```

---

## 4. Exact Commands to Start the Project

1. **Backend (`D:\smart-budget-tracker\backend`):**
   ```bash
   npm start
   ```
   *(Or `npm run dev` with nodemon during development; restart if already running so controlled fixes take effect.)*

2. **Frontend (`D:\smart-budget-tracker\frontend`):**
   ```bash
   npm run dev
   ```
   Open in browser: `http://localhost:5173` *(Note: Vite binds IPv6 `[::1]:5173` on Windows; use `localhost:5173` rather than `127.0.0.1:5173`.)*

---

## 5. Final Launch Readiness Assessment

**Status: `NOT READY FOR LAUNCH`**

Blocking prerequisites before staging/launch:
1. Apply the approved `service_role` `GRANT` + `ENABLE ROW LEVEL SECURITY` SQL script in the Supabase SQL Editor for `dtdwcdpcgblqigpuhwje`.
2. Restart the running backend process on port `5000` so controlled code fixes are live.
3. Verify a custom sending domain in Resend and update `FROM_EMAIL` (or restrict testing to the Resend account owner's email).
4. Complete live browser E2E verification (signup -> email verification -> login -> CRUD -> logout) once DB grants and Chrome remote debugging are available.
5. Address remaining security/reliability backlog items (PostgREST 1,000-row pagination cap, `jwt.js` dev fallback removal outside tests, global rate limiting).
