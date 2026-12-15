const { supabase } = require('../config/supabase');
const aiService = require('../services/aiService');
const reportService = require('../services/reportService');
const budgetService = require('../services/budgetService');
const transactionService = require('../services/transactionService');
const { logAudit } = require('./auditHelper');

/**
 * GET /api/ai/insights
 * Returns financial health score, spending insights, budget alerts,
 * recurring transactions, and savings recommendations for the authenticated user.
 */
async function getInsights(req, res, next) {
  try {
    const userId = req.user.id;
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    const [summary, categoryData, monthlyTrends, budgets, goalsRes, recentTxRes] = await Promise.all([
      reportService.getSummary(userId),
      reportService.getByCategory(userId),
      reportService.getMonthlyTrend(userId),
      budgetService.list(userId, { month: currentMonth, year: currentYear }),
      supabase.from('goals').select('*').eq('user_id', userId),
      transactionService.list(userId, { limit: 50 }),
    ]);

    if (goalsRes.error) throw goalsRes.error;
    const goals = (goalsRes.data || []).map((g) => {
      const target = parseFloat(g.target_amount || 0);
      const current = parseFloat(g.current_amount || 0);
      return {
        ...g,
        progress: target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0,
      };
    });
    const transactions = recentTxRes.data || [];

    const healthScore = aiService.computeHealthScore(summary, budgets, goals, transactions);
    const insights = aiService.computeSpendingInsights(summary, monthlyTrends, categoryData, budgets, transactions);
    const recurring = aiService.detectRecurringTransactions(transactions);
    const recommendations = aiService.computeSavingsRecommendations(categoryData, budgets, summary);

    // Calculate budget alerts
    const alerts = [];
    budgets.forEach((b) => {
      const u = Number(b.utilization || 0);
      if (u > 100) {
        alerts.push({
          id: `budget_alert_exceeded_${b.id}`,
          type: 'danger',
          category: b.category_name,
          title: `Budget Exceeded: ${b.category_name}`,
          message: `Overspent by ₹${Math.abs(Number(b.remaining || 0)).toLocaleString('en-IN')} (${u}% used).`,
          threshold: 100,
          date: new Date().toISOString(),
        });
      } else if (u >= 90) {
        alerts.push({
          id: `budget_alert_critical_${b.id}`,
          type: 'warning',
          category: b.category_name,
          title: `Critical Limit: ${b.category_name}`,
          message: `${u}% of limit utilized (₹${Number(b.remaining || 0).toLocaleString('en-IN')} left).`,
          threshold: 90,
          date: new Date().toISOString(),
        });
      } else if (u >= 75) {
        alerts.push({
          id: `budget_alert_warning_${b.id}`,
          type: 'info',
          category: b.category_name,
          title: `Budget Warning: ${b.category_name}`,
          message: `${u}% of monthly cap reached.`,
          threshold: 75,
          date: new Date().toISOString(),
        });
      }
    });

    res.json({
      success: true,
      data: {
        healthScore,
        insights,
        alerts,
        recurring,
        recommendations,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/ai/chat
 * Natural language Q&A and assistance for authenticated user.
 */
async function chat(req, res, next) {
  try {
    const { message } = req.body;
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ success: false, message: 'Message string is required.' });
    }

    const response = await aiService.processChatMessage(req.user.id, message);
    res.json({ success: true, data: response });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/ai/confirm-action
 * Safely executes a user-confirmed proposal.
 * STRICT: Only explicit whitelisted actions with explicit payload. Never destructive.
 */
async function confirmAction(req, res, next) {
  try {
    const { actionType, details } = req.body;

    if (!actionType || !details) {
      return res.status(400).json({ success: false, message: 'actionType and details are required.' });
    }

    if (actionType === 'CREATE_BUDGET') {
      const { categoryId, amount, month, year } = details;
      if (!categoryId || !amount) {
        return res.status(400).json({ success: false, message: 'Invalid budget parameters.' });
      }

      const budget = await budgetService.create(req.user.id, {
        category_id: categoryId,
        limit_amount: parseFloat(amount),
        month: month || new Date().getMonth() + 1,
        year: year || new Date().getFullYear(),
      });

      await logAudit(
        req.user.id,
        'AI_CREATE_BUDGET',
        'budget',
        budget.id,
        `AI Assistant confirmed creation of budget for category ${categoryId}`
      );

      return res.status(201).json({
        success: true,
        message: 'Budget successfully established via AI Assistant confirmation.',
        data: budget,
      });
    }

    return res.status(400).json({ success: false, message: 'Unsupported action type.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getInsights, chat, confirmAction };
