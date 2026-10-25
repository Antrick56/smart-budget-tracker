import { useNavigate } from 'react-router-dom';
import {
  HiOutlinePlus,
  HiOutlineChartPie,
  HiOutlineFlag,
  HiOutlineTag,
  HiOutlineDocumentReport,
  HiOutlineShieldCheck,
} from 'react-icons/hi';

export default function QuickActions({
  onAddTransaction,
  onCreateBudget,
  onCreateGoal,
  onAddCategory,
}) {
  const navigate = useNavigate();

  const actions = [
    {
      id: 'add-tx',
      label: 'Add Transaction',
      description: 'Record credit/debit with hash',
      icon: HiOutlinePlus,
      color: 'from-[#8B5CF6] to-[#DB2777]',
      border: 'border-[#8B5CF6]/40',
      badge: '+ Record',
      onClick: onAddTransaction || (() => navigate('/transactions')),
    },
    {
      id: 'create-budget',
      label: 'Create Budget',
      description: 'Set monthly category cap',
      icon: HiOutlineChartPie,
      color: 'from-[#A855F7] to-[#7C3AED]',
      border: 'border-[#A855F7]/30',
      badge: 'Cap',
      onClick: onCreateBudget || (() => navigate('/budgets')),
    },
    {
      id: 'create-goal',
      label: 'Create Goal',
      description: 'Define target milestone',
      icon: HiOutlineFlag,
      color: 'from-[#DB2777] to-[#EC4899]',
      border: 'border-[#DB2777]/30',
      badge: 'Target',
      onClick: onCreateGoal || (() => navigate('/goals')),
    },
    {
      id: 'add-cat',
      label: 'Add Category',
      description: 'Custom expense or income type',
      icon: HiOutlineTag,
      color: 'from-[#2A1747] to-[#14101F]',
      border: 'border-[#2A2038]',
      badge: 'Tag',
      onClick: onAddCategory || (() => navigate('/categories')),
    },
    {
      id: 'view-reports',
      label: 'View Reports',
      description: 'Cash flow analytics & trends',
      icon: HiOutlineDocumentReport,
      color: 'from-[#2A1747] to-[#14101F]',
      border: 'border-[#2A2038]',
      badge: 'Analytics',
      onClick: () => navigate('/reports'),
    },
    {
      id: 'verify-proof',
      label: 'Verify Transaction',
      description: 'Audit on-chain EVM proofs',
      icon: HiOutlineShieldCheck,
      color: 'from-[#34D399]/20 to-[#14101F]',
      border: 'border-[#34D399]/30',
      badge: 'SHA-256',
      onClick: () => navigate('/transactions'),
    },
  ];

  return (
    <div className="bg-[#14101F] rounded-2xl border border-[#2A2038] p-5 shadow-card space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#A855F7]">
            ✦ Financial Command
          </span>
          <span className="text-[11px] text-[#71717A]">&bull;</span>
          <span className="text-xs font-semibold text-[#F8FAFC]">Quick Actions</span>
        </div>
        <span className="text-[11px] text-[#71717A]">Immediate access</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {actions.map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.id}
              type="button"
              onClick={act.onClick}
              className={`p-3.5 rounded-xl bg-[#0D0915] border ${act.border} hover:border-[#8B5CF6]/60 hover:bg-[#1B1429] flex flex-col items-start justify-between text-left transition-all duration-200 group active:scale-[0.97]`}
            >
              <div className="w-full flex items-center justify-between mb-2">
                <div
                  className={`w-8 h-8 rounded-lg bg-gradient-to-tr ${act.color} flex items-center justify-center text-white shadow-sm group-hover:scale-110 transition-transform`}
                >
                  <Icon size={18} />
                </div>
                <span className="text-[10px] font-semibold text-[#71717A] group-hover:text-[#A855F7] transition-colors">
                  {act.badge}
                </span>
              </div>
              <div>
                <p className="text-xs font-bold text-[#F8FAFC] group-hover:text-[#A855F7] transition-colors line-clamp-1">
                  {act.label}
                </p>
                <p className="text-[10px] text-[#71717A] mt-0.5 line-clamp-1">
                  {act.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
