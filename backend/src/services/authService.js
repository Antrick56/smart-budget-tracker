'use strict';

const bcrypt = require('bcrypt');
const crypto = require('crypto');
const { supabase } = require('../config/supabase');
const { generateToken } = require('../utils/jwt');
const { sendVerificationEmail } = require('./emailService');

const SALT_ROUNDS = 10;
// Verification token expiry: 24 hours
const TOKEN_EXPIRY_MS = 24 * 60 * 60 * 1000;
// Resend rate limit: max 1 resend per 5 minutes
const RESEND_COOLDOWN_MS = 5 * 60 * 1000;

/**
 * Register a new user.
 * Creates account in unverified state, sends verification email.
 * Returns { user, verification_required: true } — no JWT until verified.
 */
async function signup({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  // Duplicate email check - select id only to avoid crashing if is_email_verified column does not exist
  const { data: existing, error: findErr } = await supabase
    .from('users')
    .select('id')
    .eq('email', normalizedEmail)
    .maybeSingle();

  if (findErr) throw findErr;

  if (existing) {
    // Try to see if this user is unverified (if column exists)
    try {
      const { data: verifiedCheck } = await supabase
        .from('users')
        .select('is_email_verified')
        .eq('id', existing.id)
        .maybeSingle();

      if (verifiedCheck && verifiedCheck.is_email_verified === false) {
        await _issueAndSendToken(existing.id, normalizedEmail, name);
        const err = new Error(
          'This email is already registered but not yet verified. A new verification link has been sent.'
        );
        err.statusCode = 409;
        err.verification_pending = true;
        throw err;
      }
    } catch (e) {
      if (e.verification_pending) throw e;
      // If column check failed, treat as standard duplicate
    }

    const err = new Error('Email already registered.');
    err.statusCode = 409;
    throw err;
  }

  const hash = await bcrypt.hash(password, SALT_ROUNDS);

  // Try inserting with is_email_verified: false; if column doesn't exist yet, fall back without it
  let user;
  let hasVerificationColumn = true;
  const insertWithVerif = await supabase
    .from('users')
    .insert({ name, email: normalizedEmail, password: hash, is_email_verified: false })
    .select('id, name, email, created_at')
    .single();

  if (insertWithVerif.error) {
    if (insertWithVerif.error.code === '42703' || insertWithVerif.error.message?.includes('is_email_verified')) {
      hasVerificationColumn = false;
      const fallbackInsert = await supabase
        .from('users')
        .insert({ name, email: normalizedEmail, password: hash })
        .select('id, name, email, created_at')
        .single();
      if (fallbackInsert.error) throw fallbackInsert.error;
      user = fallbackInsert.data;
    } else {
      throw insertWithVerif.error;
    }
  } else {
    user = insertWithVerif.data;
  }

  // If column doesn't exist yet, return JWT directly so app functions before migration
  if (!hasVerificationColumn) {
    const token = generateToken(user.id);
    return { user, token, verification_required: false };
  }

  // Issue token and send email (fire-and-forget on delivery error so account is still created)
  try {
    await _issueAndSendToken(user.id, normalizedEmail, name);
  } catch (emailErr) {
    console.error('[authService] Email token issue failed:', emailErr.message);
    // If token table doesn't exist yet, fall back to returning token directly
    if (emailErr.code === 'PGRST205' || emailErr.message?.includes('email_verification_tokens')) {
      const token = generateToken(user.id);
      return { user, token, verification_required: false };
    }
  }

  return { user, verification_required: true };
}

/**
 * Authenticate an existing user.
 * Blocks login if email is not verified.
 */
async function login({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  let userQuery = await supabase
    .from('users')
    .select('id, name, email, password, is_email_verified, created_at')
    .eq('email', normalizedEmail)
    .maybeSingle();

  if (userQuery.error && (userQuery.error.code === '42703' || userQuery.error.message?.includes('is_email_verified'))) {
    userQuery = await supabase
      .from('users')
      .select('id, name, email, password, created_at')
      .eq('email', normalizedEmail)
      .maybeSingle();
  }

  if (userQuery.error) throw userQuery.error;
  const user = userQuery.data;

  if (!user) {
    const err = new Error('Invalid email or password.');
    err.statusCode = 401;
    throw err;
  }

  const match = await bcrypt.compare(password, user.password);
  if (!match) {
    const err = new Error('Invalid email or password.');
    err.statusCode = 401;
    throw err;
  }

  // Enforce email verification
  // NOTE: is_email_verified may be null on legacy rows (column not yet migrated).
  // Treat null as verified to avoid locking out existing users.
  if (user.is_email_verified === false) {
    const err = new Error(
      'Your email address has not been verified. Please check your inbox for a verification link.'
    );
    err.statusCode = 403;
    err.code = 'EMAIL_NOT_VERIFIED';
    throw err;
  }

  const token = generateToken(user.id);

  // Strip password hash before returning
  const { password: _pw, is_email_verified: _v, ...safeUser } = user;

  return { user: safeUser, token };
}

/**
 * Verify an email using the raw token from the link.
 * Returns { already_verified: bool, message: string }
 */
async function verifyEmail(rawToken) {
  if (!rawToken) {
    const err = new Error('Verification token is required.');
    err.statusCode = 400;
    throw err;
  }

  const tokenHash = _hashToken(rawToken);

  const { data: record, error: findErr } = await supabase
    .from('email_verification_tokens')
    .select('id, user_id, expires_at, used_at')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  if (findErr) {
    if (findErr.code === 'PGRST205' || findErr.message?.includes('email_verification_tokens')) {
      const err = new Error('Email verification service is not yet configured in database. Please run migrations.');
      err.statusCode = 503;
      throw err;
    }
    throw findErr;
  }

  if (!record) {
    const err = new Error('This verification link is invalid.');
    err.statusCode = 400;
    throw err;
  }

  if (record.used_at) {
    // Already used — check if user is now verified
    const { data: user } = await supabase
      .from('users')
      .select('is_email_verified')
      .eq('id', record.user_id)
      .maybeSingle();

    if (user?.is_email_verified) {
      return { already_verified: true, message: 'Your email is already verified. Please sign in.' };
    }

    const err = new Error('This verification link has already been used.');
    err.statusCode = 400;
    throw err;
  }

  if (new Date(record.expires_at) < new Date()) {
    const err = new Error('This verification link has expired. Please request a new one.');
    err.statusCode = 400;
    err.code = 'TOKEN_EXPIRED';
    throw err;
  }

  // Mark token used and verify user — in sequence
  await supabase
    .from('email_verification_tokens')
    .update({ used_at: new Date().toISOString() })
    .eq('id', record.id);

  const { error: updateErr } = await supabase
    .from('users')
    .update({ is_email_verified: true })
    .eq('id', record.user_id);

  if (updateErr) throw updateErr;

  return { already_verified: false, message: 'Email verified successfully. You can now sign in.' };
}

/**
 * Resend a verification email for an existing unverified account.
 * Rate-limited: max 1 resend per 5 minutes.
 */
async function resendVerification({ email }) {
  const normalizedEmail = email.trim().toLowerCase();

  let userQuery = await supabase
    .from('users')
    .select('id, name, email, is_email_verified')
    .eq('email', normalizedEmail)
    .maybeSingle();

  if (userQuery.error && (userQuery.error.code === '42703' || userQuery.error.message?.includes('is_email_verified'))) {
    userQuery = await supabase
      .from('users')
      .select('id, name, email')
      .eq('email', normalizedEmail)
      .maybeSingle();
  }

  if (userQuery.error) throw userQuery.error;
  const user = userQuery.data;

  // Security: always return success even if the email doesn't exist
  // to prevent enumeration attacks
  if (!user || user.is_email_verified !== false) {
    return { message: 'If that email is registered and unverified, a new link has been sent.' };
  }

  // Check cooldown: look for most recent unused token
  const { data: recent } = await supabase
    .from('email_verification_tokens')
    .select('created_at')
    .eq('user_id', user.id)
    .is('used_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (recent) {
    const age = Date.now() - new Date(recent.created_at).getTime();
    if (age < RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((RESEND_COOLDOWN_MS - age) / 1000);
      const err = new Error(`Please wait ${waitSec} seconds before requesting another email.`);
      err.statusCode = 429;
      throw err;
    }
  }

  try {
    await _issueAndSendToken(user.id, user.email, user.name);
  } catch (emailErr) {
    console.error('[authService] Email delivery failed during resend:', emailErr.message);
    const err = new Error('Failed to send verification email. Please try again later.');
    err.statusCode = 502;
    throw err;
  }

  return { message: 'If that email is registered and unverified, a new link has been sent.' };
}

/**
 * Get user profile by id (no password).
 */
async function getProfile(userId) {
  let query = await supabase
    .from('users')
    .select('id, name, email, is_email_verified, created_at')
    .eq('id', userId)
    .maybeSingle();

  if (query.error && (query.error.code === '42703' || query.error.message?.includes('is_email_verified'))) {
    query = await supabase
      .from('users')
      .select('id, name, email, created_at')
      .eq('id', userId)
      .maybeSingle();
  }

  if (query.error) throw query.error;

  if (!query.data) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }

  return query.data;
}

/**
 * Update user profile (permitted field: name).
 */
async function updateProfile(userId, { name }) {
  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    const err = new Error('Name is required and cannot be empty.');
    err.statusCode = 400;
    throw err;
  }

  const trimmedName = name.trim();
  if (trimmedName.length > 100) {
    const err = new Error('Name cannot exceed 100 characters.');
    err.statusCode = 400;
    throw err;
  }

  const { data: updated, error } = await supabase
    .from('users')
    .update({ name: trimmedName })
    .eq('id', userId)
    .select('id, name, email, created_at')
    .single();

  if (error) throw error;
  return updated;
}

/**
 * Secure password change.
 */
async function changePassword(userId, { currentPassword, newPassword }) {
  if (!currentPassword) {
    const err = new Error('Current password is required.');
    err.statusCode = 400;
    throw err;
  }

  if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
    const err = new Error('New password must be at least 6 characters long.');
    err.statusCode = 400;
    throw err;
  }

  if (newPassword.length > 100) {
    const err = new Error('New password cannot exceed 100 characters.');
    err.statusCode = 400;
    throw err;
  }

  if (currentPassword === newPassword) {
    const err = new Error('New password must be different from current password.');
    err.statusCode = 400;
    throw err;
  }

  // Fetch current user with password hash
  const { data: user, error: findErr } = await supabase
    .from('users')
    .select('id, password')
    .eq('id', userId)
    .maybeSingle();

  if (findErr) throw findErr;
  if (!user) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }

  const match = await bcrypt.compare(currentPassword, user.password);
  if (!match) {
    const err = new Error('Current password is incorrect.');
    err.statusCode = 400;
    throw err;
  }

  const newHash = await bcrypt.hash(newPassword, SALT_ROUNDS);

  const { error: updateErr } = await supabase
    .from('users')
    .update({ password: newHash })
    .eq('id', userId);

  if (updateErr) throw updateErr;

  return { message: 'Password updated successfully.' };
}

/**
 * Safe complete data export for authenticated user.
 */
async function exportAllUserData(userId) {
  const profile = await getProfile(userId);

  const [catsRes, txsRes, budgetsRes, goalsRes] = await Promise.all([
    supabase.from('categories').select('id, name, type, created_at').eq('user_id', userId).order('name', { ascending: true }),
    supabase.from('transactions').select('id, category_id, amount, type, note, date, created_at, categories(name)').eq('user_id', userId).order('date', { ascending: false }),
    supabase.from('budgets').select('id, category_id, month, year, limit_amount, created_at, categories(name)').eq('user_id', userId).order('year', { ascending: false }),
    supabase.from('goals').select('id, name, target_amount, current_amount, target_date, created_at').eq('user_id', userId).order('created_at', { ascending: true }),
  ]);

  if (catsRes.error) throw catsRes.error;
  if (txsRes.error) throw txsRes.error;
  if (budgetsRes.error) throw budgetsRes.error;
  if (goalsRes.error) throw goalsRes.error;

  return {
    exported_at: new Date().toISOString(),
    profile,
    categories: catsRes.data || [],
    transactions: (txsRes.data || []).map((t) => ({
      id: t.id,
      category: t.categories?.name || 'Uncategorized',
      type: t.type,
      amount: parseFloat(t.amount),
      date: t.date,
      note: t.note || '',
      created_at: t.created_at,
    })),
    budgets: (budgetsRes.data || []).map((b) => ({
      id: b.id,
      category: b.categories?.name || 'Uncategorized',
      month: b.month,
      year: b.year,
      limit_amount: parseFloat(b.limit_amount),
      created_at: b.created_at,
    })),
    goals: (goalsRes.data || []).map((g) => ({
      id: g.id,
      name: g.name,
      target_amount: parseFloat(g.target_amount),
      current_amount: parseFloat(g.current_amount),
      target_date: g.target_date,
      created_at: g.created_at,
    })),
  };
}

/* ── Helpers ──────────────────────────────────────────────────── */

/** Create a new token record and send the verification email. */
async function _issueAndSendToken(userId, email, name) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = _hashToken(rawToken);
  const expiresAt = new Date(Date.now() + TOKEN_EXPIRY_MS).toISOString();

  // Invalidate any existing unused tokens for this user
  await supabase
    .from('email_verification_tokens')
    .update({ used_at: new Date().toISOString() })
    .eq('user_id', userId)
    .is('used_at', null);

  const { error: insertErr } = await supabase
    .from('email_verification_tokens')
    .insert({ user_id: userId, token_hash: tokenHash, expires_at: expiresAt });

  if (insertErr) throw insertErr;

  await sendVerificationEmail(email, name, rawToken);
}

/** SHA-256 hash of the raw token. */
function _hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

module.exports = {
  signup,
  login,
  verifyEmail,
  resendVerification,
  getProfile,
  updateProfile,
  changePassword,
  exportAllUserData,
};
