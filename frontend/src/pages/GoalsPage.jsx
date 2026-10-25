import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import GoalForm from '../components/GoalForm';
import SkeletonLoader from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';
import BackButton from '../components/BackButton';
import {
  HiOutlinePlus,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineFlag,
  HiOutlineCheckCircle,
  HiOutlineCalendar,
  HiOutlineX,
  HiOutlineCurrencyDollar,
  HiOutlineCheck,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { usePreferences } from '../context/PreferencesContext';

export default function GoalsPage() {
  const { formatCurrency, formatDate } = usePreferences();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(false);

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);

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

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this savings goal?')) return;
    try {
      await api.delete(`/goals/${id}`);
      toast.success('Goal deleted');
      fetchGoals();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete goal');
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
      const newCurrent = parseFloat(depositGoal.current_amount || 0) + addVal;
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
    const targetDate = new Date(g.target_date);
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
        <div className="bg-[#14101F] p-5 rounded-2xl border border-[#2A2038] shadow-card">
          <p className="text-xs text-[#71717A] font-semibold uppercase tracking-wider">
            Total Saved Towards Goals
          </p>
          <p className="text-2xl font-extrabold text-[#34D399] mt-1.5 tracking-tight">
            {formatCurrency(totalSaved)}
          </p>
          <p className="text-xs text-[#A1A1AA] mt-1">Across all active savings targets</p>
        </div>

        <div className="bg-[#14101F] p-5 rounded-2xl border border-[#2A2038] shadow-card">
          <p className="text-xs text-[#71717A] font-semibold uppercase tracking-wider">
            Total Target Portfolio
          </p>
          <p className="text-2xl font-extrabold text-[#F8FAFC] mt-1.5 tracking-tight">
            {formatCurrency(totalTarget)}
          </p>
          <p className="text-xs text-[#A1A1AA] mt-1">Combined milestone target</p>
        </div>

        <div className="bg-[#14101F] p-5 rounded-2xl border border-[#2A2038] shadow-card">
          <p className="text-xs text-[#71717A] font-semibold uppercase tracking-wider">
            Milestones Completed
          </p>
          <p className="text-2xl font-extrabold text-[#A855F7] mt-1.5 tracking-tight">
            {completedGoals} / {goals.length}
          </p>
          <p className="text-xs text-[#A1A1AA] mt-1">Financial milestones reached</p>
        </div>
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
            const formattedTargetDate = formatDate(g.target_date);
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
                        className="p-1.5 text-[#71717A] hover:text-[#A855F7] hover:bg-[#2A1747]/50 rounded-xl transition-all"
                        title="Edit Goal"
                      >
                        <HiOutlinePencil size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(g.id)}
                        className="p-1.5 text-[#71717A] hover:text-[#FB7185] hover:bg-[#FB7185]/10 rounded-xl transition-all"
                        title="Delete Goal"
                      >
                        <HiOutlineTrash size={16} />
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
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#08060D]/80 flex items-center justify-center p-4 backdrop-blur-md animate-fadeIn">
          <div className="bg-[#14101F] rounded-3xl max-w-md w-full p-6 shadow-2xl relative border border-[#2A2038] animate-modal-scale">
            <div className="flex justify-between items-center mb-5 pb-3.5 border-b border-[#2A2038]">
              <div>
                <h2 className="text-lg font-bold text-[#F8FAFC] tracking-tight">
                  {editingGoal ? 'Edit Savings Goal' : 'Create Savings Goal'}
                </h2>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Set target milestones and monitor financial progress
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-[#71717A] hover:text-[#F8FAFC] p-1.5 rounded-xl hover:bg-[#1B1429] transition-all"
              >
                <HiOutlineX size={18} />
              </button>
            </div>

            <GoalForm
              editData={editingGoal}
              onSaved={() => {
                setIsModalOpen(false);
                setEditingGoal(null);
                fetchGoals();
              }}
              onCancel={() => setIsModalOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Modal for Quick Deposit / Contribute */}
      {depositGoal && (
        <div className="fixed inset-0 z-50 bg-[#08060D]/80 flex items-center justify-center p-4 backdrop-blur-md animate-fadeIn">
          <div className="bg-[#14101F] rounded-3xl max-w-sm w-full p-6 shadow-2xl relative border border-[#2A2038] animate-modal-scale">
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-[#2A2038]">
              <div>
                <h3 className="text-base font-bold text-[#F8FAFC] tracking-tight">
                  Add to &ldquo;{depositGoal.name}&rdquo;
                </h3>
                <p className="text-xs text-[#A1A1AA] mt-0.5">Quickly contribute savings towards your milestone</p>
              </div>
              <button
                type="button"
                onClick={() => setDepositGoal(null)}
                className="text-[#71717A] hover:text-[#F8FAFC] p-1.5 rounded-xl hover:bg-[#1B1429] transition-all"
              >
                <HiOutlineX size={18} />
              </button>
            </div>

            <form onSubmit={handleDeposit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Amount to add (₹)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#71717A] font-semibold text-sm">
                    ₹
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="1000.00"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    className="w-full pl-8 pr-3.5 py-2.5 bg-[#0D0915] border border-[#2A2038] rounded-xl text-sm text-[#F8FAFC] placeholder-[#71717A] focus:outline-none focus:border-[#8B5CF6] transition-all font-medium"
                    required
                    autoFocus
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#2A2038]">
                <button
                  type="button"
                  onClick={() => setDepositGoal(null)}
                  className="px-4 py-2 text-sm font-medium text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1B1429] rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={depositLoading}
                  className="px-5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-90 rounded-xl shadow-sm transition-all disabled:opacity-50 active:scale-[0.98]"
                >
                  {depositLoading ? 'Saving...' : 'Add Contribution'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
