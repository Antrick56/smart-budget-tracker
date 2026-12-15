import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import GoalForm from '../components/GoalForm';
import SkeletonLoader from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';
import BackButton from '../components/BackButton';
import { Modal, ConfirmDialog, KpiCard, FormField, Input, Button } from '../components/ui';
import {
  HiOutlinePlus,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineFlag,
  HiOutlineCheckCircle,
  HiOutlineCalendar,
  HiOutlineCurrencyDollar,
  HiOutlineCheck,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { usePreferences } from '../context/PreferencesContext';

export default function GoalsPage() {
  const { formatCurrency, formatDate, currencySymbol } = usePreferences();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(false);

  // Modals & Delete Confirm
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [deletingGoalId, setDeletingGoalId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Quick Deposit modal
  const [depositGoal, setDepositGoal] = useState(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositLoading, setDepositLoading] = useState(false);

  const fetchGoals = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/goals');
      setGoals(res.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load goals');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  const handleEdit = (g) => {
    setEditingGoal(g);
    setIsModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deletingGoalId) return;
    setIsDeleting(true);
    try {
      await api.delete(`/goals/${deletingGoalId}`);
      toast.success('Goal deleted');
      setDeletingGoalId(null);
      fetchGoals();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete goal');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeposit = async (e) => {
    e.preventDefault();
    const addVal = parseFloat(depositAmount);
    if (isNaN(addVal) || addVal <= 0) {
      toast.error('Please enter a valid positive amount to contribute');
      return;
    }

    setDepositLoading(true);
    try {
      const currentVal = parseFloat(depositGoal.current_amount || 0);
      const newCurrent = Math.round((currentVal + addVal + Number.EPSILON) * 100) / 100;
      await api.put(`/goals/${depositGoal.id}`, {
        current_amount: newCurrent,
      });
      toast.success(`Added ${formatCurrency(addVal)} to "${depositGoal.name}"!`);
      setDepositGoal(null);
      setDepositAmount('');
      fetchGoals();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update goal amount');
    } finally {
      setDepositLoading(false);
    }
  };

  const totalTarget = goals.reduce((acc, g) => acc + parseFloat(g.target_amount || 0), 0);
  const totalSaved = goals.reduce((acc, g) => acc + parseFloat(g.current_amount || 0), 0);
  const completedGoals = goals.filter((g) => {
    const target = parseFloat(g.target_amount || 0);
    const current = parseFloat(g.current_amount || 0);
    const progress = g.progress !== undefined ? g.progress : target > 0 ? (current / target) * 100 : 0;
    return progress >= 100;
  }).length;

  // Derive pacing status (On track, Needs attention, Insufficient data)
  const getPacingStatus = (g) => {
    const target = parseFloat(g.target_amount || 0);
    const current = parseFloat(g.current_amount || 0);
    if (target <= 0) return { label: 'Insufficient data', color: 'text-[#71717A]' };
    if (current >= target) return { label: 'Completed', color: 'text-[#34D399]' };

    if (!g.target_date) {
      return current > 0
        ? { label: 'In Progress', color: 'text-[#A855F7]' }
        : { label: 'Insufficient data', color: 'text-[#71717A]' };
    }

    const now = new Date();
    const dateStr = String(g.target_date).split('T')[0];
    const targetDate = new Date(`${dateStr}T23:59:59`);
    const diffDays = (targetDate - now) / (1000 * 60 * 60 * 24);

    if (diffDays < 0) {
      return { label: 'Deadline Passed', color: 'text-[#FB7185]' };
    }

    const progress = (current / target) * 100;
    if (diffDays < 30 && progress < 60) {
      return { label: 'Needs attention', color: 'text-[#FBBF24]' };
    }
    if (progress >= 40 || diffDays >= 60) {
      return { label: 'On track', color: 'text-[#34D399]' };
    }

    return { label: 'Needs attention', color: 'text-[#FBBF24]' };
  };

  // Calculate dynamic 4 milestone checkpoints for a goal
  const calculateMilestones = (targetAmount, currentAmount) => {
    const fractions = [0.25, 0.5, 0.75, 1.0];
    return fractions.map((f) => {
      const milestoneVal = Math.round(targetAmount * f);
      const reached = currentAmount >= milestoneVal;
      return {
        percent: Math.round(f * 100),
        amount: milestoneVal,
        reached,
      };
    });
  };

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
            <h1 className="text-2xl font-bold text-[#F8FAFC] tracking-tight">Financial Goals</h1>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#2A1747] text-[#A855F7] border border-[#8B5CF6]/30">
              {goals.length} targets
            </span>
          </div>
          <p className="text-sm text-[#A1A1AA] mt-0.5">
            Track and achieve your savings targets with dynamic milestone checkpoints
          </p>
        </div>
        <div>
          <button
            type="button"
            onClick={() => {
              setEditingGoal(null);
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:from-[#7C3AED] hover:to-[#BE185D] text-white rounded-xl text-sm font-semibold shadow-glow-purple transition-all active:scale-[0.98]"
          >
            <HiOutlinePlus size={18} />
            Create New Goal
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <KpiCard
          title="Total Saved Towards Goals"
          value={formatCurrency(totalSaved)}
          subtitle="Across all active savings targets"
          icon={HiOutlineCurrencyDollar}
          accent="emerald"
          valueTone="emerald"
        />
        <KpiCard
          title="Total Target Portfolio"
          value={formatCurrency(totalTarget)}
          subtitle="Combined milestone target"
          icon={HiOutlineFlag}
          accent="purple"
        />
        <KpiCard
          title="Milestones Completed"
          value={`${completedGoals} / ${goals.length}`}
          subtitle="Financial milestones reached"
          icon={HiOutlineCheckCircle}
          accent="purple"
          valueTone="purple"
        />
      </div>

      {/* Goals Grid */}
      {loading ? (
        <SkeletonLoader type="card" count={6} />
      ) : goals.length === 0 ? (
        <EmptyState
          icon={HiOutlineFlag}
          title="No savings goals created yet"
          description="Create savings targets for vacations, emergency reserves, vehicles, or major purchases to visualize milestone pacing."
          actionLabel="Create New Goal"
          onAction={() => {
            setEditingGoal(null);
            setIsModalOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {goals.map((g) => {
            const target = parseFloat(g.target_amount || 0);
            const current = parseFloat(g.current_amount || 0);
            const progress =
              g.progress !== undefined
                ? g.progress
                : target > 0
                ? Math.min(100, Math.round((current / target) * 100))
                : 0;
            const isCompleted = progress >= 100;
            const remaining = Math.max(0, target - current);
            const formattedTargetDate = g.target_date ? formatDate(g.target_date) : '';
            const pacing = getPacingStatus(g);
            const milestones = calculateMilestones(target, current);

            return (
              <div
                key={g.id}
                className="bg-[#14101F] rounded-2xl p-5 border border-[#2A2038] hover:border-[#8B5CF6]/50 hover:bg-[#1B1429] transition-all duration-200 flex flex-col justify-between group shadow-card"
              >
                <div>
                  <div className="flex items-center justify-between mb-3.5">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-[#F8FAFC] text-base tracking-tight">{g.name}</h3>
                      {isCompleted ? (
                        <span className="flex items-center gap-1 text-[11px] bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/30 font-semibold px-2 py-0.5 rounded-full">
                          <HiOutlineCheckCircle size={13} /> Completed
                        </span>
                      ) : (
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#0D0915] border border-[#2A2038] ${pacing.color}`}
                        >
                          {pacing.label}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleEdit(g)}
                        className="p-2 text-[#9494A6] hover:text-[#A855F7] hover:bg-[#2A1747]/50 rounded-xl transition-all"
                        title="Edit Goal"
                        aria-label={`Edit ${g.name}`}
                      >
                        <HiOutlinePencil size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingGoalId(g.id)}
                        className="p-2 text-[#9494A6] hover:text-[#FB7185] hover:bg-[#FB7185]/10 rounded-xl transition-all"
                        title="Delete Goal"
                        aria-label={`Delete ${g.name}`}
                      >
                        <HiOutlineTrash size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-between items-baseline text-sm mb-2">
                    <span className="text-[#A1A1AA] font-medium text-xs">
                      Saved:{' '}
                      <strong className="text-sm font-bold text-[#34D399]">
                        {formatCurrency(current)}
                      </strong>
                    </span>
                    <span className="text-xs text-[#71717A]">
                      Target: {formatCurrency(target)}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full bg-[#0D0915] border border-[#2A2038]/50 rounded-full h-2.5 mb-2.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ease-out ${
                        isCompleted ? 'bg-[#34D399]' : 'bg-gradient-to-r from-[#8B5CF6] to-[#EC4899]'
                      }`}
                      style={{ width: `${Math.min(100, progress)}%` }}
                    />
                  </div>

                  <div className="flex justify-between items-center text-xs text-[#71717A] mb-3">
                    <span className="font-semibold text-[#A1A1AA]">{progress}% reached</span>
                    {formattedTargetDate && (
                      <span className="flex items-center gap-1 text-[#71717A] font-medium text-[11px]">
                        <HiOutlineCalendar size={13} /> {formattedTargetDate}
                      </span>
                    )}
                  </div>

                  {/* Dynamic Milestone Visualization Checkpoints */}
                  <div className="p-2.5 bg-[#0D0915] rounded-xl border border-[#2A2038] mb-3 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#71717A] block">
                      Milestone Checkpoints
                    </span>
                    <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                      {milestones.map((m, idx) => (
                        <div
                          key={idx}
                          className={`flex items-center gap-1.5 ${
                            m.reached ? 'text-[#34D399] font-semibold' : 'text-[#71717A]'
                          }`}
                        >
                          <span
                            className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] ${
                              m.reached
                                ? 'bg-[#34D399] text-[#08060D]'
                                : 'border border-[#71717A] text-transparent'
                            }`}
                          >
                            {m.reached ? <HiOutlineCheck size={10} className="stroke-[3]" /> : '○'}
                          </span>
                          <span>{formatCurrency(m.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#2A2038] flex items-center justify-between">
                  <span className="text-xs text-[#A1A1AA] font-medium">
                    {remaining > 0
                      ? `${formatCurrency(remaining)} left`
                      : 'Milestone reached!'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setDepositGoal(g);
                      setDepositAmount('');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#2A1747] text-[#A855F7] hover:bg-[#8B5CF6] hover:text-white border border-[#8B5CF6]/30 rounded-xl text-xs font-semibold transition-all active:scale-[0.98]"
                  >
                    <HiOutlineCurrencyDollar size={15} /> Contribute
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal for Add / Edit Goal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingGoal(null);
        }}
        title={editingGoal ? 'Edit Savings Goal' : 'Create Savings Goal'}
        subtitle="Set target milestones and monitor financial progress"
        icon={HiOutlineFlag}
      >
        <GoalForm
          editData={editingGoal}
          onSaved={() => {
            setIsModalOpen(false);
            setEditingGoal(null);
            fetchGoals();
          }}
          onCancel={() => {
            setIsModalOpen(false);
            setEditingGoal(null);
          }}
        />
      </Modal>

      {/* Modal for Quick Deposit / Contribute */}
      <Modal
        isOpen={Boolean(depositGoal)}
        onClose={() => setDepositGoal(null)}
        title={`Add to "${depositGoal?.name || ''}"`}
        subtitle="Contribute savings towards your milestone"
        icon={HiOutlineCurrencyDollar}
        size="sm"
      >
        <form onSubmit={handleDeposit} className="space-y-4">
          <FormField label={`Amount to add (${currencySymbol})`} htmlFor="goal-deposit-amount" required>
            <Input
              id="goal-deposit-amount"
              type="number"
              step="0.01"
              min="0.01"
              prefix={currencySymbol}
              placeholder="1000.00"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              required
              autoFocus
            />
          </FormField>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#2A2038]">
            <Button variant="secondary" onClick={() => setDepositGoal(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={depositLoading}>
              {depositLoading ? 'Saving...' : 'Add Contribution'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deletingGoalId)}
        onClose={() => setDeletingGoalId(null)}
        onConfirm={confirmDelete}
        title="Delete Savings Goal"
        message="Are you sure you want to delete this savings goal and its milestone progress?"
        confirmLabel="Delete Goal"
        loading={isDeleting}
      />
    </div>
  );
}
