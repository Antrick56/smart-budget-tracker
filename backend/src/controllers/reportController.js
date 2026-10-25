const reportService = require('../services/reportService');

async function summary(req, res, next) {
  try {
    const data = await reportService.getSummary(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function byCategory(req, res, next) {
  try {
    const data = await reportService.getByCategory(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function monthlyTrend(req, res, next) {
  try {
    const data = await reportService.getMonthlyTrend(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function advanced(req, res, next) {
  try {
    const data = await reportService.getAdvancedReport(req.user.id, req.query);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = { summary, byCategory, monthlyTrend, advanced };

