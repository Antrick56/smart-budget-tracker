const express = require('express');
const reportController = require('../controllers/reportController');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware);

// GET /api/reports/summary
router.get('/summary', reportController.summary);

// GET /api/reports/by-category
router.get('/by-category', reportController.byCategory);

// GET /api/reports/monthly-trend
router.get('/monthly-trend', reportController.monthlyTrend);

// GET /api/reports/advanced
router.get('/advanced', reportController.advanced);

module.exports = router;

