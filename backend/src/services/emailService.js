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

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const FROM_EMAIL = process.env.FROM_EMAIL || 'BudgetTracker <onboarding@resend.dev>';
const APP_BASE_URL = (process.env.APP_BASE_URL || 'http://localhost:5173').replace(/\/$/, '');

/**
 * Send an email verification link to a newly registered user.
 * @param {string} toEmail   - Recipient email address
 * @param {string} toName    - Recipient name (for greeting)
 * @param {string} rawToken  - The un-hashed verification token
 * @returns {Promise<void>}
 */
async function sendVerificationEmail(toEmail, toName, rawToken) {
  if (!resend) {
    console.warn(
      '[emailService] RESEND_API_KEY not set — skipping verification email for:',
      toEmail
    );
    return;
  }

  const verifyUrl = `${APP_BASE_URL}/verify-email?token=${encodeURIComponent(rawToken)}`;

  const { error } = await resend.emails.send({
    from: FROM_EMAIL,
    to: [toEmail],
    subject: 'Verify your BudgetTracker email address',
    html: buildVerificationEmailHtml(toName, verifyUrl),
  });

  if (error) {
    console.error('[emailService] Failed to send verification email:', error);
    // Don't throw — caller decides whether to surface this
    throw new Error('Email delivery failed. Please try again later.');
  }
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

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

module.exports = { sendVerificationEmail };
