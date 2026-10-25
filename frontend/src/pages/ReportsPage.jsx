import { useState, useEffect } from 'react';
import api from '../api/axios';
import SkeletonLoader from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';
import BackButton from '../components/BackButton';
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
      toast.error('Failed to filter period analytics');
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
  const savingsRate = income > 0
    ? (((income - expense) / income) * 100).toFixed(1)
    : (activeSummary?.savingsRate ?? 0);

  // Net Worth (Known Liquidity + Allocated Goal Capital)
  const totalSavedInGoals = goals.reduce((acc, g) => acc + parseFloat(g.current_amount || 0), 0);
  const knownNetWorth = balance + totalSavedInGoals;

  const expenseCategories = categoryData.filter((c) => (c.type ? c.type === 'expense' : true));
  const incomeCategories = categoryData.filter((c) => c.type === 'income');

  const totalExpense = expenseCategories.reduce((acc, c) => acc + parseFloat(c.total || 0), 0);
  const totalIncome = incomeCategories.reduce((acc, c) => acc + parseFloat(c.total || 0), 0);

  const nonZeroExpenseCategories = expenseCategories.filter((c) => parseFloat(c.total || 0) > 0);
  const nonZeroIncomeCategories = incomeCategories.filter((c) => parseFloat(c.total || 0) > 0);

  const handleExportCsv = async () => {
    try {
      const response = await api.get('/transactions/export/csv', {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'financial_report_ledger.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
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
    <div className="space-y-6 print:text-black">
      {/* Back Navigation */}
      <div className="flex items-center print:hidden">
        <BackButton fallback="/dashboard" />
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-[#F8FAFC] tracking-tight">
              Financial Reports & Analytics
            </h1>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#2A1747] text-[#A855F7] border border-[#8B5CF6]/30">
              Audit Grade
            </span>
          </div>
          <p className="text-sm text-[#A1A1AA] mt-0.5">
            Comprehensive cash flow trends, category distributions, recurring subscriptions, and ledger analytics
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-[#14101F] border border-[#2A2038] hover:bg-[#1B1429] text-[#F8FAFC] rounded-xl text-xs sm:text-sm font-semibold transition active:scale-95"
            title="Print or Save PDF"
          >
            <HiOutlinePrinter size={17} className="text-[#A855F7]" />
            <span className="hidden sm:inline">Print / PDF</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:from-[#7C3AED] hover:to-[#BE185D] text-white rounded-xl text-xs sm:text-sm font-semibold shadow-glow-purple transition-all active:scale-[0.98]"
          >
            <HiOutlineDownload size={18} />
            Export Ledger (CSV)
          </button>
        </div>
      </div>

      {/* Advanced Custom Date Range Filter */}
      <div className="bg-[#14101F] p-4 rounded-2xl border border-[#2A2038] shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-[#A855F7] font-bold">
          <HiOutlineFilter size={16} />
          <span>Period Filtering</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="text-[#71717A]">From:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-[#0D0915] border border-[#2A2038] text-[#F8FAFC] rounded-xl px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#8B5CF6]"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[#71717A]">To:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-[#0D0915] border border-[#2A2038] text-[#F8FAFC] rounded-xl px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#8B5CF6]"
            />
          </div>
          <button
            type="button"
            disabled={(!startDate && !endDate) || advancedLoading}
            onClick={handleApplyDateFilter}
            className="px-3 py-1.5 bg-[#8B5CF6] hover:bg-[#7C3AED] text-white rounded-xl font-semibold shadow-sm disabled:opacity-40 transition"
          >
            {advancedLoading ? 'Filtering...' : 'Apply'}
          </button>
          {advancedData && (
            <button
              type="button"
              onClick={handleClearDateFilter}
              className="px-2.5 py-1.5 text-[#FB7185] hover:underline flex items-center gap-1"
            >
              <HiOutlineX size={14} /> Reset
            </button>
          )}
        </div>
      </div>

      {/* High Level KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#14101F] p-5 rounded-2xl border border-[#2A2038] shadow-card hover:border-[#8B5CF6]/40 transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#71717A] font-semibold uppercase tracking-wider">
              {advancedData ? 'Period Income' : 'Cumulative Income'}
            </span>
            <div className="p-2.5 bg-[#34D399]/15 text-[#34D399] rounded-xl border border-[#34D399]/30">
              <HiOutlineCash size={20} />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#34D399] mt-2 tracking-tight">
            {formatCurrency(income)}
          </p>
          <span className="text-[11px] font-medium text-[#71717A] mt-1 block">Registered receipts</span>
        </div>

        <div className="bg-[#14101F] p-5 rounded-2xl border border-[#2A2038] shadow-card hover:border-[#8B5CF6]/40 transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#71717A] font-semibold uppercase tracking-wider">
              {advancedData ? 'Period Expenses' : 'Cumulative Expenses'}
            </span>
            <div className="p-2.5 bg-[#FB7185]/15 text-[#FB7185] rounded-xl border border-[#FB7185]/30">
              <HiOutlineCreditCard size={20} />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#FB7185] mt-2 tracking-tight">
            {formatCurrency(expense)}
          </p>
          <span className="text-[11px] font-medium text-[#71717A] mt-1 block">Recorded debits</span>
        </div>

        <div className="bg-[#14101F] p-5 rounded-2xl border border-[#2A2038] shadow-card hover:border-[#8B5CF6]/40 transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#71717A] font-semibold uppercase tracking-wider">
              Net Surplus / Deficit
            </span>
            <div className="p-2.5 bg-[#8B5CF6]/15 text-[#8B5CF6] rounded-xl border border-[#8B5CF6]/30">
              <HiOutlineTrendingUp size={20} />
            </div>
          </div>
          <p
            className={`text-2xl font-extrabold mt-2 tracking-tight ${
              balance >= 0 ? 'text-[#8B5CF6]' : 'text-[#FB7185]'
            }`}
          >
            {formatCurrency(balance)}
          </p>
          <span className="text-[11px] font-medium text-[#71717A] mt-1 block">Net cash margin</span>
        </div>

        <div className="bg-[#14101F] p-5 rounded-2xl border border-[#2A2038] shadow-card hover:border-[#8B5CF6]/40 transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#71717A] font-semibold uppercase tracking-wider">
              Savings Rate
            </span>
            <div className="p-2.5 bg-[#EC4899]/15 text-[#EC4899] rounded-xl border border-[#EC4899]/30">
              <HiOutlineDocumentReport size={20} />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#EC4899] mt-2 tracking-tight">
            {savingsRate}%
          </p>
          <span className="text-[11px] font-medium text-[#71717A] mt-1 block">Income preserved</span>
        </div>
      </div>

      {/* Net Worth & Known Liquidity Snapshot Card */}
      <div className="bg-gradient-to-r from-[#14101F] via-[#1B1429] to-[#14101F] p-6 rounded-2xl border border-[#2A2038] shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#34D399]">
              ✦ Net Position Assessment
            </span>
            <span className="text-[10px] text-[#A1A1AA] bg-[#0D0915] border border-[#2A2038] px-2 py-0.5 rounded-full">
              Known Financial Data
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-[#F8FAFC] mt-1">
            Total Known Net Worth: {formatCurrency(knownNetWorth)}
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-1 max-w-xl">
            Calculated strictly from supported records: Liquid Surplus ({formatCurrency(balance)}) + Active Milestone Capital ({formatCurrency(totalSavedInGoals)}). External debt or unrecorded real estate is excluded.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs flex-shrink-0">
          <div className="p-3 bg-[#0D0915] rounded-xl border border-[#2A2038] text-center">
            <span className="text-[#71717A] text-[10px] block">Cash Surplus</span>
            <span className="font-bold text-[#34D399]">{formatCurrency(balance)}</span>
          </div>
          <div className="p-3 bg-[#0D0915] rounded-xl border border-[#2A2038] text-center">
            <span className="text-[#71717A] text-[10px] block">Goal Reserves</span>
            <span className="font-bold text-[#A855F7]">{formatCurrency(totalSavedInGoals)}</span>
          </div>
        </div>
      </div>

      {/* Trend Chart (Bar or Line toggle) */}
      <div className="bg-[#14101F] p-6 rounded-2xl border border-[#2A2038] shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-base font-bold text-[#F8FAFC] tracking-tight">Monthly Cash Flow Trend</h2>
            <p className="text-xs text-[#71717A] mt-0.5">Compare incoming vs outgoing capital over rolling months</p>
          </div>
          <div className="inline-flex rounded-xl border border-[#2A2038] p-1 bg-[#0D0915] text-xs font-semibold">
            <button
              type="button"
              onClick={() => setChartType('bar')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                chartType === 'bar'
                  ? 'bg-[#2A1747] text-[#F8FAFC] border border-[#8B5CF6]/40 shadow-sm'
                  : 'text-[#71717A] hover:text-[#F8FAFC]'
              }`}
            >
              Bar Chart
            </button>
            <button
              type="button"
              onClick={() => setChartType('line')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                chartType === 'line'
                  ? 'bg-[#2A1747] text-[#F8FAFC] border border-[#8B5CF6]/40 shadow-sm'
                  : 'text-[#71717A] hover:text-[#F8FAFC]'
              }`}
            >
              Line Chart
            </button>
          </div>
        </div>

        <div className="h-80 w-full">
          {monthlyTrends.length === 0 ? (
            <EmptyState
              title="No historical trend data"
              description="Historical monthly trends will plot here as transactions accumulate across multiple months."
            />
          ) : chartType === 'bar' ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTrends} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#2A2038" />
                <XAxis dataKey="label" stroke="#71717A" fontSize={12} tickLine={false} />
                <YAxis stroke="#71717A" fontSize={12} tickLine={false} axisLine={false} />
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
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrends} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#2A2038" />
                <XAxis dataKey="label" stroke="#71717A" fontSize={12} tickLine={false} />
                <YAxis stroke="#71717A" fontSize={12} tickLine={false} axisLine={false} />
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
          )}
        </div>
      </div>

      {/* Category Breakdown Sections (Expenses & Income) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Expense Category Breakdown */}
        <div className="bg-[#14101F] p-6 rounded-2xl border border-[#2A2038] shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#F8FAFC] tracking-tight">Expense by Category</h2>
              <p className="text-xs text-[#71717A] mt-0.5">Allocation across expense classifications</p>
            </div>
            <span className="text-xs font-bold text-[#FB7185] bg-[#FB7185]/15 border border-[#FB7185]/30 px-2.5 py-1 rounded-full">
              Total: {formatCurrency(totalExpense)}
            </span>
          </div>

          <div className="h-64 w-full">
            {expenseCategories.length === 0 || totalExpense === 0 ? (
              <EmptyState
                title="No expense data"
                description="Category distributions appear after recording expenses."
              />
            ) : (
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
            )}
          </div>

          {/* Expense Category Table */}
          {expenseCategories.length > 0 && (
            <div className="overflow-x-auto pt-3 border-t border-[#2A2038]">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="text-[#71717A] border-b border-[#2A2038] text-[11px] uppercase tracking-wider font-semibold">
                    <th className="pb-2.5 font-semibold">Category</th>
                    <th className="pb-2.5 text-right font-semibold">Amount</th>
                    <th className="pb-2.5 text-right font-semibold">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2A2038] text-[#A1A1AA]">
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
                        <td className="py-2.5 text-right font-bold text-[#FB7185]">
                          {formatCurrency(c.total || 0)}
                        </td>
                        <td className="py-2.5 text-right text-[#71717A] font-semibold">{share}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Income Category Breakdown */}
        <div className="bg-[#14101F] p-6 rounded-2xl border border-[#2A2038] shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#F8FAFC] tracking-tight">Income by Category</h2>
              <p className="text-xs text-[#71717A] mt-0.5">Distribution across revenue streams</p>
            </div>
            <span className="text-xs font-bold text-[#34D399] bg-[#34D399]/15 border border-[#34D399]/30 px-2.5 py-1 rounded-full">
              Total: {formatCurrency(totalIncome)}
            </span>
          </div>

          <div className="h-64 w-full">
            {incomeCategories.length === 0 || totalIncome === 0 ? (
              <EmptyState
                title="No income data"
                description="Revenue sources will be visualized here upon recording income entries."
              />
            ) : (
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
            )}
          </div>

          {/* Income Category Table */}
          {incomeCategories.length > 0 && (
            <div className="overflow-x-auto pt-3 border-t border-[#2A2038]">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="text-[#71717A] border-b border-[#2A2038] text-[11px] uppercase tracking-wider font-semibold">
                    <th className="pb-2.5 font-semibold">Category</th>
                    <th className="pb-2.5 text-right font-semibold">Amount</th>
                    <th className="pb-2.5 text-right font-semibold">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2A2038] text-[#A1A1AA]">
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
                        <td className="py-2.5 text-right font-bold text-[#34D399]">
                          {formatCurrency(c.total || 0)}
                        </td>
                        <td className="py-2.5 text-right text-[#71717A] font-semibold">{share}%</td>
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
        <div className="bg-[#14101F] p-6 rounded-2xl border border-[#2A2038] shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HiOutlineRefresh className="text-[#A855F7]" size={18} />
              <h2 className="text-base font-bold text-[#F8FAFC]">
                Detected Recurring Expenses & Subscriptions
              </h2>
            </div>
            <span className="text-[11px] text-[#A1A1AA]">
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
                  <span className="text-[10px] text-[#A855F7] font-semibold">{sub.category}</span>
                  <p className="text-[11px] text-[#71717A] mt-1">
                    Frequency: <span className="text-[#A1A1AA] font-semibold">{sub.frequency}</span>
                  </p>
                  <p className="text-[11px] text-[#71717A]">
                    Next Expected: <span className="text-[#F8FAFC] font-medium">{sub.nextExpectedDate ? formatDate(sub.nextExpectedDate) : '—'}</span>
                  </p>
                </div>
                <span
                  className={`text-sm font-bold ${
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
        <div className="bg-[#14101F] p-6 rounded-2xl border border-[#2A2038] shadow-card space-y-3">
          <div className="flex items-center gap-2">
            <HiOutlineSparkles className="text-[#EC4899]" size={18} />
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
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/30">
                      +{formatCurrency(rec.potentialSavings)}/mo
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#A1A1AA] leading-relaxed">{rec.advice}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
