const jwt = require('jsonwebtoken');

const KNOWN_WEAK_SECRETS = [
  'your-super-secret-jwt-key',
  'super-secret-jwt-key-change-in-production',
  'secret',
  'jwtsecret',
  'changeme',
  'demo-secret',
  'supersecret',
  '12345678',
  'password',
];

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  const isProd = process.env.NODE_ENV === 'production';

  if (!secret || secret.trim().length === 0) {
    if (isProd) {
      throw new Error('Security Error: JWT_SECRET environment variable is mandatory in production.');
    }
    return 'dev-jwt-secret-not-for-production-only-for-local-testing';
  }

  const trimmed = secret.trim();

  if (isProd) {
    if (KNOWN_WEAK_SECRETS.includes(trimmed.toLowerCase()) || trimmed.length < 32) {
      throw new Error(
        'Security Error: JWT_SECRET must be a cryptographically strong secret of at least 32 characters in production.'
      );
    }
  }

  return trimmed;
}

/**
 * Generate a signed JWT containing the validated user id.
 */
function generateToken(userId) {
  const id = parseInt(userId, 10);
  if (isNaN(id) || id <= 0) {
    throw new Error('Invalid user ID for token generation.');
  }

  return jwt.sign({ id }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    algorithm: 'HS256',
  });
}

/**
 * Verify and decode a JWT. Checks signature, expiration, algorithm, and claims.
 */
function verifyToken(token) {
  if (!token || typeof token !== 'string') {
    throw new Error('Token must be a non-empty string.');
  }

  const decoded = jwt.verify(token, getJwtSecret(), {
    algorithms: ['HS256'],
  });

  if (!decoded || typeof decoded !== 'object' || !decoded.id || isNaN(parseInt(decoded.id, 10))) {
    throw new Error('Invalid token claims structure.');
  }

  return decoded;
}

module.exports = { generateToken, verifyToken, getJwtSecret, KNOWN_WEAK_SECRETS };
