const { supabase } = require('../config/supabase');
const reportService = require('./reportService');
const budgetService = require('./budgetService');
const transactionService = require('./transactionService');

/**
 * Computes deterministic Financial Health Score based on user's actual financial data.
 */
function computeHealthScore(summary, budgets = [], goals = [], recentTxs = []) {
  const income = Number(summary?.income || 0);
  const expense = Number(summary?.expense || 0);
  const totalTxs = recentTxs.length;

  if (totalTxs === 0 && income === 0 && expense === 0) {
    return {
      hasEnoughData: false,
      overallScore: 0,
      status: 'NOT ENOUGH DATA',
      components: {
        savings: { score: 0, max: 25, label: 'Savings Habit', explanation: 'No income or savings data logged yet.' },
        budgeting: { score: 0, max: 25, label: 'Budget Discipline', explanation: 'No active monthly budget caps set.' },
        expenses: { score: 0, max: 25, label: 'Expense Control', explanation: 'No transactions recorded yet.' },
        goals: { score: 0, max: 25, label: 'Goal Progression', explanation: 'No active financial goals created.' },
      },
      summary: 'Record your first income, expense, and budget to compute your Financial Health Score.',
    };
  }

  // 1. Savings Habit (0 - 25)
  let savingsScore = 0;
  let savingsExplanation = '';
  const savingsRate = income > 0 ? ((income - expense) / income) * 100 : (income > 0 ? 0 : -100);

  if (savingsRate >= 25) {
    savingsScore = 25;
    savingsExplanation = `Excellent savings rate (${savingsRate.toFixed(1)}% of gross income retained).`;
  } else if (savingsRate >= 15) {
    savingsScore = 20;
    savingsExplanation = `Good savings rate (${savingsRate.toFixed(1)}%). Recommended fintech benchmark is >= 20%.`;
  } else if (savingsRate >= 5) {
    savingsScore = 14;
    savingsExplanation = `Moderate savings (${savingsRate.toFixed(1)}%). Consider curbing discretionary spends.`;
  } else if (savingsRate >= 0) {
    savingsScore = 8;
    savingsExplanation = `Break-even savings (${savingsRate.toFixed(1)}%). Barely covering expenses.`;
  } else {
    savingsScore = 2;
    savingsExplanation = `Negative cash flow. Debits exceed receipts by ₹${Math.abs(income - expense).toLocaleString('en-IN')}.`;
  }

  // 2. Budget Discipline (0 - 25)
  let budgetScore = 0;
  let budgetExplanation = '';
  if (budgets.length === 0) {
    budgetScore = 12;
    budgetExplanation = 'No monthly budget caps configured. Set budgets per category to maximize this score.';
  } else {
    const overspentBudgets = budgets.filter((b) => Number(b.spent || 0) > Number(b.limit_amount || 0));
    const warningBudgets = budgets.filter((b) => {
      const u = Number(b.utilization || 0);
      return u >= 80 && u <= 100;
    });

    if (overspentBudgets.length === 0 && warningBudgets.length === 0) {
      budgetScore = 25;
      budgetExplanation = `All ${budgets.length} category budgets are well under control (< 80% used).`;
    } else if (overspentBudgets.length === 0) {
      budgetScore = 20;
      budgetExplanation = `${budgets.length} budgets active without overrun. ${warningBudgets.length} approaching limit.`;
    } else if (overspentBudgets.length === 1) {
      budgetScore = 12;
      budgetExplanation = `1 category exceeded budget cap (${overspentBudgets[0].category_name}).`;
    } else {
      budgetScore = 6;
      budgetExplanation = `${overspentBudgets.length} categories exceeded spending caps. Needs immediate adjustment.`;
    }
  }

  // 3. Expense Control (0 - 25)
  let expenseScore = 0;
  let expenseExplanation = '';
  if (income > 0) {
    const expenseRatio = expense / income;
    if (expenseRatio <= 0.5) {
      expenseScore = 25;
      expenseExplanation = `Conservative spending. Only ${(expenseRatio * 100).toFixed(0)}% of income spent.`;
    } else if (expenseRatio <= 0.75) {
      expenseScore = 20;
      expenseExplanation = `Balanced spending ratio of ${(expenseRatio * 100).toFixed(0)}%. Healthy buffer maintained.`;
    } else if (expenseRatio <= 0.9) {
      expenseScore = 14;
      expenseExplanation = `Higher spending ratio of ${(expenseRatio * 100).toFixed(0)}%. Little liquidity cushion.`;
    } else if (expenseRatio <= 1.0) {
      expenseScore = 8;
      expenseExplanation = `Critical spending ratio: ${(expenseRatio * 100).toFixed(0)}% of income consumed.`;
    } else {
      expenseScore = 2;
      expenseExplanation = `Deficit spending: expenses exceed income by ${((expenseRatio - 1) * 100).toFixed(0)}%.`;
    }
  } else {
    expenseScore = expense > 0 ? 4 : 12;
    expenseExplanation = 'Expenses logged without registered income receipts.';
  }

  // 4. Goal Progression (0 - 25)
  let goalScore = 0;
  let goalExplanation = '';
  if (goals.length === 0) {
    goalScore = 12;
    goalExplanation = 'No savings goals registered. Define financial milestones to strengthen wealth building.';
  } else {
    const avgProgress = goals.reduce((acc, g) => acc + Number(g.progress || 0), 0) / goals.length;
    const completedGoals = goals.filter((g) => Number(g.progress || 0) >= 100).length;

    if (completedGoals === goals.length) {
      goalScore = 25;
      goalExplanation = `All ${goals.length} financial goals achieved! Excellent milestone management.`;
    } else if (avgProgress >= 50) {
      goalScore = 22;
      goalExplanation = `Strong progress across goals (average ${avgProgress.toFixed(0)}% funded).`;
    } else if (avgProgress >= 20) {
      goalScore = 17;
      goalExplanation = `Moderate goal momentum (${avgProgress.toFixed(0)}% average progress).`;
    } else {
      goalScore = 10;
      goalExplanation = `Early goal stage (${avgProgress.toFixed(0)}% average progress). Keep funding regularly.`;
    }
  }

  const overallScore = Math.min(100, Math.max(0, savingsScore + budgetScore + expenseScore + goalScore));

  let status = 'HEALTHY';
  if (overallScore >= 85) status = 'EXCELLENT';
  else if (overallScore >= 70) status = 'HEALTHY';
  else if (overallScore >= 50) status = 'MODERATE';
  else status = 'NEEDS ATTENTION';

  return {
    hasEnoughData: true,
    overallScore,
    status,
    components: {
      savings: { score: savingsScore, max: 25, label: 'Savings Habit', explanation: savingsExplanation },
      budgeting: { score: budgetScore, max: 25, label: 'Budget Discipline', explanation: budgetExplanation },
      expenses: { score: expenseScore, max: 25, label: 'Expense Control', explanation: expenseExplanation },
      goals: { score: goalScore, max: 25, label: 'Goal Progression', explanation: goalExplanation },
    },
    summary: `Your overall Financial Health is ${status} with a deterministic score of ${overallScore}/100.`,
  };
}

/**
 * Computes deterministic Spending Insights from real user ledger data.
 */
function computeSpendingInsights(summary, monthlyTrends = [], categoryData = [], budgets = [], transactions = []) {
  const insights = [];
  const income = Number(summary?.income || 0);
  const expense = Number(summary?.expense || 0);

  // 1. Savings rate insight
  if (income > 0) {
    const rate = ((income - expense) / income) * 100;
    if (rate >= 20) {
      insights.push({
        type: 'success',
        title: 'Strong Savings Rate',
        message: `You are currently saving ${rate.toFixed(1)}% of your gross income, beating standard fintech benchmarks.`,
        tag: 'Savings',
      });
    } else if (rate > 0) {
      insights.push({
        type: 'info',
        title: 'Positive Net Savings',
        message: `You are currently saving ${rate.toFixed(1)}% of your income. Boosting this to 20% would build faster reserves.`,
        tag: 'Savings',
      });
    } else {
      insights.push({
        type: 'warning',
        title: 'Deficit Warning',
        message: `Expenses exceed income by ₹${Math.abs(income - expense).toLocaleString('en-IN')}. Prioritize curtailing variable spending.`,
        tag: 'Cash Flow',
      });
    }
  }

  // 2. Dominant category insight
  const expenseCategories = categoryData.filter((c) => (c.type ? c.type === 'expense' : true));
  const totalExpense = expenseCategories.reduce((sum, c) => sum + Number(c.total || 0), 0);
  if (totalExpense > 0 && expenseCategories.length > 0) {
    const topCat = expenseCategories[0];
    const topShare = ((Number(topCat.total || 0) / totalExpense) * 100).toFixed(0);
    if (Number(topShare) >= 25) {
      insights.push({
        type: 'info',
        title: 'Dominant Spending Sector',
        message: `${topCat.category_name} represents ${topShare}% of your total expenses (₹${Number(topCat.total || 0).toLocaleString('en-IN')}).`,
        tag: 'Category',
      });
    }
  }

  // 3. Month-over-month trend comparison
  if (monthlyTrends.length >= 2) {
    const currentMonth = monthlyTrends[monthlyTrends.length - 1];
    const prevMonth = monthlyTrends[monthlyTrends.length - 2];
    const currExp = Number(currentMonth.expense || 0);
    const prevExp = Number(prevMonth.expense || 0);

    if (prevExp > 0) {
      const diffPct = (((currExp - prevExp) / prevExp) * 100).toFixed(1);
      if (Number(diffPct) > 10) {
        insights.push({
          type: 'warning',
          title: 'Expenditure Surge',
          message: `Spending increased by ${diffPct}% compared with ${prevMonth.label} (₹${currExp.toLocaleString('en-IN')} vs ₹${prevExp.toLocaleString('en-IN')}).`,
          tag: 'Trend',
        });
      } else if (Number(diffPct) < -10) {
        insights.push({
          type: 'success',
          title: 'Spending Reduction',
          message: `Excellent discipline: Monthly expenses reduced by ${Math.abs(Number(diffPct))}% compared with ${prevMonth.label}.`,
          tag: 'Trend',
        });
      }
    }
  }

  // 4. Budget threshold insights
  budgets.forEach((b) => {
    const u = Number(b.utilization || 0);
    if (u > 100) {
      insights.push({
        type: 'danger',
        title: 'Budget Exceeded',
        message: `You have exceeded your ${b.category_name} budget by ₹${Math.abs(Number(b.remaining || 0)).toLocaleString('en-IN')} (${u}% used).`,
        tag: 'Budget',
      });
    } else if (u >= 85) {
      insights.push({
        type: 'warning',
        title: 'Approaching Budget Cap',
        message: `You have consumed ${u}% of your ${b.category_name} budget (₹${Number(b.spent || 0).toLocaleString('en-IN')} of ₹${Number(b.limit_amount || 0).toLocaleString('en-IN')}).`,
        tag: 'Budget',
      });
    }
  });

  // 5. Anomaly / Unusual Single Transaction
  if (transactions.length > 5) {
    const expenseTxs = transactions.filter((t) => t.type === 'expense');
    if (expenseTxs.length > 0) {
      const avgTxAmt = expenseTxs.reduce((sum, t) => sum + Number(t.amount || 0), 0) / expenseTxs.length;
      const recentTxs = expenseTxs.slice(0, 5);
      const spike = recentTxs.find((t) => Number(t.amount || 0) > avgTxAmt * 3 && Number(t.amount || 0) > 2000);
      if (spike) {
        insights.push({
          type: 'warning',
          title: 'Unusual Spending Spike',
          message: `A recent debit of ₹${Number(spike.amount).toLocaleString('en-IN')} in "${spike.category_name || 'General'}" (${spike.note || 'Transaction'}) is significantly higher than your typical average.`,
          tag: 'Anomaly',
        });
      }
    }
  }

  return insights;
}

/**
 * Detects recurring transactions and subscription patterns.
 */
function detectRecurringTransactions(transactions = []) {
  if (!transactions || transactions.length === 0) return [];

  const recurringKeywords = [
    'netflix', 'spotify', 'prime', 'amazon prime', 'disney', 'hotstar',
    'youtube', 'wifi', 'broadband', 'internet', 'rent', 'salary',
    'electricity', 'mobile', 'gym', 'cloud', 'aws', 'github', 'chatgpt',
    'subscription', 'insurance', 'emi', 'maintenance', 'sip'
  ];

  const candidateMap = {};

  transactions.forEach((tx) => {
    const note = (tx.note || '').trim().toLowerCase();
    const cat = (tx.category_name || '').toLowerCase();
    const matchedKeyword = recurringKeywords.find((kw) => note.includes(kw) || cat.includes(kw));

    const key = `${tx.type || 'expense'}::${matchedKeyword || `${tx.category_id || cat}_${Math.round(Number(tx.amount || 0) / 100) * 100}`}`;

    if (!candidateMap[key]) {
      candidateMap[key] = {
        name: tx.note || tx.category_name || 'Recurring Item',
        amount: Number(tx.amount || 0),
        latestDateStr: tx.date || '',
        type: tx.type,
        category: tx.category_name || 'General',
        count: 0,
        dates: [],
        isSubscription: Boolean(matchedKeyword && tx.type === 'expense'),
      };
    }

    candidateMap[key].count += 1;
    candidateMap[key].dates.push(tx.date);
    // Track genuinely most recent amount by comparing YYYY-MM-DD dates
    if (tx.date && (!candidateMap[key].latestDateStr || tx.date >= candidateMap[key].latestDateStr)) {
      candidateMap[key].latestDateStr = tx.date;
      candidateMap[key].amount = Number(tx.amount || 0);
    }
  });

  const recurringItems = Object.values(candidateMap)
    .filter((item) => item.isSubscription || item.count >= 2)
    .map((item) => {
      // Calculate estimated frequency
      let frequency = 'Monthly';
      if (item.dates.length >= 2) {
        const sorted = item.dates.slice().sort();
        const d1 = new Date(sorted[0]);
        const d2 = new Date(sorted[sorted.length - 1]);
        const diffDays = Math.abs((d2 - d1) / (1000 * 60 * 60 * 24));
        if (diffDays / (item.dates.length - 1) < 14) frequency = 'Weekly';
      }

      // Next expected date computed strictly in UTC to avoid DST off-by-one shifts
      const latestDateStr = item.dates.slice().sort().reverse()[0];
      const latestDate = latestDateStr ? new Date(`${latestDateStr}T00:00:00Z`) : new Date();
      const nextExpected = new Date(latestDate.getTime());
      nextExpected.setUTCDate(nextExpected.getUTCDate() + (frequency === 'Weekly' ? 7 : 30));

      return {
        name: item.name,
        amount: item.amount,
        type: item.type,
        category: item.category,
        frequency,
        occurrences: item.count,
        nextExpectedDate: nextExpected.toISOString().split('T')[0],
      };
    });

  return recurringItems.slice(0, 6);
}

/**
 * Computes personalized savings recommendations based on user financial patterns.
 */
function computeSavingsRecommendations(categoryData = [], budgets = [], summary = {}) {
  const recommendations = [];
  const income = Number(summary?.income || 0);
  const expense = Number(summary?.expense || 0);
  const expenseCategories = categoryData.filter((c) => (c.type ? c.type === 'expense' : true));

  // Top category reduction recommendation
  if (expenseCategories.length > 0) {
    const topCat = expenseCategories[0];
    const topAmt = Number(topCat.total || 0);
    if (topAmt > 1000) {
      const cut15 = Math.round(topAmt * 0.15);
      recommendations.push({
        category: topCat.category_name,
        title: `Optimize ${topCat.category_name} Spends`,
        advice: `Trimming ${topCat.category_name} spending by 15% would liberate approximately ₹${cut15.toLocaleString('en-IN')} for milestone savings each month.`,
        potentialSavings: cut15,
      });
    }
  }

  // Second top category recommendation
  if (expenseCategories.length > 1) {
    const secondCat = expenseCategories[1];
    const secondAmt = Number(secondCat.total || 0);
    if (secondAmt > 1000) {
      const cut10 = Math.round(secondAmt * 0.10);
      recommendations.push({
        category: secondCat.category_name,
        title: `Cap ${secondCat.category_name} Outflows`,
        advice: `Consolidating or negotiating ${secondCat.category_name} can yield an estimated ₹${cut10.toLocaleString('en-IN')} in monthly surplus.`,
        potentialSavings: cut10,
      });
    }
  }

  // Overspent budget recommendation
  const overspent = budgets.find((b) => Number(b.spent || 0) > Number(b.limit_amount || 0));
  if (overspent) {
    const overAmt = Math.round(Number(overspent.spent) - Number(overspent.limit_amount));
    recommendations.push({
      category: overspent.category_name,
      title: `Re-anchor ${overspent.category_name} Budget`,
      advice: `You are currently ₹${overAmt.toLocaleString('en-IN')} over your ${overspent.category_name} limit. Pausing discretionary transactions in this category until next month will restore budget equilibrium.`,
      potentialSavings: overAmt,
    });
  }

  return recommendations;
}

/**
 * AI Assistant Core: Answers natural language questions, provides navigation links,
 * and proposes safe action cards with explicit human confirmation.
 */
async function processChatMessage(userId, message) {
  const query = (message || '').trim();
  const lower = query.toLowerCase();

  // Gather current user financial context securely
  const currentDate = new Date();
  const currentMonth = currentDate.getMonth() + 1;
  const currentYear = currentDate.getFullYear();

  const [summary, categoryData, monthlyTrends, budgets, goalsRes, recentTxRes, userCategoriesRes] = await Promise.all([
    reportService.getSummary(userId),
    reportService.getByCategory(userId),
    reportService.getMonthlyTrend(userId),
    budgetService.list(userId, { month: currentMonth, year: currentYear }),
    supabase.from('goals').select('*').eq('user_id', userId),
    transactionService.list(userId, { limit: 15 }),
    supabase.from('categories').select('*').eq('user_id', userId),
  ]);

  if (goalsRes.error) throw goalsRes.error;
  if (userCategoriesRes.error) throw userCategoriesRes.error;

  const goals = (goalsRes.data || []).map((g) => {
    const target = parseFloat(g.target_amount || 0);
    const current = parseFloat(g.current_amount || 0);
    const progress = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
    return { ...g, target_amount: target, current_amount: current, progress };
  });
  const recentTxs = recentTxRes.data || [];
  const categories = userCategoriesRes.data || [];

  const income = Number(summary?.income || 0);
  const expense = Number(summary?.expense || 0);
  const balance = Number(summary?.balance || (income - expense));
  const savingsRate = income > 0 ? (((income - expense) / income) * 100).toFixed(1) : '0.0';

  const healthScore = computeHealthScore(summary, budgets, goals, recentTxs);
  const insights = computeSpendingInsights(summary, monthlyTrends, categoryData, budgets, recentTxs);

  // 1. Check for Navigation intents
  if (lower.includes('open budget') || lower.includes('go to budget') || lower.includes('show budget')) {
    return {
      text: `Opening your Monthly Budgets. You currently have ${budgets.length} configured budget limits for this month.`,
      action: { type: 'navigate', route: '/budgets', label: 'View Budgets' },
    };
  }

  if (lower.includes('open transaction') || lower.includes('show transaction') || lower.includes('view transaction') || lower.includes('see transaction')) {
    return {
      text: `Navigating to your Transactions Ledger with ${recentTxs.length} recent cryptographic audit records.`,
      action: { type: 'navigate', route: '/transactions', label: 'View Transactions' },
    };
  }

  if (lower.includes('open report') || lower.includes('show report') || lower.includes('view report') || lower.includes('analytics')) {
    return {
      text: 'Opening your Financial Reports & Analytics dashboard for in-depth trends and charts.',
      action: { type: 'navigate', route: '/reports', label: 'View Reports' },
    };
  }

  if (lower.includes('open goal') || lower.includes('show goal') || lower.includes('view goal')) {
    return {
      text: `Navigating to your Financial Goals. You currently have ${goals.length} active savings targets.`,
      action: { type: 'navigate', route: '/goals', label: 'View Goals' },
    };
  }

  if (lower.includes('add transaction') || lower.includes('record transaction') || lower.includes('new transaction')) {
    return {
      text: 'Redirecting you to record a new transaction with SHA-256 cryptographic proof.',
      action: { type: 'open_modal', target: 'transaction', label: 'Record Transaction' },
    };
  }

  // 2. Check for Action proposals (Human Confirmation Required)
  // Example: "Create a 5000 Food budget" or "Set budget for Food 5000"
  const budgetMatch = lower.match(/(?:create|set|add)\s+(?:a\s+)?(?:₹\s*|rs\.?\s*)?(\d+[\d,.]*)\s*(?:budget\s+for|for)\s+([a-zA-Z\s]+)/i) ||
                      lower.match(/(?:create|set|add)\s+(?:a\s+)?(?:budget\s+for|for)\s+([a-zA-Z\s]+)(?:of\s+|limit\s+)?(?:₹\s*|rs\.?\s*)?(\d+[\d,.]*)/i);

  if (budgetMatch) {
    let amountStr = budgetMatch[1];
    let catName = budgetMatch[2].trim();
    if (isNaN(parseFloat(amountStr.replace(/,/g, '')))) {
      amountStr = budgetMatch[2];
      catName = budgetMatch[1].trim();
    }
    const amount = parseFloat(amountStr.replace(/,/g, ''));
    const expenseCategories = categories.filter((c) => c.type === 'expense');
    const matchedCategory = expenseCategories.find((c) =>
      c.name.toLowerCase().includes(catName.toLowerCase())
    );

    if (!matchedCategory) {
      const available = expenseCategories.map((c) => c.name).join(', ') || 'none created yet';
      return {
        text: `I could not find an expense category matching "${catName}". Your current expense categories are: ${available}.`,
        action: { type: 'navigate', route: '/categories', label: 'Manage Categories' },
      };
    }

    if (amount > 0) {
      return {
        text: `I have prepared a proposal to establish this budget cap. Please confirm below before it is executed:`,
        proposal: {
          id: `prop_${Date.now()}`,
          actionType: 'CREATE_BUDGET',
          title: 'Establish Category Budget',
          details: {
            categoryId: matchedCategory.id,
            categoryName: matchedCategory.name,
            amount,
            month: currentMonth,
            year: currentYear,
          },
          summary: `Set a monthly cap of ₹${amount.toLocaleString('en-IN')} for "${matchedCategory.name}" for ${currentMonth}/${currentYear}.`,
        },
      };
    }
  }

  // 3. Question Answering with Authenticated Facts
  // Spending / Expenses
  if (lower.includes('how much did i spend') || lower.includes('total spend') || lower.includes('my expense') || lower.includes('expenses')) {
    const topCat = categoryData.find((c) => (c.type ? c.type === 'expense' : true));
    return {
      text: `Your total recorded expenses are **₹${expense.toLocaleString('en-IN', { minimumFractionDigits: 2 })}** across all entries.\n\n` +
            (topCat ? `• Highest spending category: **${topCat.category_name}** (₹${Number(topCat.total || 0).toLocaleString('en-IN')})\n` : '') +
            `• Net balance: **₹${balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}**\n` +
            `• Current savings rate: **${savingsRate}%**`,
      action: { type: 'navigate', route: '/transactions', label: 'View Transactions' },
    };
  }

  // Income / Balance
  if (lower.includes('income') || lower.includes('how much did i earn') || lower.includes('balance') || lower.includes('net cash flow')) {
    return {
      text: `Here is your current liquidity status:\n\n` +
            `• Cumulative Income: **₹${income.toLocaleString('en-IN', { minimumFractionDigits: 2 })}**\n` +
            `• Cumulative Expenses: **₹${expense.toLocaleString('en-IN', { minimumFractionDigits: 2 })}**\n` +
            `• Net Cash Surplus: **₹${balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}**\n` +
            `• Savings Rate: **${savingsRate}%** retained`,
    };
  }

  // Budgets
  if (lower.includes('within my budget') || lower.includes('budget status') || lower.includes('exceeded') || lower.includes('budget')) {
    if (budgets.length === 0) {
      return {
        text: `You have not set any monthly budgets for ${currentMonth}/${currentYear} yet. Setting category caps allows the system to warn you before overspending.`,
        action: { type: 'navigate', route: '/budgets', label: 'Set a Budget' },
      };
    }
    const overspent = budgets.filter((b) => Number(b.spent || 0) > Number(b.limit_amount || 0));
    const onTrack = budgets.filter((b) => Number(b.spent || 0) <= Number(b.limit_amount || 0));

    let msg = `You have **${budgets.length}** active budgets for this calendar month:\n\n`;
    if (overspent.length > 0) {
      msg += `⚠️ **Over Limit (${overspent.length}):**\n` +
        overspent.map((b) => `• ${b.category_name}: ₹${Number(b.spent).toLocaleString('en-IN')} / ₹${Number(b.limit_amount).toLocaleString('en-IN')} (${b.utilization}% - Over by ₹${Math.abs(Number(b.remaining)).toLocaleString('en-IN')})`).join('\n') + '\n\n';
    }
    if (onTrack.length > 0) {
      msg += `✓ **On Track (${onTrack.length}):**\n` +
        onTrack.map((b) => `• ${b.category_name}: ₹${Number(b.spent).toLocaleString('en-IN')} / ₹${Number(b.limit_amount).toLocaleString('en-IN')} (${b.utilization}% used)`).join('\n');
    }
    return { text: msg, action: { type: 'navigate', route: '/budgets', label: 'Open Budgets' } };
  }

  // Highest spending category
  if (lower.includes('highest spending') || lower.includes('spending the most') || lower.includes('top category') || lower.includes('where am i spending')) {
    const expenseCategories = categoryData.filter((c) => (c.type ? c.type === 'expense' : true));
    if (expenseCategories.length === 0) {
      return { text: 'You do not have any expense categories or transactions recorded yet.' };
    }
    const top3 = expenseCategories.slice(0, 3);
    const totalExp = expenseCategories.reduce((s, c) => s + Number(c.total || 0), 0);
    let msg = `Your highest spending categories are:\n\n` +
      top3.map((c, i) => {
        const share = totalExp > 0 ? ((Number(c.total || 0) / totalExp) * 100).toFixed(1) : '0';
        return `${i + 1}. **${c.category_name}**: ₹${Number(c.total || 0).toLocaleString('en-IN')} (${share}% of expenses)`;
      }).join('\n');
    return { text: msg, action: { type: 'navigate', route: '/reports', label: 'View Breakdown Chart' } };
  }

  // Savings / How can I save more
  if (lower.includes('how can i save') || lower.includes('save more') || lower.includes('saving advice') || lower.includes('recommendation')) {
    const recs = computeSavingsRecommendations(categoryData, budgets, summary);
    if (recs.length === 0) {
      return {
        text: `To build savings recommendations, record recurring expenditures and establish monthly budget caps. You are currently saving **${savingsRate}%** of your gross income.`,
      };
    }
    let msg = `Personalized Savings Recommendations based on your ledger:\n\n` +
      recs.map((r, i) => `${i + 1}. **${r.title}**: ${r.advice}`).join('\n\n');
    return { text: msg };
  }

  // Goals
  if (lower.includes('goal') || lower.includes('target') || lower.includes('laptop') || lower.includes('milestone')) {
    if (goals.length === 0) {
      return {
        text: 'You do not have any active financial savings goals set up yet. Create a goal to track milestones towards major purchases, reserves, or travel.',
        action: { type: 'navigate', route: '/goals', label: 'Create a Goal' },
      };
    }
    let msg = `Here is your current progress on **${goals.length}** goals:\n\n` +
      goals.map((g) => {
        const remaining = Math.max(0, Number(g.target_amount || 0) - Number(g.current_amount || 0));
        return `• **${g.name}**: ₹${Number(g.current_amount || 0).toLocaleString('en-IN')} / ₹${Number(g.target_amount || 0).toLocaleString('en-IN')} (${g.progress || 0}%) — ₹${remaining.toLocaleString('en-IN')} needed`;
      }).join('\n');
    return { text: msg, action: { type: 'navigate', route: '/goals', label: 'Manage Goals' } };
  }

  // Financial Health Score
  if (lower.includes('health') || lower.includes('score')) {
    if (!healthScore.hasEnoughData) {
      return { text: healthScore.summary };
    }
    const c = healthScore.components;
    return {
      text: `Your Financial Health Score is **${healthScore.overallScore}/100** (**${healthScore.status}**):\n\n` +
            `• Savings Habit: **${c.savings.score}/${c.savings.max}** — ${c.savings.explanation}\n` +
            `• Budget Discipline: **${c.budgeting.score}/${c.budgeting.max}** — ${c.budgeting.explanation}\n` +
            `• Expense Control: **${c.expenses.score}/${c.expenses.max}** — ${c.expenses.explanation}\n` +
            `• Goal Progression: **${c.goals.score}/${c.goals.max}** — ${c.goals.explanation}`,
    };
  }

  // Blockchain / Integrity
  if (lower.includes('blockchain') || lower.includes('integrity') || lower.includes('tamper') || lower.includes('proof')) {
    return {
      text: `Cryptographic Transaction Integrity is active on your account.\n\n` +
            `• Every transaction generates a canonical SHA-256 hash anchored to the local Hardhat EVM blockchain.\n` +
            `• You can verify any transaction by clicking "Verify" in the Transactions Ledger to validate that on-chain proof matches your records.`,
      action: { type: 'navigate', route: '/transactions', label: 'Audit Transactions' },
    };
  }

  // Month comparison / what changed
  if (lower.includes('what changed') || lower.includes('compared with last month') || lower.includes('last month')) {
    if (monthlyTrends.length < 2) {
      return { text: 'You need at least two months of transaction history to generate comparative trends.' };
    }
    const curr = monthlyTrends[monthlyTrends.length - 1];
    const prev = monthlyTrends[monthlyTrends.length - 2];
    const expDiff = Number(curr.expense || 0) - Number(prev.expense || 0);
    const incDiff = Number(curr.income || 0) - Number(prev.income || 0);

    return {
      text: `Comparing **${curr.label}** with **${prev.label}**:\n\n` +
            `• Expenses: ₹${Number(curr.expense).toLocaleString('en-IN')} vs ₹${Number(prev.expense).toLocaleString('en-IN')} (${expDiff >= 0 ? '+' : ''}₹${expDiff.toLocaleString('en-IN')})\n` +
            `• Income: ₹${Number(curr.income).toLocaleString('en-IN')} vs ₹${Number(prev.income).toLocaleString('en-IN')} (${incDiff >= 0 ? '+' : ''}₹${incDiff.toLocaleString('en-IN')})\n` +
            `• Net Cash Shift: ₹${(incDiff - expDiff).toLocaleString('en-IN')}`,
      action: { type: 'navigate', route: '/reports', label: 'View Monthly Trends' },
    };
  }

  // General default helpful response
  return {
    text: `I am your BudgetTracker Financial Assistant. Here is your quick snapshot:\n\n` +
          `• Net Balance: **₹${balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}**\n` +
          `• Savings Rate: **${savingsRate}%**\n` +
          `• Financial Health: **${healthScore.overallScore}/100** (${healthScore.status})\n\n` +
          `Ask me anything about your finances, for instance:\n` +
          `• *"How much did I spend this month?"*\n` +
          `• *"Am I within my budget?"*\n` +
          `• *"What is my highest spending category?"*\n` +
          `• *"How can I save more?"*\n` +
          `• *"Create a ₹5,000 Food budget"*`,
  };
}

module.exports = {
  computeHealthScore,
  computeSpendingInsights,
  detectRecurringTransactions,
  computeSavingsRecommendations,
  processChatMessage,
};
