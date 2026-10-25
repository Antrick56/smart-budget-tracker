const crypto = require('crypto');

/**
 * Create a SHA-256 hash of the given data string.
 * Used by the optional blockchain audit layer.
 */
function sha256(data) {
  return crypto.createHash('sha256').update(data, 'utf8').digest('hex');
}

module.exports = { sha256 };
