# Forgot Password & Reset Password — Migration & API Documentation

---

## 1. Database Migration Execution (`003_password_reset.sql`)

Run [supabase/migrations/003_password_reset.sql](file:///d:/smart-budget-tracker/supabase/migrations/003_password_reset.sql) in your Supabase project before using password reset in production or staging:

1. Open your **Supabase Dashboard** -> select your project (`dtdwcdpcgblqigpuhwje`).
2. Navigate to **SQL Editor** -> **New query**.
3. Copy and paste the full contents of `supabase/migrations/003_password_reset.sql` and click **Run**.
4. Verify table creation and Row Level Security:
   ```sql
   SELECT tablename, rowsecurity
   FROM pg_tables
   WHERE schemaname = 'public' AND tablename = 'password_reset_tokens';
   ```
   Expected result: `rowsecurity = true`.

### Security Guarantees of `public.password_reset_tokens`
- Stores **only** `token_hash` (SHA-256 hex), never raw reset tokens.
- Default token expiry enforced by backend (`30` minutes); single-use enforced atomically via `used_at IS NULL`.
- `ENABLE ROW LEVEL SECURITY` blocks `anon` and `authenticated` PostgREST clients; `GRANT SELECT, INSERT, UPDATE, DELETE` is restricted solely to `service_role`.

---

## 2. Backend API Endpoints

### A. `POST /api/auth/forgot-password` (Public)
Requests a password reset link. Generates a 32-byte cryptographically random token, stores its SHA-256 hash with a 30-minute expiry, invalidates prior unused reset tokens for that user, and dispatches a reset email (`${APP_BASE_URL}/reset-password?token=...`).

- **Authentication:** None (Public)
- **Rate Limit:** `5` requests per `15` minutes per IP (`HTTP 429` with `Retry-After`)
- **Request Body:**
  ```json
  {
    "email": "user@example.com"
  }
  ```
- **Responses:**
  - `200 OK` (Generic anti-enumeration response regardless of whether the email exists):
    ```json
    {
      "success": true,
      "message": "If an account with that email exists, a password reset link has been sent."
    }
    ```
  - `400 Bad Request` — Invalid or missing email format.
  - `429 Too Many Requests` — Rate limit exceeded.
  - `502 / 503` — Email delivery provider failure or missing Resend/database table configuration.

---

### B. `POST /api/auth/reset-password` (Public)
Validates a single-use, unexpired reset token and updates the user's `bcrypt` password hash (`10` salt rounds) without altering `is_email_verified`.

- **Authentication:** None (Public, authorized via single-use token)
- **Rate Limit:** `10` requests per `15` minutes per IP (`HTTP 429`)
- **Request Body:**
  ```json
  {
    "token": "<64-char-hex-token>",
    "newPassword": "NewSecurePassword123"
  }
  ```
  - `newPassword`: `6–100` characters.
- **Responses:**
  - `200 OK`:
    ```json
    {
      "success": true,
      "message": "Password reset successfully. You can now sign in with your new password."
    }
    ```
  - `400 Bad Request` — Missing/malformed token, invalid token, already used token, expired token (`TOKEN_EXPIRED`), or password validation error.
  - `429 Too Many Requests` — Rate limit exceeded.
  - `503 Service Unavailable` — `password_reset_tokens` migration not yet applied.

---

## 3. Frontend Routes

- `/forgot-password` ([ForgotPasswordPage.jsx](file:///d:/smart-budget-tracker/frontend/src/pages/ForgotPasswordPage.jsx)) — Public route linked from `LoginPage.jsx` (`Forgot password?`).
- `/reset-password?token=...` ([ResetPasswordPage.jsx](file:///d:/smart-budget-tracker/frontend/src/pages/ResetPasswordPage.jsx)) — Public route validating password confirmation (`6–100` chars) before calling `POST /api/auth/reset-password`.
