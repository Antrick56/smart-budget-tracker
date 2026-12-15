# Deployment Guide — BudgetTracker Fintech Suite

This guide covers preparing and deploying the **Smart Budget Tracker** frontend, Express API backend, and Supabase PostgreSQL database safely for staging or production environments.

---

## 1. Pre-Deployment Checklist

1. **Supabase Schema & RLS**:
   - Confirm `supabase/schema.sql` is applied on fresh projects.
   - On existing projects, execute `supabase/migrations/004_core_rls_and_integrity.sql` in the Supabase SQL Editor so RLS is enabled and `anon`/`authenticated` roles are revoked across all 9 `public.*` tables (`users`, `email_verification_tokens`, `password_reset_tokens`, `categories`, `transactions`, `budgets`, `goals`, `blockchain_records`, `audit_logs`).
2. **Database Backup**:
   - Enable automated backups in Supabase or take an external PostgreSQL logical backup (`pg_dump -Fc`) stored securely outside source control.
3. **Production Secrets**:
   - Generate a cryptographically random `JWT_SECRET` (minimum 32 characters; never reuse development placeholders).
   - Set `NODE_ENV=production` on the backend.
   - Verify Resend sender domain (`FROM_EMAIL`) for external recipients; `onboarding@resend.dev` only delivers to the Resend account owner.

---

## 2. Backend Deployment (Node.js / Express)

### Required Environment Variables

| Variable | Required | Production Notes |
| :--- | :--- | :--- |
| `PORT` | Optional | Defaults to `5000` (or platform-assigned port) |
| `NODE_ENV` | Yes | Must be `production` (disables localhost wildcard CORS & enforces non-dev JWT/private-key guards) |
| `SUPABASE_URL` | Yes | Project REST URL (`https://<ref>.supabase.co`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-side only; never expose to frontend bundles or logs |
| `JWT_SECRET` | Yes | High-entropy random secret (`>= 32` characters) |
| `JWT_EXPIRES_IN` | Optional | Recommended `7d` (or shorter depending on policy) |
| `RESEND_API_KEY` | Yes | Valid Resend API key for signup verification & password resets |
| `FROM_EMAIL` | Yes | Domain-verified sender email address in Resend |
| `APP_BASE_URL` | Yes | Canonical public URL of the deployed frontend (e.g. `https://app.example.com`) |
| `ALLOWED_ORIGINS` | Yes | Comma-separated list of allowed frontend origins for CORS (e.g. `https://app.example.com`) |

### Optional Blockchain Environment Variables

| Variable | Notes |
| :--- | :--- |
| `BLOCKCHAIN_RPC_URL` | External EVM RPC endpoint if on-chain anchoring is enabled in production |
| `BLOCKCHAIN_CONTRACT_ADDRESS` | Deployed `TransactionIntegrity` contract address |
| `BLOCKCHAIN_PRIVATE_KEY` | Dedicated funded signer key (Hardhat default #0 key is automatically rejected in production) |

Start command:

```bash
cd backend
npm ci --omit=dev
npm start
```

Verify deployment health via `GET /api/health` (expected `HTTP 200` with `"database": "connected"`).

---

## 3. Frontend Deployment (Vite Static Bundle)

### Frontend Environment Variable

Configure the backend API origin if frontend and backend are hosted on separate domains (if served behind a single reverse proxy on `/api`, the default `/api` base URL works out of the box):

```env
VITE_API_URL=https://api.example.com/api
```

Build the production bundle:

```bash
cd frontend
npm ci
npm run build
```

Serve the generated `frontend/dist/` directory via CDN or static hosting (Vercel, Netlify, Cloudflare Pages, or Nginx) with SPA fallback rewriting all non-asset routes to `/index.html`.

---

## 4. Post-Deploy Verification

1. `GET /api/health` returns `200 OK` with hardened headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Cross-Origin-Resource-Policy`).
2. `GET /api/transactions` without `Authorization` header returns `401`.
3. Cross-origin request from an unauthorized origin is rejected by CORS (`403`).
4. Signup sends a verification email to a real recipient and `/verify-email?token=...` activates login access.
5. Forgot-password email link opens `/reset-password?token=...` without auto-redirecting to `/login`.
6. Responsive layout check across `390px`, `768px`, `1024px`, and `1440px` confirms clean rendering and keyboard-accessible modals.
