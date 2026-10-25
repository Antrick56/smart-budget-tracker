'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const authService = require('../services/authService');
const emailService = require('../services/emailService');

describe('Email Verification & Auth Hardening Tests', () => {
  it('sendVerificationEmail throws HTTP 503 when RESEND_API_KEY is not configured', async () => {
    // If RESEND_API_KEY is not set or empty, emailService must fail safely
    if (!process.env.RESEND_API_KEY) {
      await assert.rejects(
        () => emailService.sendVerificationEmail('test@example.com', 'Test User', 'abc123token'),
        (err) => err.statusCode === 503
      );
    }
  });

  it('verifyEmail rejects missing or empty tokens with HTTP 400', async () => {
    const invalidTokens = ['', null, undefined, '    '];
    for (const token of invalidTokens) {
      await assert.rejects(
        () => authService.verifyEmail(token),
        (err) => err.statusCode === 400
      );
    }
  });

  it('verifyEmail rejects malformed or short tokens with HTTP 400', async () => {
    const malformedTokens = ['abc', '12345', 'not-a-valid-hex-token!', 'short'];
    for (const token of malformedTokens) {
      await assert.rejects(
        () => authService.verifyEmail(token),
        (err) => err.statusCode === 400
      );
    }
  });

  it('resendVerification does not leak user existence (enumeration prevention)', async () => {
    // Even if an email does not exist in the database, it returns a generic message
    const res = await authService.resendVerification({ email: 'nonexistent_random_user_12345@test.com' });
    assert.ok(res.message);
    assert.match(res.message, /If that email is registered and unverified, a new link has been sent/);
  });

  it('changePassword enforces minimum length and difference from current password', async () => {
    await assert.rejects(
      () => authService.changePassword(1, { currentPassword: '', newPassword: 'abc' }),
      (err) => err.statusCode === 400
    );

    await assert.rejects(
      () => authService.changePassword(1, { currentPassword: 'password123', newPassword: 'short' }),
      (err) => err.statusCode === 400
    );

    await assert.rejects(
      () => authService.changePassword(1, { currentPassword: 'password123', newPassword: 'password123' }),
      (err) => err.statusCode === 400 && err.message.includes('must be different')
    );
  });
});
