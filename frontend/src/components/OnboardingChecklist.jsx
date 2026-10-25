import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  HiOutlineCheck,
  HiOutlineChevronDown,
  HiOutlineChevronUp,
  HiOutlineSparkles,
  HiOutlineX,
} from 'react-icons/hi';

export default function OnboardingChecklist({
  hasCategories,
  hasTransactions,
  hasBudgets,
  hasGoals,
  userId,
}) {
  const storageKey = `onboarding_dismissed_${userId || 'guest'}`;

  const [dismissed, setDismissed] = useState(() => {
    return localStorage.getItem(storageKey) === 'true';
  });

  const [collapsed, setCollapsed] = useState(false);

  const steps = [
    {
      id: 'cat',
      label: 'Create your first category',
      description: 'Organize your income and expense buckets',
      done: Boolean(hasCategories),
      link: '/categories',
    },
    {
      id: 'tx',
      label: 'Add your first transaction',
      description: 'Record an income receipt or debit expense with hash proof',
      done: Boolean(hasTransactions),
      link: '/transactions',
    },
    {
      id: 'budget',
      label: 'Set your first monthly budget',
      description: 'Establish spending limits to curb overspending',
      done: Boolean(hasBudgets),
      link: '/budgets',
    },
    {
      id: 'goal',
      label: 'Create your first financial goal',
      description: 'Set milestones for emergency reserves or major purchases',
      done: Boolean(hasGoals),
      link: '/goals',
    },
  ];

  const completedCount = steps.filter((s) => s.done).length;
  const progressPct = Math.round((completedCount / steps.length) * 100);

  // If all completed, auto dismiss after state is saved, unless user re-opens
  const allCompleted = completedCount === steps.length;

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem(storageKey, 'true');
  };

  if (dismissed && !allCompleted) {
    return (
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            setDismissed(false);
            localStorage.removeItem(storageKey);
          }}
          className="text-xs text-[#A855F7] hover:underline inline-flex items-center gap-1 font-semibold"
        >
          <HiOutlineSparkles size={14} /> Resume Onboarding Checklist ({progressPct}%)
        </button>
      </div>
    );
  }

  if (dismissed && allCompleted) return null;

  return (
    <div className="bg-gradient-to-r from-[#14101F] via-[#1B1429] to-[#14101F] rounded-2xl border border-[#2A2038] p-5 shadow-card transition-all animate-fade-in relative overflow-hidden">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#8B5CF6] to-[#DB2777] text-white flex items-center justify-center font-bold text-sm shadow-glow-purple">
            {progressPct}%
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#F8FAFC] tracking-tight flex items-center gap-2">
              Welcome to BudgetTracker
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#2A1747] text-[#A855F7] border border-[#8B5CF6]/30">
                Setup Checklist
              </span>
            </h3>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Complete these 4 foundational steps to unlock full financial intelligence ({completedCount}/4 done)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5 text-[#71717A] hover:text-[#F8FAFC] hover:bg-[#1A1224] rounded-lg transition"
            title={collapsed ? 'Expand checklist' : 'Minimize checklist'}
          >
            {collapsed ? <HiOutlineChevronDown size={18} /> : <HiOutlineChevronUp size={18} />}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="p-1.5 text-[#71717A] hover:text-[#FB7185] hover:bg-[#FB7185]/10 rounded-lg transition"
            title="Dismiss checklist"
          >
            <HiOutlineX size={18} />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-[#0D0915] rounded-full h-2 mt-4 overflow-hidden border border-[#2A2038]">
        <div
          className="h-full bg-gradient-to-r from-[#8B5CF6] via-[#EC4899] to-[#34D399] transition-all duration-500 rounded-full"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Checklist items */}
      {!collapsed && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4 pt-3 border-t border-[#2A2038]">
          {steps.map((st) => (
            <Link
              key={st.id}
              to={st.link}
              className={`p-3 rounded-xl border transition-all flex items-start gap-3 group ${
                st.done
                  ? 'bg-[#0D0915]/60 border-[#34D399]/30 text-[#A1A1AA]'
                  : 'bg-[#0D0915] border-[#2A2038] hover:border-[#8B5CF6]/50 text-[#F8FAFC]'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                  st.done
                    ? 'bg-[#34D399] text-[#08060D]'
                    : 'border-2 border-[#71717A] group-hover:border-[#A855F7]'
                }`}
              >
                {st.done && <HiOutlineCheck size={14} className="stroke-[3]" />}
              </div>
              <div className="min-w-0">
                <p
                  className={`text-xs font-bold truncate ${
                    st.done ? 'line-through text-[#71717A]' : 'group-hover:text-[#A855F7]'
                  }`}
                >
                  {st.label}
                </p>
                <p className="text-[10px] text-[#71717A] mt-0.5 line-clamp-1">{st.description}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
