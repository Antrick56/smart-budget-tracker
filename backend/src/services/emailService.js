'use strict';

/**
 * emailService.js
 * Wraps the Resend email provider for BudgetTracker.
 *
 * Required environment variables:
 *   RESEND_API_KEY  — API key from https://resend.com
 *   FROM_EMAIL      — Verified sender address, e.g. noreply@yourdomain.com
 *   APP_BASE_URL    — The frontend URL, e.g. https://budgettracker.app
 *
 * If RESEND_API_KEY is not set, email sending is skipped and a warning is logged.
 * This lets the rest of the app work in dev without crashing on email calls.
 */

const { Resend } = require('resend');

const apiKey = process.env.RESEND_API_KEY;
const resend = apiKey && apiKey.trim() ? new Resend(apiKey.trim()) : null;

if (!resend && process.env.NODE_ENV !== 'test') {
  console.warn(
    '[emailService] Warning: RESEND_API_KEY is not configured. Email verification delivery will be safely blocked until configured.'
  );
}

const FROM_EMAIL = process.env.FROM_EMAIL || 'BudgetTracker <onboarding@resend.dev>';

function getSafeBaseUrl() {
  const envUrl = process.env.APP_BASE_URL;
  if (!envUrl) return 'http://localhost:5173';

  try {
    const parsed = new URL(envUrl);
    if (['http:', 'https:'].includes(parsed.protocol)) {
      return parsed.origin;
    }
  } catch {
    console.warn('[emailService] Invalid APP_BASE_URL format; defaulting to http://localhost:5173');
  }
  return 'http://localhost:5173';
}

/**
 * Send a branded HTML email via Resend with bounded timeout.
 */
async function _sendBrandedEmail({ toEmail, subject, html, contextLabel }) {
  if (!resend) {
    const err = new Error(
      'Email service is not configured (missing RESEND_API_KEY).'
    );
    err.statusCode = 503;
    throw err;
  }

  let timeoutId = null;

  try {
    const sendPromise = resend.emails.send({
      from: FROM_EMAIL,
      to: [toEmail],
      subject,
      html,
    });

    const timeoutPromise = new Promise((_, reject) => {
      timeoutId = setTimeout(() => reject(new Error('Email provider connection timeout')), 5000);
    });

    const { error } = await Promise.race([sendPromise, timeoutPromise]);

    if (error) {
      console.error(`[emailService] Provider returned error on ${contextLabel}:`, error.message || error);
      const err = new Error('Email delivery failed. Please try again later.');
      err.statusCode = 502;
      throw err;
    }
  } catch (err) {
    if (err.statusCode) throw err;
    console.error(`[emailService] ${contextLabel} exception:`, err.message);
    const error = new Error(`Failed to deliver ${contextLabel}. Please try again later.`);
    error.statusCode = 502;
    throw error;
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
}

/**
 * Send an email verification link to a newly registered user.
 * @param {string} toEmail   - Recipient email address
 * @param {string} toName    - Recipient name (for greeting)
 * @param {string} rawToken  - The un-hashed verification token
 * @returns {Promise<void>}
 */
async function sendVerificationEmail(toEmail, toName, rawToken) {
  const baseUrl = getSafeBaseUrl();
  const verifyUrl = new URL('/verify-email', baseUrl);
  verifyUrl.searchParams.set('token', rawToken);

  await _sendBrandedEmail({
    toEmail,
    subject: 'Verify your BudgetTracker email address',
    html: buildVerificationEmailHtml(toName, verifyUrl.toString()),
    contextLabel: 'verification email',
  });
}

/**
 * Send a password reset link to an existing user.
 * @param {string} toEmail   - Recipient email address
 * @param {string} toName    - Recipient name (for greeting)
 * @param {string} rawToken  - The un-hashed reset token
 * @returns {Promise<void>}
 */
async function sendPasswordResetEmail(toEmail, toName, rawToken) {
  const baseUrl = getSafeBaseUrl();
  const resetUrl = new URL('/reset-password', baseUrl);
  resetUrl.searchParams.set('token', rawToken);

  await _sendBrandedEmail({
    toEmail,
    subject: 'Reset your BudgetTracker password',
    html: buildPasswordResetEmailHtml(toName, resetUrl.toString()),
    contextLabel: 'password reset email',
  });
}

/**
 * Build a branded HTML verification email.
 */
function buildVerificationEmailHtml(name, verifyUrl) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verify Your Email — BudgetTracker</title>
</head>
<body style="margin:0;padding:0;background:#08060D;font-family:'Segoe UI',system-ui,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#08060D;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background:#14101F;border:1px solid #2A2038;border-radius:24px;overflow:hidden;max-width:560px;">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#0D0915,#14101F);padding:32px 40px 24px;text-align:center;border-bottom:1px solid #2A2038;">
              <div style="display:inline-flex;align-items:center;gap:12px;">
                <span style="background:linear-gradient(135deg,#8B5CF6,#DB2777);border-radius:14px;width:40px;height:40px;display:inline-block;text-align:center;line-height:40px;font-size:20px;font-weight:900;color:white;">₹</span>
                <span style="font-size:18px;font-weight:800;color:#F8FAFC;letter-spacing:-0.5px;">BudgetTracker</span>
              </div>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:40px 40px 32px;">
              <h1 style="margin:0 0 12px;font-size:22px;font-weight:800;color:#F8FAFC;letter-spacing:-0.5px;">Verify Your Email Address</h1>
              <p style="margin:0 0 8px;font-size:14px;color:#A1A1AA;line-height:1.6;">Hi ${escapeHtml(name)},</p>
              <p style="margin:0 0 28px;font-size:14px;color:#A1A1AA;line-height:1.6;">
                Thanks for creating your BudgetTracker account. To activate your account and start managing your finances, please verify your email address by clicking the button below.
              </p>
              <div style="text-align:center;margin:0 0 28px;">
                <a href="${verifyUrl}"
                   style="display:inline-block;background:linear-gradient(135deg,#8B5CF6,#DB2777);color:#fff;font-size:14px;font-weight:700;padding:14px 32px;border-radius:14px;text-decoration:none;letter-spacing:0.3px;">
                  Verify Email Address
                </a>
              </div>
              <p style="margin:0 0 8px;font-size:12px;color:#71717A;line-height:1.6;">
                This link will expire in <strong style="color:#A1A1AA;">24 hours</strong>. If you didn't create an account, you can safely ignore this email.
              </p>
              <p style="margin:0;font-size:11px;color:#3D2F52;word-break:break-all;">
                Or copy this URL: ${verifyUrl}
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:20px 40px;border-top:1px solid #2A2038;text-align:center;">
              <p style="margin:0;font-size:11px;color:#3D2F52;">
                BudgetTracker — Cryptographic Financial Management System
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildPasswordResetEmailHtml(name, resetUrl) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset Your Password — BudgetTracker</title>
</head>
<body style="margin:0;padding:0;background:#08060D;font-family:'Segoe UI',system-ui,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#08060D;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background:#14101F;border:1px solid #2A2038;border-radius:24px;overflow:hidden;max-width:560px;">
          <tr>
            <td style="background:linear-gradient(135deg,#0D0915,#14101F);padding:32px 40px 24px;text-align:center;border-bottom:1px solid #2A2038;">
              <div style="display:inline-flex;align-items:center;gap:12px;">
                <span style="background:linear-gradient(135deg,#8B5CF6,#DB2777);border-radius:14px;width:40px;height:40px;display:inline-block;text-align:center;line-height:40px;font-size:20px;font-weight:900;color:white;">₹</span>
                <span style="font-size:18px;font-weight:800;color:#F8FAFC;letter-spacing:-0.5px;">BudgetTracker</span>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:40px 40px 32px;">
              <h1 style="margin:0 0 12px;font-size:22px;font-weight:800;color:#F8FAFC;letter-spacing:-0.5px;">Reset Your Password</h1>
              <p style="margin:0 0 8px;font-size:14px;color:#A1A1AA;line-height:1.6;">Hi ${escapeHtml(name)},</p>
              <p style="margin:0 0 28px;font-size:14px;color:#A1A1AA;line-height:1.6;">
                We received a request to reset your BudgetTracker password. Click the button below to choose a new password.
              </p>
              <div style="text-align:center;margin:0 0 28px;">
                <a href="${resetUrl}"
                   style="display:inline-block;background:linear-gradient(135deg,#8B5CF6,#DB2777);color:#fff;font-size:14px;font-weight:700;padding:14px 32px;border-radius:14px;text-decoration:none;letter-spacing:0.3px;">
                  Reset Password
                </a>
              </div>
              <p style="margin:0 0 8px;font-size:12px;color:#71717A;line-height:1.6;">
                This link will expire in <strong style="color:#A1A1AA;">30 minutes</strong> and can only be used once. If you didn't request a password reset, you can safely ignore this email.
              </p>
              <p style="margin:0;font-size:11px;color:#3D2F52;word-break:break-all;">
                Or copy this URL: ${resetUrl}
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 40px;border-top:1px solid #2A2038;text-align:center;">
              <p style="margin:0;font-size:11px;color:#3D2F52;">
                BudgetTracker — Cryptographic Financial Management System
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

module.exports = { sendVerificationEmail, sendPasswordResetEmail };
