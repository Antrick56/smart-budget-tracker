'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { generateToken, verifyToken, getJwtSecret, KNOWN_WEAK_SECRETS } = require('../utils/jwt');

describe('JWT Security & Authentication Tests', () => {
  it('generates a valid JWT for an integer user ID', () => {
    const token = generateToken(42);
    assert.ok(token);
    assert.strictEqual(typeof token, 'string');

    const decoded = verifyToken(token);
    assert.strictEqual(decoded.id, 42);
  });

  it('rejects generating token for invalid or missing user ID', () => {
    assert.throws(() => generateToken(null), /Invalid user ID/);
    assert.throws(() => generateToken('abc'), /Invalid user ID/);
    assert.throws(() => generateToken(-5), /Invalid user ID/);
  });

  it('verifies valid token and extracts claims accurately', () => {
    const token = generateToken(100);
    const decoded = verifyToken(token);
    assert.strictEqual(decoded.id, 100);
    assert.ok(decoded.exp);
    assert.ok(decoded.iat);
  });

  it('rejects tampered or forged tokens', () => {
    const validToken = generateToken(100);
    const forgedToken = validToken.slice(0, -6) + 'abcdef';
    assert.throws(() => verifyToken(forgedToken));
  });

  it('rejects expired tokens', () => {
    const secret = getJwtSecret();
    const expiredToken = jwt.sign({ id: 100 }, secret, { expiresIn: '-1s' });
    assert.throws(() => verifyToken(expiredToken), (err) => {
      return err.name === 'TokenExpiredError';
    });
  });

  it('rejects known weak demo secrets in production environment', () => {
    const originalEnv = process.env.NODE_ENV;
    const originalSecret = process.env.JWT_SECRET;

    try {
      process.env.NODE_ENV = 'production';

      for (const weakSecret of KNOWN_WEAK_SECRETS) {
        process.env.JWT_SECRET = weakSecret;
        assert.throws(
          () => getJwtSecret(),
          /Security Error/,
          `Expected weak secret "${weakSecret}" to be rejected in production`
        );
      }

      // Less than 32 chars in production
      process.env.JWT_SECRET = 'short-secret-under-32-chars';
      assert.throws(() => getJwtSecret(), /Security Error/);
    } finally {
      process.env.NODE_ENV = originalEnv;
      process.env.JWT_SECRET = originalSecret;
    }
  });
});
