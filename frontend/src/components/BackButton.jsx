import { useNavigate } from 'react-router-dom';
import { HiOutlineArrowLeft, HiOutlineHome } from 'react-icons/hi';

/**
 * BackButton
 * Compact, unobtrusive left-arrow navigation control.
 * Navigates back when useful in-app history is available; otherwise safe fallback to /dashboard.
 */
export default function BackButton({ fallback = '/dashboard', label = 'Back' }) {
  const navigate = useNavigate();

  const handleBack = () => {
    // Check if useful in-app browser history exists in this session
    if (
      typeof window !== 'undefined' &&
      window.history.state &&
      typeof window.history.state.idx === 'number' &&
      window.history.state.idx > 0
    ) {
      navigate(-1);
    } else {
      navigate(fallback);
    }
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#14101F] hover:bg-[#1B1429] text-[#A1A1AA] hover:text-[#F8FAFC] border border-[#2A2038] hover:border-[#8B5CF6]/50 transition-all text-xs font-medium shadow-card group active:scale-95"
      title="Back to previous page"
      aria-label="Go back to previous page"
    >
      <HiOutlineArrowLeft
        size={14}
        className="text-[#A855F7] group-hover:-translate-x-0.5 transition-transform duration-200"
      />
      <span>{label}</span>
    </button>
  );
}

/**
 * HomeIndicator
 * Compact Home breadcrumb navigation indicator for the dashboard,
 * avoiding a redundant back button on the root dashboard page.
 */
export function HomeIndicator() {
  return (
    <div
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#14101F] border border-[#2A2038] text-xs text-[#A1A1AA] select-none shadow-card"
      title="Dashboard Overview"
    >
      <HiOutlineHome size={14} className="text-[#A855F7]" />
      <span className="font-semibold text-[#F8FAFC]">Home</span>
      <span className="text-[#52525B]">/</span>
      <span>Dashboard</span>
    </div>
  );
}
