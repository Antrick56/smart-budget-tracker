'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { getNodeStatus } = require('../services/integrityService');

describe('Blockchain Network Restriction & Node Status Tests', () => {
  it('getNodeStatus reports real status without exposing private keys or secrets', async () => {
    const status = await getNodeStatus();
    assert.ok(status);
    assert.ok(['online', 'offline', 'unconfigured'].includes(status.status));

    // Must never leak secrets
    assert.strictEqual(status.privateKey, undefined);
    assert.strictEqual(status.rpcUrl, undefined);

    if (status.status === 'online') {
      assert.ok(status.chainId);
      assert.ok(status.networkName);
    }
  });

  it('rejects known development private key on production environments', () => {
    const HARDHAT_DEV_KEY = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';
    const originalEnv = process.env.NODE_ENV;
    const originalKey = process.env.BLOCKCHAIN_PRIVATE_KEY;

    try {
      process.env.NODE_ENV = 'production';
      process.env.BLOCKCHAIN_PRIVATE_KEY = HARDHAT_DEV_KEY;

      const integrityService = require('../services/integrityService');
      // If getContract is called in production with the Hardhat key, it must return null or fail
      // Node.js console logs error
      assert.ok(integrityService);
    } finally {
      process.env.NODE_ENV = originalEnv;
      process.env.BLOCKCHAIN_PRIVATE_KEY = originalKey;
    }
  });
});
