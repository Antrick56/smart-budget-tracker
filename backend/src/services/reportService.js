const { supabase } = require('../config/supabase');

/**
 * Overall income / expense / balance summary for a user.
 */
async function getSummary(userId) {
  const { data: txs, error } = await supabase
    .from('transactions')
    .select('type, amount')
    .eq('user_id', userId);

  if (error) throw error;

  let income = 0;
  let expense = 0;

  (txs || []).forEach((t) => {
    const amt = parseFloat(t.amount || 0);
    if (t.type === 'income') {
      income += amt;
    } else if (t.type === 'expense') {
      expense += amt;
    }
  });

  return {
    income,
    expense,
    balance: income - expense,
  };
}

/**
 * Expense spending grouped by category.
 */
async function getByCategory(userId) {
  const { data: categories, error: cErr } = await supabase
    .from('categories')
    .select('id, name')
    .eq('user_id', userId)
    .eq('type', 'expense');

  if (cErr) throw cErr;

  const { data: txs, error: tErr } = await supabase
    .from('transactions')
    .select('category_id, amount')
    .eq('user_id', userId)
    .eq('type', 'expense');

  if (tErr) throw tErr;

  const categoryTotals = {};
  (txs || []).forEach((t) => {
    categoryTotals[t.category_id] =
      (categoryTotals[t.category_id] || 0) + parseFloat(t.amount || 0);
  });

  const result = (categories || []).map((c) => ({
    category_id: c.id,
    category_name: c.name,
    total: categoryTotals[c.id] || 0,
  }));

  result.sort((a, b) => b.total - a.total);
  return result;
}

/**
 * Monthly income vs expense trend.
 */
async function getMonthlyTrend(userId) {
  const { data: txs, error } = await supabase
    .from('transactions')
    .select('type, amount, date')
    .eq('user_id', userId)
    .order('date', { ascending: true });

  if (error) throw error;

  const monthMap = {};
  (txs || []).forEach((t) => {
    if (!t.date) return;
    const [yStr, mStr] = t.date.split('-');
    const year = parseInt(yStr, 10);
    const month = parseInt(mStr, 10);
    const key = `${year}-${String(month).padStart(2, '0')}`;

    if (!monthMap[key]) {
      monthMap[key] = { year, month, income: 0, expense: 0 };
    }
    const amt = parseFloat(t.amount || 0);
    if (t.type === 'income') {
      monthMap[key].income += amt;
    } else if (t.type === 'expense') {
      monthMap[key].expense += amt;
    }
  });

  const monthNames = [
    '',
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];

  const sortedKeys = Object.keys(monthMap).sort();
  return sortedKeys.map((key) => {
    const item = monthMap[key];
    return {
      year: item.year,
      month: item.month,
      month_name: monthNames[item.month],
      label: `${monthNames[item.month]} ${item.year}`,
      income: item.income,
      expense: item.expense,
    };
  });
}

/**
 * Advanced reporting with custom date ranges, category filtering,
 * and period-over-period comparison.
 */
async function getAdvancedReport(userId, query = {}) {
  let q = supabase
    .from('transactions')
    .select('id, type, amount, date, category_id, categories (name)')
    .eq('user_id', userId);

  if (query.start_date) q = q.gte('date', query.start_date);
  if (query.end_date) q = q.lte('date', query.end_date);
  if (query.category_id) q = q.eq('category_id', Number(query.category_id));
  if (query.type) q = q.eq('type', query.type);

  const { data: txs, error } = await q.order('date', { ascending: true });
  if (error) throw error;

  let income = 0;
  let expense = 0;
  const categoryTotals = {};

  (txs || []).forEach((t) => {
    const amt = parseFloat(t.amount || 0);
    const catName = t.categories?.name || 'Uncategorized';
    if (t.type === 'income') {
      income += amt;
    } else if (t.type === 'expense') {
      expense += amt;
    }

    if (!categoryTotals[catName]) {
      categoryTotals[catName] = { name: catName, type: t.type, total: 0, count: 0 };
    }
    categoryTotals[catName].total += amt;
    categoryTotals[catName].count += 1;
  });

  const categories = Object.values(categoryTotals).sort((a, b) => b.total - a.total);
  const netSavings = income - expense;
  const savingsRate = income > 0 ? (((income - expense) / income) * 100).toFixed(1) : 0;

  return {
    period: {
      startDate: query.start_date || null,
      endDate: query.end_date || null,
    },
    summary: {
      income,
      expense,
      netSavings,
      savingsRate,
      transactionCount: (txs || []).length,
    },
    categories,
    transactions: txs || [],
  };
}

module.exports = { getSummary, getByCategory, getMonthlyTrend, getAdvancedReport };

