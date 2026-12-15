const { supabase } = require('../config/supabase');
const {
  fetchAllRows,
  parsePositiveIntParam,
  parseDateParam,
  roundCurrency,
} = require('../utils/queryHelpers');

/**
 * Overall income / expense / balance summary for a user.
 */
async function getSummary(userId) {
  const txs = await fetchAllRows((from, to) =>
    supabase
      .from('transactions')
      .select('type, amount')
      .eq('user_id', userId)
      .order('id', { ascending: true })
      .range(from, to)
  );

  let income = 0;
  let expense = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  txs.forEach((t) => {
    const amt = parseFloat(t.amount || 0);
    if (t.type === 'income') {
      income += amt;
      incomeCount += 1;
    } else if (t.type === 'expense') {
      expense += amt;
      expenseCount += 1;
    }
  });

  const roundedIncome = roundCurrency(income);
  const roundedExpense = roundCurrency(expense);

  return {
    income: roundedIncome,
    expense: roundedExpense,
    balance: roundCurrency(roundedIncome - roundedExpense),
    incomeCount,
    expenseCount,
  };
}

/**
 * Transaction totals grouped by category (both income and expense).
 */
async function getByCategory(userId) {
  const [categories, txs] = await Promise.all([
    fetchAllRows((from, to) =>
      supabase
        .from('categories')
        .select('id, name, type')
        .eq('user_id', userId)
        .order('id', { ascending: true })
        .range(from, to)
    ),
    fetchAllRows((from, to) =>
      supabase
        .from('transactions')
        .select('category_id, amount')
        .eq('user_id', userId)
        .order('id', { ascending: true })
        .range(from, to)
    ),
  ]);

  const categoryTotals = {};
  txs.forEach((t) => {
    categoryTotals[t.category_id] =
      (categoryTotals[t.category_id] || 0) + parseFloat(t.amount || 0);
  });

  const result = categories.map((c) => ({
    category_id: c.id,
    category_name: c.name,
    type: c.type,
    total: roundCurrency(categoryTotals[c.id] || 0),
  }));

  result.sort((a, b) => b.total - a.total);
  return result;
}

/**
 * Monthly income vs expense trend.
 */
async function getMonthlyTrend(userId) {
  const txs = await fetchAllRows((from, to) =>
    supabase
      .from('transactions')
      .select('type, amount, date')
      .eq('user_id', userId)
      .order('date', { ascending: true })
      .order('id', { ascending: true })
      .range(from, to)
  );

  const monthMap = {};
  txs.forEach((t) => {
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
      income: roundCurrency(item.income),
      expense: roundCurrency(item.expense),
    };
  });
}

/**
 * Advanced reporting with custom date ranges, category filtering,
 * and period-over-period comparison.
 */
async function getAdvancedReport(userId, query = {}) {
  const startDate = query.start_date ? parseDateParam(query.start_date, 'start_date') : null;
  const endDate = query.end_date ? parseDateParam(query.end_date, 'end_date') : null;
  if (startDate && endDate && startDate > endDate) {
    const err = new Error('start_date cannot be after end_date.');
    err.statusCode = 400;
    throw err;
  }

  const categoryId = query.category_id
    ? parsePositiveIntParam(query.category_id, 'category_id')
    : null;

  let txType = null;
  if (query.type) {
    if (!['income', 'expense'].includes(query.type)) {
      const err = new Error('type must be either income or expense.');
      err.statusCode = 400;
      throw err;
    }
    txType = query.type;
  }

  const txs = await fetchAllRows((from, to) => {
    let q = supabase
      .from('transactions')
      .select('id, type, amount, date, category_id, categories (name)')
      .eq('user_id', userId);

    if (startDate) q = q.gte('date', startDate);
    if (endDate) q = q.lte('date', endDate);
    if (categoryId) q = q.eq('category_id', categoryId);
    if (txType) q = q.eq('type', txType);

    return q
      .order('date', { ascending: true })
      .order('id', { ascending: true })
      .range(from, to);
  });

  let income = 0;
  let expense = 0;
  const categoryTotals = {};

  txs.forEach((t) => {
    const amt = parseFloat(t.amount || 0);
    const catName = t.categories?.name || 'Uncategorized';
    const catKey = `${t.category_id ?? catName}::${t.type}`;
    if (t.type === 'income') {
      income += amt;
    } else if (t.type === 'expense') {
      expense += amt;
    }

    if (!categoryTotals[catKey]) {
      categoryTotals[catKey] = {
        category_id: t.category_id || null,
        category_name: catName,
        name: catName,
        type: t.type,
        total: 0,
        count: 0,
      };
    }
    categoryTotals[catKey].total = roundCurrency(categoryTotals[catKey].total + amt);
    categoryTotals[catKey].count += 1;
  });

  const roundedIncome = roundCurrency(income);
  const roundedExpense = roundCurrency(expense);
  const categories = Object.values(categoryTotals).sort((a, b) => b.total - a.total);
  const netSavings = roundCurrency(roundedIncome - roundedExpense);
  const savingsRate = roundedIncome > 0
    ? Number((((roundedIncome - roundedExpense) / roundedIncome) * 100).toFixed(1))
    : 0;

  return {
    period: {
      startDate,
      endDate,
    },
    summary: {
      income: roundedIncome,
      expense: roundedExpense,
      netSavings,
      savingsRate,
      transactionCount: txs.length,
    },
    categories,
    transactions: txs,
  };
}

module.exports = { getSummary, getByCategory, getMonthlyTrend, getAdvancedReport };

