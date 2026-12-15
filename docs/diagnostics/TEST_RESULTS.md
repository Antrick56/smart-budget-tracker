# Smart Budget Tracker — Test Results

**Execution Date:** 2026-12-13  
**Environment:** Windows, Node.js `v24.21.0`, npm `11.19.0`, Supabase target `dtdwcdpcgblqigpuhwje.supabase.co`

---

## 1. Automated & Build Tests

| Test Suite / Command | Executed? | Result | Details |
|---|---|---|---|
| `cd backend && npm test` (after fixes) | **YES** | **PASS (30/30)** | 6 suites, 30 passed, 0 failed, `3752.9ms` (`auth_and_email`, `blockchain_and_cors`, `jwt_security`, `resilience_and_health`, `validation_and_transactions`, `audit_fixes_regression`). |
| `cd frontend && npx vite build --outDir <temp>` (after fixes) | **YES** | **PASS** | 726 modules transformed, built in `5.99s`, exit `0`. |
| Hardhat / Solidity Contract Tests | **NO** | **NOT AVAILABLE** | No `./test` directory or contract test script exists in root `package.json`. |
| Frontend Unit / Lint Scripts | **NO** | **NOT AVAILABLE** | No `test` or `lint` script configured in `frontend/package.json`. |

---

## 2. Database & Supabase Probes (Read-Only)

| Check | Result | Output / Observation |
|---|---|---|
| `node backend/scripts/test-supabase.js` | **PASS (`200 OK`)** | `SUCCEEDED` in `3552ms`, 1 row returned from `public.users`. |
| `public.users` (`inspect_tables.js`) | **PASS** | `4` rows (`0` verified, `4` unverified), `is_email_verified` column present. |
| `public.categories` | **FAIL (`42501`)** | `permission denied for table categories` |
| `public.transactions` | **FAIL (`42501`)** | `permission denied for table transactions` |
| `public.budgets` | **FAIL (`42501`)** | `permission denied for table budgets` |
| `public.goals` | **FAIL (`42501`)** | `permission denied for table goals` |
| `public.blockchain_records` | **FAIL (`42501`)** | `permission denied for table blockchain_records` |
| `public.email_verification_tokens` | **FAIL (`42501`)** | `permission denied for table email_verification_tokens` |
| `public.audit_logs` | **FAIL (`42501`)** | `permission denied for table audit_logs` |
| Resend SDK `domains.list()` | **AUTH-SCOPED (`401`)** | `restricted_api_key: This API key is restricted to only send emails`. |

---

## 3. Live Backend API & Proxy Probes

### A. Running Server on `127.0.0.1:5000` (Pre-Restart Process)
| Method & Endpoint | Expected | Actual | Time | Notes |
|---|---|---|---|---|
| `GET /api/health` | `200` | **200** | `1013ms` | `{"status":"healthy","database":"connected"}` |
| `GET /api/auth/profile` (no token) | `401` | **401** | `2ms` | Auth middleware active |
| `GET /api/auth/profile` (valid JWT) | `200` | **200** | `515ms` | `users` SELECT works |
| `POST /api/auth/login` (invalid creds) | `401` | **401** | `1515ms` | Returns `"Invalid email or password."` |
| `GET /api/integrity/status` | `200` | **200** | `1ms` | Reports `"unconfigured"` |
| `GET /api/nonexistent-route` | `404` | **404** | `1ms` | 404 middleware active |
| `GET /api/health` (Origin `evil.example.com`) | `403` | **403** | `2ms` | CORS blocks unauthorized origin |
| `GET /api/health` (Origin `localhost:5173`) | `200` | **200** | `1692ms` | CORS allows frontend origin |
| `GET /api/categories` | `200` | **500** | `545ms` | Blocked by DB `42501` |
| `GET /api/transactions?page=1&limit=10` | `200` | **500** | `520ms` | Blocked by DB `42501` |
| `GET /api/transactions/export/csv` | `200` | **500** | `541ms` | Blocked by DB `42501` |
| `GET /api/budgets?month=12&year=2026` | `200` | **500** | `497ms` | Blocked by DB `42501` |
| `GET /api/goals` | `200` | **500** | `494ms` | Blocked by DB `42501` |
| `GET /api/reports/summary` | `200` | **500** | `594ms` | Blocked by DB `42501` |
| `GET /api/reports/by-category` | `200` | **500** | `506ms` | Blocked by DB `42501` |
| `GET /api/reports/monthly-trend` | `200` | **500** | `509ms` | Blocked by DB `42501` |
| `GET /api/reports/advanced` | `200` | **500** | `1241ms` | Blocked by DB `42501` |
| `GET /api/ai/insights` | `200` | **500** | `996ms` | Blocked by DB `42501` |
| `GET /api/integrity/1` | `200/404` | **500** | `1207ms` | Blocked by DB `42501` |

### B. Ephemeral Verification of Updated Code (Post-Fix)
| Probe | Result | Observed Response |
|---|---|---|
| `GET /api/health` | **200 PASS** | `{"status":"healthy","backend":"online","database":"connected"}` |
| `PUT /api/transactions/1` (`{ date: '2026-02-31' }`) | **400 PASS** | `{"success":false,"message":"date must be a valid date."}` |
| `PUT /api/categories/1` (`{}`) | **400 PASS** | `{"success":false,"message":"No valid fields provided for update."}` |
| `PUT /api/transactions/1` (`{}`) | **500 (Blocked by `42501`)** | Ownership `SELECT` hits `42501: permission denied for table transactions` before empty-payload check |
| `PUT /api/budgets/1` (`{}`) | **500 (Blocked by `42501`)** | Ownership `SELECT` hits `42501: permission denied for table budgets` before empty-payload check |

### C. Frontend Vite Dev Server & Browser E2E
| Check | Result | Notes |
|---|---|---|
| `GET http://[::1]:5173/` | **200 PASS (`17ms`)** | Serves React app HTML cleanly. |
| `GET http://[::1]:5173/api/health` | **200 PASS (`2322ms`)** | Vite proxy forwards `/api` to backend port `5000`. |
| `GET http://127.0.0.1:5173/` | **FAIL (`ECONNREFUSED`)** | Vite binds `[::1]:5173` (IPv6 localhost) on Windows. |
| Browser E2E Suite (Chrome MCP) | **BLOCKED / NOT EXECUTED** | Chrome `DevToolsActivePort` missing + DB `42501` + Resend `@resend.dev` recipient restriction. |
