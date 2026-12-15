import { useState, useEffect } from 'react';
import api from '../api/axios';
import SkeletonLoader from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';
import BackButton from '../components/BackButton';
import { KpiCard, Button } from '../components/ui';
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
  LineChart,
  Line,
} from 'recharts';
import {
  HiOutlineDocumentReport,
  HiOutlineDownload,
  HiOutlineTrendingUp,
  HiOutlineCash,
  HiOutlineCreditCard,
  HiOutlinePrinter,
  HiOutlineCalendar,
  HiOutlineFilter,
  HiOutlineX,
  HiOutlineSparkles,
  HiOutlineRefresh,
  HiOutlineInformationCircle,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { usePreferences } from '../context/PreferencesContext';

const COLORS = [
  '#8B5CF6',
  '#EC4899',
  '#34D399',
  '#FB7185',
  '#FBBF24',
  '#A855F7',
  '#DB2777',
  '#06B6D4',
  '#6366F1',
];

export default function ReportsPage() {
  const { formatCurrency, formatDate } = usePreferences();
  const [summary, setSummary] = useState(null);
  const [categoryData, setCategoryData] = useState([]);
  const [monthlyTrends, setMonthlyTrends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chartType, setChartType] = useState('bar'); // 'bar' or 'line'

  // Advanced Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [advancedData, setAdvancedData] = useState(null);
  const [advancedLoading, setAdvancedLoading] = useState(false);

  // Insights, Recurring & Goals
  const [recurringTxs, setRecurringTxs] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [goals, setGoals] = useState([]);

  useEffect(() => {
    async function loadReports() {
      setLoading(true);
      try {
        const [sumRes, catRes, trendRes, insightsRes, goalsRes] = await Promise.all([
          api.get('/reports/summary'),
          api.get('/reports/by-category'),
          api.get('/reports/monthly-trend'),
          api.get('/ai/insights').catch(() => ({ data: { success: false } })),
          api.get('/goals').catch(() => ({ data: { success: false } })),
        ]);

        if (sumRes.data?.data) setSummary(sumRes.data.data);
        if (catRes.data?.data) setCategoryData(catRes.data.data);
        if (trendRes.data?.data) setMonthlyTrends(trendRes.data.data);
        if (insightsRes.data?.data) {
          setRecurringTxs(insightsRes.data.data.recurring || []);
          setRecommendations(insightsRes.data.data.recommendations || []);
        }
        if (goalsRes.data?.data) setGoals(goalsRes.data.data || []);
      } catch (err) {
        console.error('Reports loading error:', err);
        toast.error('Failed to load financial reports');
      } finally {
        setLoading(false);
      }
    }
    loadReports();
  }, []);

  const handleApplyDateFilter = async () => {
    if (!startDate && !endDate) return;
    if (startDate && endDate && startDate > endDate) {
      toast.error('Start date cannot be after end date.');
      return;
    }
    setAdvancedLoading(true);
    try {
      const params = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      const res = await api.get('/reports/advanced', { params });
      if (res.data?.success && res.data.data) {
        setAdvancedData(res.data.data);
        toast.success('Period analytics updated');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to filter period analytics');
    } finally {
      setAdvancedLoading(false);
    }
  };

  const handleClearDateFilter = () => {
    setStartDate('');
    setEndDate('');
    setAdvancedData(null);
  };

  const activeSummary = advancedData?.summary || summary;
  const income = Number(activeSummary?.income ?? activeSummary?.totalIncome ?? 0);
  const expense = Number(activeSummary?.expense ?? activeSummary?.totalExpense ?? 0);
  const balance = Number(activeSummary?.balance ?? activeSummary?.netSavings ?? (income - expense));
  const cumulativeLiquidity = Number(summary?.balance ?? (Number(summary?.income || 0) - Number(summary?.expense || 0)));
  const savingsRate = income > 0
    ? (((income - expense) / income) * 100).toFixed(1)
    : (activeSummary?.savingsRate ?? 0);

  // Net Worth uses cumulative ledger cash surplus + goal reserves even when a period filter is active
  const totalSavedInGoals = goals.reduce((acc, g) => acc + parseFloat(g.current_amount || 0), 0);
  const knownNetWorth = cumulativeLiquidity + totalSavedInGoals;

  const activeCategories = advancedData ? (advancedData.categories || []) : categoryData;
  const activeMonthlyTrends = advancedData
    ? (() => {
        const monthMap = {};
        const monthNames = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        (advancedData.transactions || []).forEach((t) => {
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
        return Object.keys(monthMap)
          .sort()
          .map((k) => ({
            ...monthMap[k],
            month_name: monthNames[monthMap[k].month],
            label: `${monthNames[monthMap[k].month]} ${monthMap[k].year}`,
          }));
      })()
    : monthlyTrends;

  const expenseCategories = activeCategories.filter((c) => (c.type ? c.type === 'expense' : true));
  const incomeCategories = activeCategories.filter((c) => c.type === 'income');

  const totalExpense = expenseCategories.reduce((acc, c) => acc + parseFloat(c.total || 0), 0);
  const totalIncome = incomeCategories.reduce((acc, c) => acc + parseFloat(c.total || 0), 0);

  const nonZeroExpenseCategories = expenseCategories.filter((c) => parseFloat(c.total || 0) > 0);
  const nonZeroIncomeCategories = incomeCategories.filter((c) => parseFloat(c.total || 0) > 0);

  const handleExportCsv = async () => {
    try {
      const params = {};
      if (advancedData && startDate) params.start_date = startDate;
      if (advancedData && endDate) params.end_date = endDate;
      const response = await api.get('/transactions/export/csv', {
        params,
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'financial_report_ledger.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Report CSV exported');
    } catch (err) {
      toast.error('Failed to export CSV report');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-24 bg-[#14101F] rounded-2xl border border-[#2A2038] animate-pulse" />
        <SkeletonLoader type="stats" />
        <SkeletonLoader type="chart" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back Navigation */}
      <div className="flex items-center no-print">
        <BackButton fallback="/dashboard" />
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-[#F8FAFC] tracking-tight">
              Financial Reports & Analytics
            </h1>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#2A1747] text-[#C084FC] border border-[#8B5CF6]/30">
              Audit Grade
            </span>
          </div>
          <p className="text-sm text-[#B4B4C0] mt-0.5">
            Comprehensive cash flow trends, category distributions, recurring subscriptions, and ledger analytics
          </p>
        </div>

        <div className="flex items-center gap-2.5 no-print">
          <Button variant="secondary" onClick={handlePrint} title="Print or Save PDF">
            <HiOutlinePrinter size={17} className="text-[#A855F7]" aria-hidden="true" />
            <span className="hidden sm:inline">Print / PDF</span>
          </Button>
          <Button onClick={handleExportCsv}>
            <HiOutlineDownload size={18} aria-hidden="true" />
            Export Ledger (CSV)
          </Button>
        </div>
      </div>

      {/* Advanced Custom Date Range Filter */}
      <div className="no-print bg-[#14101F] p-4 rounded-2xl border border-[#2A2038] shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-[#C084FC] font-bold">
          <HiOutlineFilter size={16} aria-hidden="true" />
          <span>Period Filtering</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <label htmlFor="report-start-date" className="text-[#B4B4C0] font-medium">
              From:
            </label>
            <input
              id="report-start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="min-h-[36px] bg-[#0D0915] border border-[#2A2038] text-[#F8FAFC] rounded-xl px-2.5 py-1.5 text-xs focus:border-[#8B5CF6]"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <label htmlFor="report-end-date" className="text-[#B4B4C0] font-medium">
              To:
            </label>
            <input
              id="report-end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="min-h-[36px] bg-[#0D0915] border border-[#2A2038] text-[#F8FAFC] rounded-xl px-2.5 py-1.5 text-xs focus:border-[#8B5CF6]"
            />
          </div>
          <Button
            size="sm"
            loading={advancedLoading}
            disabled={!startDate && !endDate}
            onClick={handleApplyDateFilter}
          >
            {advancedLoading ? 'Filtering...' : 'Apply'}
          </Button>
          {advancedData && (
            <button
              type="button"
              onClick={handleClearDateFilter}
              className="px-2.5 py-1.5 text-[#FB7185] hover:underline flex items-center gap-1 font-semibold"
            >
              <HiOutlineX size={14} aria-hidden="true" /> Reset
            </button>
          )}
        </div>
      </div>

      {/* High Level KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title={advancedData ? 'Period Income' : 'Cumulative Income'}
          value={formatCurrency(income)}
          accent="emerald"
          valueTone="emerald"
          subtitle="Registered receipts"
          icon={HiOutlineCash}
        />
        <KpiCard
          title={advancedData ? 'Period Expenses' : 'Cumulative Expenses'}
          value={formatCurrency(expense)}
          accent="rose"
          valueTone="rose"
          subtitle="Recorded debits"
          icon={HiOutlineCreditCard}
        />
        <KpiCard
          title="Net Surplus / Deficit"
          value={formatCurrency(balance)}
          accent={balance >= 0 ? 'purple' : 'rose'}
          valueTone={balance >= 0 ? 'purple' : 'rose'}
          subtitle="Net cash margin"
          icon={HiOutlineTrendingUp}
        />
        <KpiCard
          title="Savings Rate"
          value={`${savingsRate}%`}
          accent="cyan"
          valueTone="cyan"
          subtitle="Income preserved"
          icon={HiOutlineDocumentReport}
        />
      </div>

      {/* Net Worth & Known Liquidity Snapshot Card */}
      <div className="print-card bg-gradient-to-r from-[#14101F] via-[#1B1429] to-[#14101F] p-6 rounded-2xl border border-[#2A2038] shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#34D399]">
              ✦ Net Position Assessment
            </span>
            <span className="text-xs text-[#B4B4C0] bg-[#0D0915] border border-[#2A2038] px-2 py-0.5 rounded-full">
              Known Financial Data
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-[#F8FAFC] mt-1 tabular-nums">
            Total Known Net Worth: {formatCurrency(knownNetWorth)}
          </h2>
          <p className="text-xs text-[#B4B4C0] mt-1 max-w-xl tabular-nums">
            Calculated strictly from supported records: Cumulative Liquidity ({formatCurrency(cumulativeLiquidity)}) + Active Milestone Capital ({formatCurrency(totalSavedInGoals)}). External debt or unrecorded real estate is excluded.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs flex-shrink-0">
          <div className="p-3 bg-[#0D0915] rounded-xl border border-[#2A2038] text-center">
            <span className="text-[#9494A6] text-xs block">Cash Surplus</span>
            <span className="font-bold text-[#34D399] tabular-nums">{formatCurrency(cumulativeLiquidity)}</span>
          </div>
          <div className="p-3 bg-[#0D0915] rounded-xl border border-[#2A2038] text-center">
            <span className="text-[#9494A6] text-xs block">Goal Reserves</span>
            <span className="font-bold text-[#C084FC] tabular-nums">{formatCurrency(totalSavedInGoals)}</span>
          </div>
        </div>
      </div>

      {/* Trend Chart (Bar or Line toggle) */}
      <div className="print-card bg-[#14101F] p-6 rounded-2xl border border-[#2A2038] shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-base font-bold text-[#F8FAFC] tracking-tight">Monthly Cash Flow Trend</h2>
            <p className="text-xs text-[#9494A6] mt-0.5">Compare incoming vs outgoing capital over rolling months</p>
          </div>
          <div className="no-print inline-flex rounded-xl border border-[#2A2038] p-1 bg-[#0D0915] text-xs font-semibold">
            <button
              type="button"
              onClick={() => setChartType('bar')}
              aria-pressed={chartType === 'bar'}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                chartType === 'bar'
                  ? 'bg-[#2A1747] text-[#F8FAFC] border border-[#8B5CF6]/40 shadow-sm'
                  : 'text-[#9494A6] hover:text-[#F8FAFC]'
              }`}
            >
              Bar Chart
            </button>
            <button
              type="button"
              onClick={() => setChartType('line')}
              aria-pressed={chartType === 'line'}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                chartType === 'line'
                  ? 'bg-[#2A1747] text-[#F8FAFC] border border-[#8B5CF6]/40 shadow-sm'
                  : 'text-[#9494A6] hover:text-[#F8FAFC]'
              }`}
            >
              Line Chart
            </button>
          </div>
        </div>

        <div className="min-h-[320px] w-full flex flex-col justify-center">
          {activeMonthlyTrends.length === 0 ? (
            <EmptyState
              title="No historical trend data"
              description="Historical monthly trends will plot here as transactions accumulate across multiple months."
            />
          ) : chartType === 'bar' ? (
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activeMonthlyTrends} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#2A2038" />
                  <XAxis dataKey="label" stroke="#9494A6" fontSize={12} tickLine={false} />
                  <YAxis stroke="#9494A6" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    formatter={(val) => [formatCurrency(val), '']}
                    contentStyle={{
                      backgroundColor: '#0D0915',
                      borderRadius: '12px',
                      border: '1px solid #2A2038',
                      color: '#F8FAFC',
                      fontSize: '12px',
                      boxShadow: '0 10px 15px -3px rgba(0,0,0,0.3)',
                    }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" />
                  <Bar dataKey="income" name="Income" fill="#34D399" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  <Bar dataKey="expense" name="Expense" fill="#FB7185" radius={[6, 6, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={activeMonthlyTrends} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#2A2038" />
                  <XAxis dataKey="label" stroke="#9494A6" fontSize={12} tickLine={false} />
                  <YAxis stroke="#9494A6" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    formatter={(val) => [formatCurrency(val), '']}
                    contentStyle={{
                      backgroundColor: '#0D0915',
                      borderRadius: '12px',
                      border: '1px solid #2A2038',
                      color: '#F8FAFC',
                      fontSize: '12px',
                      boxShadow: '0 10px 15px -3px rgba(0,0,0,0.3)',
                    }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" />
                  <Line
                    type="monotone"
                    dataKey="income"
                    name="Income"
                    stroke="#34D399"
                    strokeWidth={3}
                    dot={{ r: 4, strokeWidth: 2, fill: '#08060D' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="expense"
                    name="Expense"
                    stroke="#FB7185"
                    strokeWidth={3}
                    dot={{ r: 4, strokeWidth: 2, fill: '#08060D' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Category Breakdown Sections (Expenses & Income) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Expense Category Breakdown */}
        <div className="print-card bg-[#14101F] p-6 rounded-2xl border border-[#2A2038] shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#F8FAFC] tracking-tight">Expense by Category</h2>
              <p className="text-xs text-[#9494A6] mt-0.5">Allocation across expense classifications</p>
            </div>
            <span className="text-xs font-bold text-[#FB7185] bg-[#FB7185]/15 border border-[#FB7185]/30 px-2.5 py-1 rounded-full tabular-nums">
              Total: {formatCurrency(totalExpense)}
            </span>
          </div>

          <div className="min-h-[256px] w-full flex flex-col justify-center">
            {expenseCategories.length === 0 || totalExpense === 0 ? (
              <EmptyState
                title="No expense data"
                description="Category distributions appear after recording expenses."
              />
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={nonZeroExpenseCategories.length > 0 ? nonZeroExpenseCategories : expenseCategories}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={4}
                      dataKey="total"
                      nameKey="category_name"
                    >
                      {(nonZeroExpenseCategories.length > 0 ? nonZeroExpenseCategories : expenseCategories).map(
                        (_, index) => (
                          <Cell key={`expense-cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        )
                      )}
                    </Pie>
                    <Tooltip
                      formatter={(val) => [formatCurrency(val), 'Total Spent']}
                      contentStyle={{ backgroundColor: '#0D0915', borderRadius: '12px', border: '1px solid #2A2038', color: '#F8FAFC', fontSize: '12px' }}
                    />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Expense Category Table */}
          {expenseCategories.length > 0 && (
            <div className="overflow-x-auto pt-3 border-t border-[#2A2038]">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="text-[#9494A6] border-b border-[#2A2038] text-xs uppercase tracking-wider font-semibold">
                    <th className="pb-2.5 font-semibold">Category</th>
                    <th className="pb-2.5 text-right font-semibold">Amount</th>
                    <th className="pb-2.5 text-right font-semibold">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2A2038] text-[#B4B4C0]">
                  {expenseCategories.map((c, i) => {
                    const share = totalExpense > 0 ? ((parseFloat(c.total || 0) / totalExpense) * 100).toFixed(1) : '0.0';
                    return (
                      <tr key={c.category_id || i} className="hover:bg-[#1B1429] transition-colors">
                        <td className="py-2.5 flex items-center gap-2 font-medium text-[#F8FAFC]">
                          <span
                            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                            style={{ backgroundColor: COLORS[i % COLORS.length] }}
                          />
                          {c.category_name}
                        </td>
                        <td className="py-2.5 text-right font-bold text-[#FB7185] tabular-nums">
                          {formatCurrency(c.total || 0)}
                        </td>
                        <td className="py-2.5 text-right text-[#9494A6] font-semibold tabular-nums">{share}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Income Category Breakdown */}
        <div className="print-card bg-[#14101F] p-6 rounded-2xl border border-[#2A2038] shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#F8FAFC] tracking-tight">Income by Category</h2>
              <p className="text-xs text-[#9494A6] mt-0.5">Distribution across revenue streams</p>
            </div>
            <span className="text-xs font-bold text-[#34D399] bg-[#34D399]/15 border border-[#34D399]/30 px-2.5 py-1 rounded-full tabular-nums">
              Total: {formatCurrency(totalIncome)}
            </span>
          </div>

          <div className="min-h-[256px] w-full flex flex-col justify-center">
            {incomeCategories.length === 0 || totalIncome === 0 ? (
              <EmptyState
                title="No income data"
                description="Revenue sources will be visualized here upon recording income entries."
              />
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={nonZeroIncomeCategories.length > 0 ? nonZeroIncomeCategories : incomeCategories}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={4}
                      dataKey="total"
                      nameKey="category_name"
                    >
                      {(nonZeroIncomeCategories.length > 0 ? nonZeroIncomeCategories : incomeCategories).map(
                        (_, index) => (
                          <Cell key={`income-cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        )
                      )}
                    </Pie>
                    <Tooltip
                      formatter={(val) => [formatCurrency(val), 'Total Income']}
                      contentStyle={{ backgroundColor: '#0D0915', borderRadius: '12px', border: '1px solid #2A2038', color: '#F8FAFC', fontSize: '12px' }}
                    />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Income Category Table */}
          {incomeCategories.length > 0 && (
            <div className="overflow-x-auto pt-3 border-t border-[#2A2038]">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="text-[#9494A6] border-b border-[#2A2038] text-xs uppercase tracking-wider font-semibold">
                    <th className="pb-2.5 font-semibold">Category</th>
                    <th className="pb-2.5 text-right font-semibold">Amount</th>
                    <th className="pb-2.5 text-right font-semibold">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2A2038] text-[#B4B4C0]">
                  {incomeCategories.map((c, i) => {
                    const share = totalIncome > 0 ? ((parseFloat(c.total || 0) / totalIncome) * 100).toFixed(1) : '0.0';
                    return (
                      <tr key={c.category_id || i} className="hover:bg-[#1B1429] transition-colors">
                        <td className="py-2.5 flex items-center gap-2 font-medium text-[#F8FAFC]">
                          <span
                            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                            style={{ backgroundColor: COLORS[i % COLORS.length] }}
                          />
                          {c.category_name}
                        </td>
                        <td className="py-2.5 text-right font-bold text-[#34D399] tabular-nums">
                          {formatCurrency(c.total || 0)}
                        </td>
                        <td className="py-2.5 text-right text-[#9494A6] font-semibold tabular-nums">{share}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Recurring Transactions & Subscriptions Tracker Card */}
      {recurringTxs.length > 0 && (
        <div className="print-card bg-[#14101F] p-6 rounded-2xl border border-[#2A2038] shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HiOutlineRefresh className="text-[#A855F7]" size={18} aria-hidden="true" />
              <h2 className="text-base font-bold text-[#F8FAFC]">
                Detected Recurring Expenses & Subscriptions
              </h2>
            </div>
            <span className="text-xs text-[#B4B4C0]">
              {recurringTxs.length} recurring schedules
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
            {recurringTxs.map((sub, i) => (
              <div
                key={i}
                className="p-3.5 bg-[#0D0915] rounded-xl border border-[#2A2038] hover:border-[#8B5CF6]/40 transition-all flex items-start justify-between"
              >
                <div>
                  <h3 className="text-xs font-bold text-[#F8FAFC]">{sub.name}</h3>
                  <span className="text-xs text-[#C084FC] font-semibold">{sub.category}</span>
                  <p className="text-xs text-[#9494A6] mt-1">
                    Frequency: <span className="text-[#B4B4C0] font-semibold">{sub.frequency}</span>
                  </p>
                  <p className="text-xs text-[#9494A6]">
                    Next Expected: <span className="text-[#F8FAFC] font-medium">{sub.nextExpectedDate ? formatDate(sub.nextExpectedDate) : '—'}</span>
                  </p>
                </div>
                <span
                  className={`text-sm font-bold tabular-nums ${
                    sub.type === 'income' ? 'text-[#34D399]' : 'text-[#FB7185]'
                  }`}
                >
                  {formatCurrency(sub.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Savings Recommendations */}
      {recommendations.length > 0 && (
        <div className="print-card bg-[#14101F] p-6 rounded-2xl border border-[#2A2038] shadow-card space-y-3">
          <div className="flex items-center gap-2">
            <HiOutlineSparkles className="text-[#EC4899]" size={18} aria-hidden="true" />
            <h2 className="text-base font-bold text-[#F8FAFC]">Personalized Savings Suggestions</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {recommendations.map((rec, i) => (
              <div
                key={i}
                className="p-3.5 bg-[#0D0915] rounded-xl border border-[#2A2038] space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#F8FAFC]">{rec.title}</h3>
                  {rec.potentialSavings > 0 && (
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/30 tabular-nums">
                      +{formatCurrency(rec.potentialSavings)}/mo
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#B4B4C0] leading-relaxed">{rec.advice}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
