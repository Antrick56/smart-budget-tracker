import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import QuickActions from '../components/QuickActions';
import FinancialHealthScore from '../components/FinancialHealthScore';
import SpendingInsights from '../components/SpendingInsights';
import OnboardingChecklist from '../components/OnboardingChecklist';
import SkeletonLoader from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';
import TransactionForm from '../components/TransactionForm';
import { HomeIndicator } from '../components/BackButton';
import { KpiCard, Modal, Button } from '../components/ui';
import {
  HiOutlineCash,
  HiOutlineCreditCard,
  HiOutlineScale,
  HiOutlineTrendingUp,
  HiOutlineArrowRight,
  HiOutlinePlus,
  HiOutlineCalendar,
  HiOutlineSparkles,
} from 'react-icons/hi';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import toast from 'react-hot-toast';

const PIE_COLORS = ['#8B5CF6', '#EC4899', '#34D399', '#FB7185', '#A855F7', '#DB2777', '#FBBF24', '#22D3EE'];

const TIMEFRAME_OPTIONS = [
  { id: 'all', label: 'All Time' },
  { id: 'month', label: 'This Month' },
  { id: '3months', label: 'Last 3 Months' },
];

function toLocalIsoDate(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { formatCurrency, formatDate } = usePreferences();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState('all'); // 'all' | 'month' | '3months'
  const [summary, setSummary] = useState(null);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [monthlyTrends, setMonthlyTrends] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [goals, setGoals] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);

  // AI & Insights data
  const [insightsData, setInsightsData] = useState(null);

  // Quick Add Transaction Modal on Dashboard
  const [isAddTxModalOpen, setIsAddTxModalOpen] = useState(false);

  const dateWindow = useMemo(() => {
    if (timeframe === 'all') return null;
    const now = new Date();
    const end_date = toLocalIsoDate(now);
    const start =
      timeframe === 'month'
        ? new Date(now.getFullYear(), now.getMonth(), 1)
        : new Date(now.getFullYear(), now.getMonth() - 2, 1);
    return { start_date: toLocalIsoDate(start), end_date };
  }, [timeframe]);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const reportRequests = dateWindow
        ? [
            api.get('/reports/advanced', { params: dateWindow }),
            api.get('/reports/monthly-trend'),
          ]
        : [
            api.get('/reports/summary'),
            api.get('/reports/by-category'),
            api.get('/reports/monthly-trend'),
          ];

      const [
        reportResults,
        txRes,
        goalsRes,
        budgetsRes,
        userCatsRes,
        aiInsightsRes,
      ] = await Promise.all([
        Promise.all(reportRequests),
        api.get('/transactions?limit=5'),
        api.get('/goals'),
        api.get('/budgets'),
        api.get('/categories'),
        api.get('/ai/insights').catch(() => ({ data: { success: false } })),
      ]);

      if (dateWindow) {
        const [advRes, trendRes] = reportResults;
        const adv = advRes.data?.data;
        if (adv?.summary) setSummary(adv.summary);
        if (adv?.categories) {
          setCategoryData(adv.categories.filter((c) => (c.type ? c.type === 'expense' : true)));
        }
        if (adv?.transactions) {
          const monthMap = {};
          const monthNames = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
          adv.transactions.forEach((t) => {
            if (!t.date) return;
            const [yStr, mStr] = t.date.split('-');
            const yr = parseInt(yStr, 10);
            const mo = parseInt(mStr, 10);
            const key = `${yr}-${String(mo).padStart(2, '0')}`;
            if (!monthMap[key]) monthMap[key] = { year: yr, month: mo, income: 0, expense: 0 };
            const amt = parseFloat(t.amount || 0);
            if (t.type === 'income') monthMap[key].income += amt;
            else if (t.type === 'expense') monthMap[key].expense += amt;
          });
          setMonthlyTrends(
            Object.keys(monthMap)
              .sort()
              .map((k) => ({
                ...monthMap[k],
                label: `${monthNames[monthMap[k].month]} ${monthMap[k].year}`,
              }))
          );
        } else if (trendRes.data?.data) {
          setMonthlyTrends(trendRes.data.data);
        }
      } else {
        const [sumRes, catRes, trendRes] = reportResults;
        if (sumRes.data?.data) setSummary(sumRes.data.data);
        if (trendRes.data?.data) setMonthlyTrends(trendRes.data.data);
        if (catRes.data?.data) {
          setCategoryData(catRes.data.data.filter((c) => (c.type ? c.type === 'expense' : true)));
        }
      }

      if (txRes.data?.data) setRecentTransactions(txRes.data.data);
      if (goalsRes.data?.data) setGoals(goalsRes.data.data.slice(0, 3));
      if (budgetsRes.data?.data) setBudgets(budgetsRes.data.data);
      if (userCatsRes.data?.data) setCategories(userCatsRes.data.data);
      if (aiInsightsRes.data?.data) setInsightsData(aiInsightsRes.data.data);
    } catch (err) {
      console.error('Dashboard data error:', err);
      toast.error('Failed to load dashboard data', { id: 'dashboard-fetch-error' });
    } finally {
      setLoading(false);
    }
  }, [dateWindow]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 bg-[#14101F] rounded-2xl border border-[#2A2038] p-6 animate-pulse" />
        <SkeletonLoader type="stats" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <SkeletonLoader type="chart" />
          </div>
          <div>
            <SkeletonLoader type="chart" />
          </div>
        </div>
      </div>
    );
  }

  const income = Number(summary?.income ?? summary?.totalIncome ?? 0);
  const expense = Number(summary?.expense ?? summary?.totalExpense ?? 0);
  const balance = Number(summary?.balance ?? summary?.netSavings ?? (income - expense));
  const savingsRate = income > 0
    ? (((income - expense) / income) * 100).toFixed(1)
    : (summary?.savingsRate ?? 0);

  const formattedNetBalance = formatCurrency(balance);
  const formattedIncome = formatCurrency(income);
  const formattedExpense = formatCurrency(expense);

  const nonZeroCategoryData = categoryData.filter((c) => Number(c.total || 0) > 0);

  const todayDateString = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* Home Navigation Indicator */}
      <div className="flex items-center">
        <HomeIndicator />
      </div>

      {/* Top Welcome Fintech Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#0D0915] via-[#14101F] to-[#0D0915] rounded-3xl p-6 md:p-8 text-white shadow-2xl border border-[#2A2038]">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2A1747] text-xs font-semibold text-[#A855F7] mb-3 border border-[#8B5CF6]/30 shadow-glow-purple">
              <HiOutlineSparkles size={14} className="text-[#EC4899]" />
              <span>Smart Financial Ledger & Bullion Analytics</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#F8FAFC]">
              Welcome back, {user?.name || 'User'}
            </h1>
            <p className="text-[#B4B4C0] text-xs md:text-sm mt-1 flex items-center gap-1.5">
              <HiOutlineCalendar size={15} className="text-[#9494A6]" aria-hidden="true" />
              <span>{todayDateString}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Timeframe Selector */}
            <div
              role="group"
              aria-label="Dashboard timeframe"
              className="inline-flex rounded-xl border border-[#2A2038] bg-[#0D0915] p-1 text-xs font-semibold"
            >
              {TIMEFRAME_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTimeframe(opt.id)}
                  aria-pressed={timeframe === opt.id}
                  className={`px-2.5 py-1.5 rounded-lg transition-all ${
                    timeframe === opt.id
                      ? 'bg-[#2A1747] text-[#F8FAFC] border border-[#8B5CF6]/40 shadow-sm'
                      : 'text-[#9494A6] hover:text-[#F8FAFC] border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <Link
              to="/reports"
              className="min-h-[40px] inline-flex items-center px-4 py-2 rounded-xl bg-[#14101F] hover:bg-[#1B1429] text-[#F8FAFC] text-xs md:text-sm font-semibold transition border border-[#2A2038]"
            >
              View Reports
            </Link>
            <Button onClick={() => setIsAddTxModalOpen(true)}>
              <HiOutlinePlus size={18} aria-hidden="true" />
              Add Transaction
            </Button>
          </div>
        </div>

        {/* Ambient glow effects */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-[#8B5CF6]/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-16 w-64 h-64 rounded-full bg-[#DB2777]/10 blur-3xl pointer-events-none" />
      </div>

      {/* User Onboarding Checklist (dynamic state) */}
      <OnboardingChecklist
        hasCategories={categories.length > 0}
        hasTransactions={recentTransactions.length > 0 || income > 0 || expense > 0}
        hasBudgets={budgets.length > 0}
        hasGoals={goals.length > 0}
        userId={user?.id}
      />

      {/* Quick Actions Component */}
      <QuickActions
        onAddTransaction={() => setIsAddTxModalOpen(true)}
        onCreateBudget={() => navigate('/budgets')}
        onCreateGoal={() => navigate('/goals')}
        onAddCategory={() => navigate('/categories')}
      />

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          title="Total Income"
          value={formattedIncome}
          accent="emerald"
          valueTone="emerald"
          subtitle={summary?.incomeCount ? `${summary.incomeCount} records` : 'Gross receipts'}
          icon={HiOutlineCash}
        />
        <KpiCard
          title="Total Expenses"
          value={formattedExpense}
          accent="rose"
          valueTone="rose"
          subtitle={summary?.expenseCount ? `${summary.expenseCount} records` : 'Total debits'}
          icon={HiOutlineCreditCard}
        />
        <KpiCard
          title="Net Cash Flow"
          value={formattedNetBalance}
          accent={balance >= 0 ? 'purple' : 'rose'}
          valueTone={balance >= 0 ? 'purple' : 'rose'}
          subtitle={balance >= 0 ? 'Surplus Balance' : 'Net Deficit'}
          icon={HiOutlineScale}
        />
        <KpiCard
          title="Savings Rate"
          value={`${savingsRate}%`}
          accent="cyan"
          valueTone="cyan"
          subtitle="Saved from gross income"
          icon={HiOutlineTrendingUp}
        />
      </div>

      {/* Financial Health Score & Spending Insights Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <FinancialHealthScore healthData={insightsData?.healthScore} />
        </div>
        <div className="lg:col-span-2">
          <SpendingInsights insights={insightsData?.insights} />
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Income vs Expense Monthly Trend */}
        <div className="lg:col-span-2 bg-[#14101F] p-6 rounded-2xl border border-[#2A2038] shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#F8FAFC]">Income vs Expenses</h2>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#2A1747] text-[#A855F7] border border-[#8B5CF6]/30">
                  Monthly Trend
                </span>
              </div>
              <p className="text-xs text-[#B4B4C0] mt-0.5">Cash flow comparative breakdown over time</p>
            </div>
            <Link
              to="/reports"
              className="text-xs text-[#C084FC] font-semibold hover:text-[#EC4899] flex items-center gap-1 transition-colors"
            >
              Detailed Analytics <HiOutlineArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <div className="min-h-[288px] w-full flex flex-col justify-center">
            {monthlyTrends.length === 0 ? (
              <EmptyState
                title="No historical trend data"
                description="Record monthly income and expenses to visualize trend comparisons over time."
                actionLabel="Add Transaction"
                onAction={() => setIsAddTxModalOpen(true)}
              />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyTrends} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#2A2038" />
                    <XAxis dataKey="label" stroke="#9494A6" fontSize={11} tickLine={false} />
                    <YAxis stroke="#9494A6" fontSize={11} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0D0915',
                        borderRadius: '12px',
                        border: '1px solid #2A2038',
                        color: '#F8FAFC',
                        fontSize: '12px',
                        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.7)',
                      }}
                      formatter={(val) => [formatCurrency(val), '']}
                    />
                    <Legend verticalAlign="top" height={36} iconType="circle" />
                    <Bar dataKey="income" name="Income" fill="#34D399" radius={[6, 6, 0, 0]} maxBarSize={36} />
                    <Bar dataKey="expense" name="Expense" fill="#FB7185" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Expenses by Category Donut */}
        <div className="bg-[#14101F] p-6 rounded-2xl border border-[#2A2038] shadow-card flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#F8FAFC]">Expense Breakdown</h2>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/30">
                  Categories
                </span>
              </div>
              <p className="text-xs text-[#B4B4C0] mt-0.5">Top expenditure distribution</p>
            </div>
            <Link to="/categories" className="text-xs text-[#C084FC] font-semibold hover:text-[#EC4899] transition-colors">
              Manage
            </Link>
          </div>

          <div className="min-h-[288px] w-full flex-1 flex flex-col justify-center">
            {categoryData.length === 0 ||
            (nonZeroCategoryData.length === 0 && categoryData.every((c) => Number(c.total || 0) === 0)) ? (
              <EmptyState
                title="No category expenses"
                description="Record expense transactions to see your spending broken down by category."
                actionLabel="Record Expense"
                onAction={() => setIsAddTxModalOpen(true)}
              />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={nonZeroCategoryData.length > 0 ? nonZeroCategoryData : categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="total"
                      nameKey="category_name"
                    >
                      {(nonZeroCategoryData.length > 0 ? nonZeroCategoryData : categoryData).map((_, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => [formatCurrency(val), 'Amount']}
                      contentStyle={{
                        backgroundColor: '#0D0915',
                        borderRadius: '12px',
                        border: '1px solid #2A2038',
                        color: '#F8FAFC',
                        fontSize: '12px',
                        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.7)',
                      }}
                    />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Grid: Recent Transactions & Goals / Budget Health */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions List */}
        <div className="lg:col-span-2 bg-[#14101F] rounded-2xl border border-[#2A2038] shadow-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#F8FAFC]">Recent Transactions</h2>
              <p className="text-xs text-[#A1A1AA] mt-0.5">Latest 5 financial ledger entries</p>
            </div>
            <Link
              to="/transactions"
              className="text-xs text-[#A855F7] font-semibold hover:text-[#EC4899] flex items-center gap-1 transition-colors"
            >
              View all records <HiOutlineArrowRight size={14} />
            </Link>
          </div>

          <div className="overflow-x-auto">
            {recentTransactions.length === 0 ? (
              <EmptyState
                title="No transactions yet"
                description="Start tracking your personal finances by logging your first credit or debit transaction."
                actionLabel="Add Transaction"
                onAction={() => setIsAddTxModalOpen(true)}
              />
            ) : (
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#2A2038] text-[#9494A6] font-semibold text-xs uppercase tracking-wider">
                    <th className="pb-3 font-semibold">Description</th>
                    <th className="pb-3 font-semibold">Category</th>
                    <th className="pb-3 font-semibold">Date</th>
                    <th className="pb-3 font-semibold text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2A2038]">
                  {recentTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#1B1429] transition-colors">
                      <td className="py-3.5 font-medium text-[#F8FAFC]">{tx.note || 'Transaction'}</td>
                      <td className="py-3.5 text-[#B4B4C0]">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#2A1747] text-[#C084FC] border border-[#8B5CF6]/30">
                          {tx.category_name || 'General'}
                        </span>
                      </td>
                      <td className="py-3.5 text-[#9494A6] text-xs tabular-nums">
                        {tx.date ? formatDate(tx.date) : '—'}
                      </td>
                      <td
                        className={`py-3.5 text-right font-bold text-sm tabular-nums ${
                          tx.type === 'income' ? 'text-[#34D399]' : 'text-[#FB7185]'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount || 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Financial Goals & Targets Card */}
        <div className="bg-[#14101F] rounded-2xl border border-[#2A2038] shadow-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-[#F8FAFC]">Financial Goals</h2>
                <p className="text-xs text-[#A1A1AA] mt-0.5">Active savings targets</p>
              </div>
              <Link
                to="/goals"
                className="text-xs text-[#A855F7] font-semibold hover:text-[#EC4899] flex items-center gap-1 transition-colors"
              >
                All Goals <HiOutlineArrowRight size={14} />
              </Link>
            </div>

            {goals.length === 0 ? (
              <EmptyState
                title="No savings goals yet"
                description="Set milestones for savings goals such as an emergency fund, travel, or vehicle purchase."
                actionLabel="Create Goal"
                onAction={() => navigate('/goals')}
              />
            ) : (
              <div className="space-y-4">
                {goals.map((g) => (
                  <div key={g.id} className="p-3.5 rounded-xl bg-[#0D0915] border border-[#2A2038]">
                    <div className="flex justify-between items-center text-sm mb-1.5">
                      <span className="font-bold text-[#F8FAFC] text-xs">{g.name}</span>
                      <span className="text-xs font-semibold text-[#B4B4C0] tabular-nums">
                        {formatCurrency(g.current_amount || 0)}{' '}
                        /{' '}
                        <span className="text-[#9494A6]">
                          {formatCurrency(g.target_amount || 0)}
                        </span>
                      </span>
                    </div>
                    <div className="w-full bg-[#2A2038] rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] h-2 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, g.progress || 0)}%` }}
                      />
                    </div>
                    <div className="flex justify-between items-center mt-1.5 text-xs text-[#9494A6]">
                      <span className="font-medium text-[#C084FC] tabular-nums">{g.progress || 0}% saved</span>
                      {g.target_date && (
                        <span>Target: {formatDate(g.target_date)}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 pt-3 border-t border-[#2A2038] flex items-center justify-between">
            <span className="text-xs text-[#9494A6]">Need to cap monthly spending?</span>
            <Link
              to="/budgets"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#C084FC] hover:text-[#EC4899] transition-colors"
            >
              Budgets Overview <HiOutlineArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* Dashboard Quick Add Transaction Modal */}
      <Modal
        isOpen={isAddTxModalOpen}
        onClose={() => setIsAddTxModalOpen(false)}
        title="Record New Transaction"
        subtitle="Adds a debit or credit ledger entry"
        size="lg"
      >
        <TransactionForm
          onSaved={() => {
            setIsAddTxModalOpen(false);
            loadDashboardData();
          }}
          onCancel={() => setIsAddTxModalOpen(false)}
        />
      </Modal>
    </div>
  );
}
