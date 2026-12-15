# Smart Budget Tracker — Security Assessment

**Date:** 2026-12-15  
**Scope:** Full-stack authentication, authorization, database RLS, input validation, XSS/CSRF/CORS, rate limiting, email tokens, blockchain keys, and secret hygiene.

---

## 1. Current Security Strengths (Verified in Code)
- **Authentication & Password Storage:** `authService.js` hashes passwords with `bcrypt` (`SALT_ROUNDS = 10`).
- **JWT Hardening (`backend/src/utils/jwt.js`):** Explicit `HS256` verification, numeric positive `id` claim validation, production rejection of weak/short (`< 32` chars) `JWT_SECRET` (`backend/.env` configured with 88-char secret).
- **Token Hygiene (`email_verification_tokens`, `password_reset_tokens`):** Cryptographically random 32-byte tokens (`crypto.randomBytes(32)`), SHA-256 hash-only DB storage, expiry enforcement (`24h` verify, `30m` reset), prior-token invalidation, atomic `used_at IS NULL` single-use claim, anti-enumeration `200` responses.
- **CSV Formula Injection Protection (`backend/src/utils/csv.js`):** Prefixes leading `=`, `+`, `-`, `@`, `\t`, `\r` with `'`, and quotes `,`, `"`, `\n`, `\r`.
- **Service-Role Key Isolation:** `frontend/` contains zero `.env` files or Supabase credentials; all DB calls route through Express with `authMiddleware`.
- **CORS Allowlist (`backend/src/server.js`):** Blocks unauthorized origins (`403`) when not on localhost dev mode.
- **Blockchain Key Guard (`backend/src/services/integrityService.js:50-58`):** Rejects Hardhat well-known dev private key when `NODE_ENV === 'production'`.

---

## 2. Security Findings by Severity

### CRITICAL
1. **SEC-C1: Core Supabase Tables Lack Live RLS Execution (`004_core_rls_and_integrity.sql` Pending)**
   - **Risk:** `supabase/schema.sql` originally omitted `ENABLE ROW LEVEL SECURITY` on `users`, `categories`, `transactions`, `budgets`, `goals`, `blockchain_records`, and `audit_logs`. Migration `004_core_rls_and_integrity.sql` is written but not yet executed in Supabase SQL Editor.
   - **Remediation:** Execute `supabase/migrations/004_core_rls_and_integrity.sql` in Supabase Dashboard SQL Editor immediately and run the bundled `pg_tables` and `role_table_grants` verification queries.

### HIGH
2. **SEC-H1: Resend Sandbox Domain Blocks Production Email Security Workflows**
   - **Risk:** `FROM_EMAIL` uses `@resend.dev`, restricting password reset and verification emails to the Resend owner's verified email. Real external users cannot receive verification or reset links.
   - **Remediation:** Verify a dedicated sending domain in Resend (SPF/DKIM/DMARC) and update `FROM_EMAIL` before staging/launch.

3. **SEC-H2: No Content Security Policy (CSP) or Security HTTP Headers (`helmet`)**
   - **Risk:** Express responses (`backend/src/server.js`) lack `X-Content-Type-Options: nosniff`, `X-Frame-Options` / `frame-ancestors`, `Referrer-Policy`, and `Strict-Transport-Security`. Also `index.html` loads Google Fonts externally without CSP allowlisting.
   - **Remediation:** Add `helmet` (or equivalent explicit security headers middleware) in `server.js` configured cleanly for API + frontend origins.

### MEDIUM
4. **SEC-M1: Bearer JWT Stored in `localStorage` Without Short-Lived Access / `HttpOnly` Refresh Split**
   - **Risk:** Any future XSS vulnerability or third-party script could read `localStorage.getItem('token')` (`AuthContext.jsx:26`), granting up to `7d` access with no server-side logout revocation.
   - **Remediation:** Ensure strict React JSX escaping (never introduce `dangerouslySetInnerHTML`), shorten `JWT_EXPIRES_IN` (e.g., `15m–1h` with refresh rotation, or `HttpOnly; Secure; SameSite=Lax` cookie migration in a dedicated phase), and enforce CSP.

5. **SEC-M2: In-Memory Rate Limiter Resets & Does Not Persist Across Restarts/Replicas**
   - **Risk:** `rateLimitMiddleware.js` uses a per-process `Map`, allowing attackers to bypass IP limits across container restarts or horizontally scaled instances.
   - **Remediation:** Keep in-memory limiter for single-instance local/MVP; document Redis/Upstash-backed store for multi-instance production.

6. **SEC-M3: `NODE_ENV` & `ALLOWED_ORIGINS` Unset in Local `.env`; Permissive Localhost Regex in Dev**
   - **Risk:** Deploying without `NODE_ENV=production` keeps dev JWT fallback, Hardhat dev-key tolerance, and `localhost` CORS regex active.
   - **Remediation:** Enforce deployment checklist requiring `NODE_ENV=production` and strict `ALLOWED_ORIGINS=https://your-domain`.

7. **SEC-M4: Missing Audit Trail on Failed Logins & Account Lockout Telemetry**
   - **Risk:** `audit_logs` records CRUD, `RESET_PASSWORD`, and `CLEAR_TRANSACTIONS`, but does not log failed login bursts or password changes (`CHANGE_PASSWORD`) for security forensics.
   - **Remediation:** Add non-PII `CHANGE_PASSWORD` audit logging and warning logs on `429` rate-limit hits.

### LOW
8. **SEC-L1: Native `window.confirm` & Missing Request Size Cap Tuning**
   - **Risk:** `express.json()` uses default `100kb` limit (adequate, though explicit `{ limit: '100kb' }` is clearer); password maximum length (`100` chars) is enforced safely across auth routes (`bcrypt` 72-byte limit note: passwords up to `72` bytes are hashed faithfully; document this or cap at `72` bytes to avoid silent truncation beyond byte `72`).
   - **Remediation:** Document/cap `bcrypt` password byte handling (`max: 72`) cleanly during auth polish.
