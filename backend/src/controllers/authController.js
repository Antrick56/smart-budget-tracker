'use strict';

const authService = require('../services/authService');

async function signup(req, res, next) {
  try {
    const result = await authService.signup(req.body);
    // verification_required is true when email must be confirmed before login
    res.status(201).json({
      success: true,
      data: {
        user: result.user,
        token: result.token,
        verification_required: result.verification_required,
      },
    });
  } catch (err) {
    // Surface verification-pending state with a friendly shape while preserving real HTTP status
    if (err.verification_pending) {
      return res.status(err.statusCode || 409).json({
        success: false,
        message: err.message,
        verification_pending: true,
      });
    }
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { user, token } = await authService.login(req.body);
    res.status(200).json({ success: true, data: { user, token } });
  } catch (err) {
    if (err.code === 'EMAIL_NOT_VERIFIED') {
      return res.status(403).json({
        success: false,
        message: err.message,
        code: 'EMAIL_NOT_VERIFIED',
      });
    }
    next(err);
  }
}

async function verifyEmail(req, res, next) {
  try {
    const { token } = req.query;
    const result = await authService.verifyEmail(token);
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

async function resendVerification(req, res, next) {
  try {
    const result = await authService.resendVerification(req.body);
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    if (err.statusCode === 429) {
      return res.status(429).json({ success: false, message: err.message });
    }
    next(err);
  }
}

const { logAudit } = require('./auditHelper');

async function getProfile(req, res, next) {
  try {
    const user = await authService.getProfile(req.user.id);
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const updated = await authService.updateProfile(req.user.id, req.body);
    await logAudit(
      req.user.id,
      'UPDATE_PROFILE',
      'user',
      req.user.id,
      `Updated user name to "${updated.name}"`
    );
    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const result = await authService.changePassword(req.user.id, req.body);
    await logAudit(
      req.user.id,
      'CHANGE_PASSWORD',
      'user',
      req.user.id,
      'User changed account password'
    );
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const result = await authService.requestPasswordReset(req.body);
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const result = await authService.resetPassword(req.body);
    await logAudit(
      result.userId,
      'RESET_PASSWORD',
      'user',
      result.userId,
      'User reset account password via reset token'
    );
    res.status(200).json({ success: true, message: result.message });
  } catch (err) {
    next(err);
  }
}

async function exportAllUserData(req, res, next) {
  try {
    const exportData = await authService.exportAllUserData(req.user.id);
    await logAudit(
      req.user.id,
      'EXPORT_DATA',
      'user',
      req.user.id,
      'Exported complete financial account data'
    );

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="budgettracker_account_backup.json"');
    res.status(200).json(exportData);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  signup,
  login,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  getProfile,
  updateProfile,
  changePassword,
  exportAllUserData,
};
