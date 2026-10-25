// Centralized error handler. Every route should call next(err) on failure
// instead of sending its own 500 response, so error formatting stays consistent
// across the whole API (see master prompt section 21).
function errorMiddleware(err, req, res, next) {
  console.error(err.stack || err);

  const statusCode = err.statusCode || 500;
  const message = err.statusCode ? err.message : 'Internal server error';

  res.status(statusCode).json({
    success: false,
    message,
  });
}

// 404 handler for routes that don't exist at all.
function notFoundMiddleware(req, res) {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

module.exports = { errorMiddleware, notFoundMiddleware };
