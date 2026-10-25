import { HiOutlinePlus } from 'react-icons/hi';

export default function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  actionLink,
  secondaryActionLabel,
  onSecondaryAction,
}) {
  return (
    <div className="bg-[#14101F] rounded-2xl p-8 sm:p-12 text-center border border-[#2A2038] shadow-card flex flex-col items-center justify-center animate-fade-in">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#2A1747] to-[#14101F] border border-[#8B5CF6]/30 flex items-center justify-center text-[#A855F7] shadow-glow-purple mb-4">
        {Icon ? <Icon size={32} /> : <span className="text-2xl font-bold">₹</span>}
      </div>

      <h3 className="text-base sm:text-lg font-bold text-[#F8FAFC] tracking-tight">
        {title}
      </h3>

      <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1.5 max-w-md leading-relaxed">
        {description}
      </p>

      {(actionLabel || secondaryActionLabel) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {actionLabel && (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:from-[#7C3AED] hover:to-[#BE185D] text-white text-xs sm:text-sm font-semibold shadow-glow-purple transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <HiOutlinePlus size={16} />
              {actionLabel}
            </button>
          )}

          {secondaryActionLabel && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="px-4 py-2.5 rounded-xl bg-[#0D0915] hover:bg-[#1B1429] text-[#A1A1AA] hover:text-[#F8FAFC] border border-[#2A2038] text-xs sm:text-sm font-semibold transition"
            >
              {secondaryActionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
