const { verifyToken } = require('../utils/jwt');

/**
 * Express middleware that extracts and verifies a Bearer JWT from the
 * Authorization header.  On success it sets req.user = { id }.
 */
function authMiddleware(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please provide a valid token.',
    });
  }

  const token = header.split(' ')[1];

  try {
    const decoded = verifyToken(token);
    req.user = { id: decoded.id };
    next();
  } catch (err) {
    const message =
      err.name === 'TokenExpiredError'
        ? 'Token expired. Please log in again.'
        : 'Invalid token.';
    return res.status(401).json({ success: false, message });
  }
}

module.exports = { authMiddleware };
