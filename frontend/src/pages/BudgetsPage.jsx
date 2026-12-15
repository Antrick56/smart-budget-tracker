import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import BudgetForm from '../components/BudgetForm';
import SkeletonLoader from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';
import BackButton from '../components/BackButton';
import { Modal, ConfirmDialog } from '../components/ui';
import {
  HiOutlinePlus,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineExclamation,
  HiOutlineCheckCircle,
  HiOutlineChartPie,
  HiOutlineBell,
  HiOutlineShieldCheck,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { usePreferences } from '../context/PreferencesContext';

export default function BudgetsPage() {
  const { formatCurrency } = usePreferences();
  const currentDate = new Date();
  const [month, setMonth] = useState(currentDate.getMonth() + 1);
  const [year, setYear] = useState(currentDate.getFullYear());
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(false);

  // Modal & Confirm state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [deletingBudgetId, setDeletingBudgetId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchBudgets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/budgets', { params: { month, year } });
      setBudgets(res.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load budgets');
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets]);

  const handleEdit = (b) => {
    setEditingBudget(b);
    setIsModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deletingBudgetId) return;
    setIsDeleting(true);
    try {
      await api.delete(`/budgets/${deletingBudgetId}`);
      toast.success('Budget deleted');
      setDeletingBudgetId(null);
      fetchBudgets();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete budget');
    } finally {
      setIsDeleting(false);
    }
  };

  const totalBudgeted = budgets.reduce((acc, b) => acc + parseFloat(b.limit_amount || 0), 0);
  const totalSpent = budgets.reduce((acc, b) => acc + parseFloat(b.spent || 0), 0);
  const overallPercentage = totalBudgeted > 0 ? Math.round((totalSpent / totalBudgeted) * 100) : 0;

  // Determine budget status and styling based on 5 tiers
  const getBudgetTier = (utilization) => {
    if (utilization > 100) {
      return {
        label: 'Exceeded',
        color: 'text-[#FB7185]',
        bg: 'bg-[#FB7185]/15',
        border: 'border-[#FB7185]/30',
        bar: 'bg-[#FB7185]',
      };
    }
    if (utilization >= 90) {
      return {
        label: 'Critical',
        color: 'text-[#DB2777]',
        bg: 'bg-[#DB2777]/15',
        border: 'border-[#DB2777]/30',
        bar: 'bg-gradient-to-r from-[#DB2777] to-[#FB7185]',
      };
    }
    if (utilization >= 75) {
      return {
        label: 'Warning',
        color: 'text-[#FBBF24]',
        bg: 'bg-[#FBBF24]/15',
        border: 'border-[#FBBF24]/30',
        bar: 'bg-[#FBBF24]',
      };
    }
    if (utilization >= 50) {
      return {
        label: 'Moderate',
        color: 'text-[#A855F7]',
        bg: 'bg-[#A855F7]/15',
        border: 'border-[#A855F7]/30',
        bar: 'bg-gradient-to-r from-[#8B5CF6] to-[#A855F7]',
      };
    }
    return {
      label: 'Healthy',
      color: 'text-[#34D399]',
      bg: 'bg-[#34D399]/15',
      border: 'border-[#34D399]/30',
      bar: 'bg-[#34D399]',
    };
  };

  // Collect active budget alerts
  const budgetAlerts = budgets
    .map((b) => {
      const limit = parseFloat(b.limit_amount || 0);
      const spent = parseFloat(b.spent || 0);
      const utilization = limit > 0 ? Math.round((spent / limit) * 100) : 0;
      return { ...b, limit, spent, utilization, tier: getBudgetTier(utilization) };
    })
    .filter((b) => b.utilization >= 75);

  const months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];

  const baseYear = currentDate.getFullYear();
  const yearOptions = Array.from(
    new Set([baseYear - 2, baseYear - 1, baseYear, baseYear + 1, baseYear + 2, year])
  ).sort((a, b) => a - b);

  return (
    <div className="space-y-6">
      {/* Back Navigation */}
      <div className="flex items-center">
        <BackButton fallback="/dashboard" />
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-[#F8FAFC] tracking-tight">Monthly Budgets</h1>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#2A1747] text-[#A855F7] border border-[#8B5CF6]/30">
              {budgets.length} active
            </span>
          </div>
          <p className="text-sm text-[#A1A1AA] mt-0.5">
            Set spending caps per category and track utilization tiers in real time
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setEditingBudget(null);
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:from-[#7C3AED] hover:to-[#BE185D] text-white rounded-xl text-sm font-semibold shadow-glow-purple transition-all active:scale-[0.98]"
          >
            <HiOutlinePlus size={18} />
            Set Budget
          </button>
        </div>
      </div>

      {/* Active Budget Alerts Notification Banner */}
      {budgetAlerts.length > 0 && (
        <div className="p-4 bg-[#14101F] rounded-2xl border border-[#FB7185]/30 space-y-2.5 animate-fade-in shadow-card">
          <div className="flex items-center gap-2 text-xs font-bold text-[#FB7185]">
            <HiOutlineBell size={16} />
            <span>Active Spending Threshold Alerts ({budgetAlerts.length})</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {budgetAlerts.map((al) => (
              <div
                key={al.id}
                className="p-3 bg-[#0D0915] rounded-xl border border-[#2A2038] flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-bold text-[#F8FAFC]">{al.category_name}</span>
                  <p className="text-[11px] text-[#A1A1AA] mt-0.5">
                    {formatCurrency(al.spent)} / {formatCurrency(al.limit)} (
                    {al.utilization}% used)
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full font-bold text-[10px] uppercase border ${al.tier.bg} ${al.tier.color} ${al.tier.border}`}
                >
                  {al.tier.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Month / Year Selector & Overall Summary Health Card */}
      <div className="bg-[#14101F] rounded-2xl border border-[#2A2038] shadow-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#2A2038]">
          <div className="flex items-center gap-3">
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="bg-[#0D0915] border border-[#2A2038] rounded-xl px-3.5 py-2 text-sm font-semibold text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6] transition-all cursor-pointer"
            >
              {months.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="bg-[#0D0915] border border-[#2A2038] rounded-xl px-3.5 py-2 text-sm font-semibold text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6] transition-all cursor-pointer"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-4 sm:gap-6 text-sm">
            <div>
              <span className="text-[#71717A] block text-xs font-medium">Total Cap</span>
              <span className="font-bold text-[#F8FAFC] text-base">{formatCurrency(totalBudgeted)}</span>
            </div>
            <div>
              <span className="text-[#71717A] block text-xs font-medium">Total Spent</span>
              <span className={`font-bold text-base ${totalSpent > totalBudgeted ? 'text-[#FB7185]' : 'text-[#F8FAFC]'}`}>
                {formatCurrency(totalSpent)}
              </span>
            </div>
            <div>
              <span className="text-[#71717A] block text-xs font-medium">Utilization</span>
              <span
                className={`font-bold text-base ${
                  overallPercentage > 100
                    ? 'text-[#FB7185]'
                    : overallPercentage >= 90
                    ? 'text-[#DB2777]'
                    : overallPercentage >= 75
                    ? 'text-[#FBBF24]'
                    : 'text-[#34D399]'
                }`}
              >
                {overallPercentage}%
              </span>
            </div>
          </div>
        </div>

        {/* Global Progress Bar */}
        <div>
          <div className="flex justify-between items-center text-xs font-medium text-[#A1A1AA] mb-2">
            <span>Overall Monthly Budget Consumption</span>
            <span>
              {overallPercentage > 100
                ? 'Exceeded Budget Limit'
                : overallPercentage >= 90
                ? 'Critical Spending Alert'
                : overallPercentage >= 75
                ? 'Approaching Limit'
                : overallPercentage >= 50
                ? 'Moderate Spending'
                : 'Healthy Spending'}
            </span>
          </div>
          <div className="w-full bg-[#0D0915] rounded-full h-3 overflow-hidden p-0.5 border border-[#2A2038]">
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out ${
                overallPercentage > 100
                  ? 'bg-[#FB7185]'
                  : overallPercentage >= 90
                  ? 'bg-gradient-to-r from-[#DB2777] to-[#FB7185]'
                  : overallPercentage >= 75
                  ? 'bg-[#FBBF24]'
                  : overallPercentage >= 50
                  ? 'bg-gradient-to-r from-[#8B5CF6] to-[#A855F7]'
                  : 'bg-[#34D399]'
              }`}
              style={{ width: `${Math.min(100, overallPercentage)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Category Budgets Grid */}
      {loading ? (
        <SkeletonLoader type="card" count={6} />
      ) : budgets.length === 0 ? (
        <EmptyState
          icon={HiOutlineChartPie}
          title={`No budgets configured for ${months.find((m) => m.value === month)?.label} ${year}`}
          description="Create spending caps for your expense categories to prevent overspending and receive automated threshold alerts."
          actionLabel="Set Budget"
          onAction={() => {
            setEditingBudget(null);
            setIsModalOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {budgets.map((b) => {
            const limit = parseFloat(b.limit_amount || 0);
            const spent = parseFloat(b.spent || 0);
            const remaining = b.remaining !== undefined ? b.remaining : limit - spent;
            const percentage =
              b.utilization !== undefined
                ? b.utilization
                : limit > 0
                ? Math.round((spent / limit) * 100)
                : 0;

            const tier = getBudgetTier(percentage);

            return (
              <div
                key={b.id}
                className="bg-[#14101F] rounded-2xl p-5 border border-[#2A2038] hover:border-[#8B5CF6]/50 hover:bg-[#1B1429] transition-all duration-200 flex flex-col justify-between group shadow-card"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#F8FAFC] text-base tracking-tight">
                        {b.category_name}
                      </span>
                      <span
                        className={`flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border uppercase ${tier.bg} ${tier.color} ${tier.border}`}
                      >
                        {tier.label === 'Exceeded' || tier.label === 'Critical' ? (
                          <HiOutlineExclamation size={13} />
                        ) : (
                          <HiOutlineCheckCircle size={13} />
                        )}
                        {tier.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleEdit(b)}
                        className="p-2 text-[#9494A6] hover:text-[#A855F7] hover:bg-[#2A1747]/50 rounded-xl transition-all"
                        title="Edit Budget"
                        aria-label={`Edit ${b.category_name} budget`}
                      >
                        <HiOutlinePencil size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingBudgetId(b.id)}
                        className="p-2 text-[#9494A6] hover:text-[#FB7185] hover:bg-[#FB7185]/10 rounded-xl transition-all"
                        title="Delete Budget"
                        aria-label={`Delete ${b.category_name} budget`}
                      >
                        <HiOutlineTrash size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Limit vs Spent info */}
                  <div className="flex justify-between items-baseline text-sm mb-2.5">
                    <span className="text-[#A1A1AA] font-medium text-xs">
                      Used:{' '}
                      <strong
                        className={`text-sm font-bold ${
                          percentage > 100 ? 'text-[#FB7185]' : 'text-[#F8FAFC]'
                        }`}
                      >
                        {formatCurrency(spent)}
                      </strong>
                    </span>
                    <span className="text-xs text-[#71717A]">
                      Limit: {formatCurrency(limit)}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full bg-[#0D0915] border border-[#2A2038]/50 rounded-full h-2.5 mb-2.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ease-out ${tier.bar}`}
                      style={{ width: `${Math.min(100, percentage)}%` }}
                    />
                  </div>

                  <div className="flex justify-between items-center text-xs text-[#71717A]">
                    <span className="font-semibold text-[#A1A1AA]">{percentage}% used</span>
                    <span
                      className={`font-medium ${
                        remaining < 0 ? 'text-[#FB7185]' : 'text-[#A1A1AA]'
                      }`}
                    >
                      {remaining >= 0
                        ? `${formatCurrency(remaining)} remaining`
                        : `${formatCurrency(Math.abs(remaining))} over budget`}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal for Add / Edit Budget (shared accessible dialog + clears editingBudget cleanly) */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingBudget(null);
        }}
        title={editingBudget ? 'Update Budget Cap' : 'Set Category Budget'}
        subtitle="Define spending threshold for the selected calendar month"
        icon={HiOutlineChartPie}
      >
        <BudgetForm
          defaultMonth={month}
          defaultYear={year}
          editData={editingBudget}
          onSaved={() => {
            setIsModalOpen(false);
            setEditingBudget(null);
            fetchBudgets();
          }}
          onCancel={() => {
            setIsModalOpen(false);
            setEditingBudget(null);
          }}
        />
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deletingBudgetId)}
        onClose={() => setDeletingBudgetId(null)}
        onConfirm={confirmDelete}
        title="Delete Budget Cap"
        message="Are you sure you want to remove this category budget limit for the selected month?"
        confirmLabel="Delete Budget"
        loading={isDeleting}
      />
    </div>
  );
}
