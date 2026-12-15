const express = require('express');
const authController = require('../controllers/authController');
const { authMiddleware } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validationMiddleware');
const { rateLimit } = require('../middleware/rateLimitMiddleware');

const router = express.Router();

// Sensitive endpoint rate limiters
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // 20 requests per window
  message: 'Too many authentication attempts. Please try again after 15 minutes.',
});

const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many password change attempts. Please try again after 15 minutes.',
});

const verifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many verification attempts. Please try again after 15 minutes.',
});

const resendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many verification resend attempts. Please wait 15 minutes before requesting another email.',
});

const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many password reset requests. Please wait 15 minutes before trying again.',
});

const resetPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many password reset attempts. Please try again after 15 minutes.',
});

// POST /api/auth/signup
router.post(
  '/signup',
  authLimiter,
  validate({
    name:     { required: true, type: 'string', min: 1, max: 100 },
    email:    { required: true, type: 'string', email: true, max: 255 },
    password: { required: true, type: 'string', min: 6, max: 72 },
  }),
  authController.signup
);

// POST /api/auth/login
router.post(
  '/login',
  authLimiter,
  validate({
    email:    { required: true, type: 'string', email: true },
    password: { required: true, type: 'string', min: 1 },
  }),
  authController.login
);

// GET /api/auth/verify-email?token=<raw-token>  (public)
router.get('/verify-email', verifyLimiter, authController.verifyEmail);

// POST /api/auth/resend-verification  (public)
router.post(
  '/resend-verification',
  resendLimiter,
  validate({
    email: { required: true, type: 'string', email: true },
  }),
  authController.resendVerification
);

// POST /api/auth/forgot-password  (public)
router.post(
  '/forgot-password',
  forgotPasswordLimiter,
  validate({
    email: { required: true, type: 'string', email: true, max: 255 },
  }),
  authController.forgotPassword
);

// POST /api/auth/reset-password  (public)
router.post(
  '/reset-password',
  resetPasswordLimiter,
  validate({
    token:       { required: true, type: 'string', min: 1, max: 128 },
    newPassword: { required: true, type: 'string', min: 6, max: 72 },
  }),
  authController.resetPassword
);

// GET /api/auth/profile  (protected)
router.get('/profile', authMiddleware, authController.getProfile);

// PUT /api/auth/profile  (protected)
router.put(
  '/profile',
  authMiddleware,
  validate({
    name: { required: true, type: 'string', min: 1, max: 100 },
  }),
  authController.updateProfile
);

// PUT /api/auth/change-password  (protected)
router.put(
  '/change-password',
  authMiddleware,
  passwordLimiter,
  validate({
    currentPassword: { required: true, type: 'string', min: 1 },
    newPassword:     { required: true, type: 'string', min: 6, max: 72 },
  }),
  authController.changePassword
);

// GET /api/auth/export-all  (protected)
router.get('/export-all', authMiddleware, authController.exportAllUserData);

module.exports = router;

