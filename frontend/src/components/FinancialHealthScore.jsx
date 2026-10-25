import { useState } from 'react';
import {
  HiOutlineHeart,
  HiOutlineInformationCircle,
  HiOutlineChevronRight,
  HiOutlineX,
  HiOutlineTrendingUp,
  HiOutlineShieldCheck,
  HiOutlineScale,
  HiOutlineFlag,
} from 'react-icons/hi';

export default function FinancialHealthScore({ healthData }) {
  const [detailsOpen, setDetailsOpen] = useState(false);

  if (!healthData) return null;

  const { hasEnoughData, overallScore, status, components, summary } = healthData;

  const getStatusColor = (st) => {
    switch (st) {
      case 'EXCELLENT':
        return 'text-[#34D399] bg-[#34D399]/15 border-[#34D399]/30';
      case 'HEALTHY':
        return 'text-[#8B5CF6] bg-[#8B5CF6]/15 border-[#8B5CF6]/30';
      case 'MODERATE':
        return 'text-[#FBBF24] bg-[#FBBF24]/15 border-[#FBBF24]/30';
      case 'NEEDS ATTENTION':
        return 'text-[#FB7185] bg-[#FB7185]/15 border-[#FB7185]/30';
      default:
        return 'text-[#71717A] bg-[#2A2038]/50 border-[#2A2038]';
    }
  };

  return (
    <>
      <div className="bg-[#14101F] rounded-2xl border border-[#2A2038] p-5 sm:p-6 shadow-card hover:border-[#8B5CF6]/40 transition-all duration-200 flex flex-col justify-between">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-[#8B5CF6] to-[#DB2777] text-white shadow-glow-purple">
              <HiOutlineHeart size={20} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#F8FAFC] tracking-tight">
                Financial Health Score
              </h3>
              <p className="text-[11px] text-[#A1A1AA]">
                Deterministic solvency & discipline metrics
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDetailsOpen(true)}
            className="p-1.5 rounded-lg text-[#71717A] hover:text-[#A855F7] hover:bg-[#1A1224] transition-all"
            title="Score explanation & criteria"
          >
            <HiOutlineInformationCircle size={18} />
          </button>
        </div>

        {/* Central Metric */}
        {hasEnoughData ? (
          <div className="space-y-4">
            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-4xl sm:text-5xl font-black text-[#F8FAFC] tracking-tight">
                  {overallScore}
                </span>
                <span className="text-xs text-[#71717A] ml-1 font-bold">/ 100</span>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold border tracking-wider uppercase ${getStatusColor(
                  status
                )}`}
              >
                {status}
              </span>
            </div>

            {/* Overall Bar */}
            <div className="w-full bg-[#0D0915] rounded-full h-2.5 overflow-hidden border border-[#2A2038]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] via-[#EC4899] to-[#34D399] transition-all duration-700 ease-out"
                style={{ width: `${Math.min(100, overallScore)}%` }}
              />
            </div>

            {/* 4 Pillars Breakdown */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
              <div className="p-2.5 rounded-xl bg-[#0D0915] border border-[#2A2038]">
                <div className="flex items-center justify-between text-[#71717A] text-[10px] uppercase font-semibold">
                  <span>Savings</span>
                  <HiOutlineTrendingUp size={12} className="text-[#34D399]" />
                </div>
                <div className="font-extrabold text-[#F8FAFC] text-sm mt-1">
                  {components?.savings?.score || 0}
                  <span className="text-[10px] text-[#71717A]">/{components?.savings?.max || 25}</span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[#0D0915] border border-[#2A2038]">
                <div className="flex items-center justify-between text-[#71717A] text-[10px] uppercase font-semibold">
                  <span>Budgets</span>
                  <HiOutlineShieldCheck size={12} className="text-[#8B5CF6]" />
                </div>
                <div className="font-extrabold text-[#F8FAFC] text-sm mt-1">
                  {components?.budgeting?.score || 0}
                  <span className="text-[10px] text-[#71717A]">/{components?.budgeting?.max || 25}</span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[#0D0915] border border-[#2A2038]">
                <div className="flex items-center justify-between text-[#71717A] text-[10px] uppercase font-semibold">
                  <span>Expenses</span>
                  <HiOutlineScale size={12} className="text-[#EC4899]" />
                </div>
                <div className="font-extrabold text-[#F8FAFC] text-sm mt-1">
                  {components?.expenses?.score || 0}
                  <span className="text-[10px] text-[#71717A]">/{components?.expenses?.max || 25}</span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[#0D0915] border border-[#2A2038]">
                <div className="flex items-center justify-between text-[#71717A] text-[10px] uppercase font-semibold">
                  <span>Goals</span>
                  <HiOutlineFlag size={12} className="text-[#FBBF24]" />
                </div>
                <div className="font-extrabold text-[#F8FAFC] text-sm mt-1">
                  {components?.goals?.score || 0}
                  <span className="text-[10px] text-[#71717A]">/{components?.goals?.max || 25}</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-4 text-center space-y-2">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-[#2A1747] text-[#A855F7] border border-[#8B5CF6]/30">
              Not enough data
            </span>
            <p className="text-xs text-[#A1A1AA] max-w-sm mx-auto leading-relaxed">
              Record transactions and set monthly budgets to compute your Financial Health Score.
            </p>
          </div>
        )}

        {/* Explainability trigger */}
        <div className="mt-4 pt-3 border-t border-[#2A2038] flex items-center justify-between text-xs">
          <span className="text-[#71717A] truncate">
            {hasEnoughData ? 'Formula: Rule-based deterministic weighting' : 'Awaiting baseline data'}
          </span>
          <button
            type="button"
            onClick={() => setDetailsOpen(true)}
            className="text-[#A855F7] font-semibold hover:text-[#EC4899] flex items-center gap-1 transition-colors flex-shrink-0"
          >
            Why this score? <HiOutlineChevronRight size={13} />
          </button>
        </div>
      </div>

      {/* Health Score Criteria Details Modal */}
      {detailsOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#14101F] rounded-3xl max-w-md w-full p-6 shadow-2xl relative border border-[#2A2038] max-h-[90vh] overflow-y-auto animate-modal">
            <div className="flex justify-between items-center pb-4 border-b border-[#2A2038]">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-gradient-to-tr from-[#8B5CF6] to-[#DB2777] text-white">
                  <HiOutlineHeart size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#F8FAFC]">
                    Financial Health Methodology
                  </h3>
                  <p className="text-xs text-[#A1A1AA]">
                    Transparent, deterministic scoring formula
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailsOpen(false)}
                className="text-[#71717A] hover:text-[#F8FAFC] p-1.5 rounded-xl hover:bg-[#1B1429] transition-all"
              >
                <HiOutlineX size={18} />
              </button>
            </div>

            <div className="py-4 space-y-3.5 text-xs">
              <p className="text-[#A1A1AA] leading-relaxed">
                Your score is evaluated across 4 deterministic pillars of personal financial resilience (25 points each, totaling 100 maximum points):
              </p>

              {components &&
                Object.entries(components).map(([key, val]) => (
                  <div
                    key={key}
                    className="p-3 bg-[#0D0915] rounded-xl border border-[#2A2038] space-y-1"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-[#F8FAFC]">{val.label}</span>
                      <span className="font-mono font-bold text-[#A855F7]">
                        {val.score} / {val.max} pts
                      </span>
                    </div>
                    <p className="text-[11px] text-[#A1A1AA]">{val.explanation}</p>
                  </div>
                ))}

              <div className="p-3 rounded-xl bg-[#2A1747]/40 border border-[#8B5CF6]/30 text-[#E9D5FF] text-[11px] leading-relaxed">
                <strong>Fintech Standard:</strong> A score &ge; 70 demonstrates sound cash-flow control, positive liquidity buffer, and active goal momentum.
              </div>
            </div>

            <div className="pt-3 border-t border-[#2A2038] flex justify-end">
              <button
                type="button"
                onClick={() => setDetailsOpen(false)}
                className="px-4 py-2 bg-[#8B5CF6] hover:bg-[#7C3AED] text-white rounded-xl text-xs font-semibold shadow-glow-purple transition-all"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
