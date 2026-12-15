import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import api, { shouldRedirectToLoginOnUnauthorized } from '../axios.js';

function createMocks(initialPath) {
  const storage = new Map([
    ['token', 'stale-jwt-token'],
    ['user', JSON.stringify({ id: 4, email: 'user@example.com' })],
  ]);

  const removedKeys = [];
  globalThis.localStorage = {
    getItem: (k) => storage.get(k) ?? null,
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: (k) => {
      removedKeys.push(k);
      storage.delete(k);
    },
  };

  globalThis.window = {
    location: {
      pathname: initialPath,
      href: `http://localhost:5173${initialPath}`,
    },
  };

  return { storage, removedKeys };
}

describe('Axios 401 Redirect Interceptor Regression Tests', () => {
  const errorHandler = api.interceptors.response.handlers[0].rejected;

  it('does not redirect on 401 for public auth, verification, and password reset routes', async () => {
    const exemptRoutes = [
      '/',
      '/login',
      '/signup',
      '/forgot-password',
      '/reset-password',
      '/verify-email',
    ];

    for (const route of exemptRoutes) {
      assert.strictEqual(
        shouldRedirectToLoginOnUnauthorized(route),
        false,
        `Expected ${route} to skip redirect`
      );

      const { storage, removedKeys } = createMocks(route);
      await assert.rejects(
        () => errorHandler({ response: { status: 401 } }),
        (err) => err?.response?.status === 401
      );

      assert.deepStrictEqual(removedKeys.sort(), ['token', 'user']);
      assert.strictEqual(storage.get('token'), undefined);
      assert.strictEqual(
        globalThis.window.location.href,
        `http://localhost:5173${route}`,
        `Expected ${route} not to redirect to /login`
      );
    }
  });

  it('clears auth and redirects to /login on 401 for protected routes', async () => {
    const protectedRoutes = [
      '/dashboard',
      '/transactions',
      '/categories',
      '/budgets',
      '/goals',
      '/reports',
      '/settings',
    ];

    for (const route of protectedRoutes) {
      assert.strictEqual(
        shouldRedirectToLoginOnUnauthorized(route),
        true,
        `Expected ${route} to allow redirect`
      );

      const { storage, removedKeys } = createMocks(route);
      await assert.rejects(
        () => errorHandler({ response: { status: 401 } }),
        (err) => err?.response?.status === 401
      );

      assert.deepStrictEqual(removedKeys.sort(), ['token', 'user']);
      assert.strictEqual(storage.get('token'), undefined);
      assert.strictEqual(globalThis.window.location.href, '/login');
    }
  });

  it('preserves auth and does not redirect for non-401 errors', async () => {
    const { storage, removedKeys } = createMocks('/dashboard');
    await assert.rejects(
      () => errorHandler({ response: { status: 500 } }),
      (err) => err?.response?.status === 500
    );

    assert.strictEqual(removedKeys.length, 0);
    assert.strictEqual(storage.get('token'), 'stale-jwt-token');
    assert.strictEqual(globalThis.window.location.href, 'http://localhost:5173/dashboard');
  });
});
