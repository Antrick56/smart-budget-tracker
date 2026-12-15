import { Link } from 'react-router-dom';
import { HiOutlineShieldCheck } from 'react-icons/hi';

export default function AuthLayout({
  title,
  subtitle,
  heroTitle = 'Precision Personal Finance.',
  heroSubtitle = 'Track cash flow, enforce category budget caps, and reach savings milestones with cryptographic ledger verification.',
  heroBadge = 'BudgetTracker Fintech Suite',
  children,
  footer,
}) {
  return (
    <div className="min-h-screen flex bg-[#08060D] text-[#F8FAFC] overflow-x-hidden">
      {/* Left Hero Panel (Desktop) */}
      <div
        className="hidden lg:flex lg:w-[54%] relative flex-col justify-between p-12 border-r border-[#2A2038]"
        style={{
          backgroundImage: 'url(/images/budgettracker-hero.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(135deg, rgba(8,6,13,0.84) 0%, rgba(42,23,71,0.68) 55%, rgba(8,6,13,0.90) 100%)',
          }}
        />

        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-3 hover:opacity-95 transition-opacity">
            <img
              src="/images/budgettracker-logo-wordmark-transparent.png"
              alt="BudgetTracker — Fintech Suite"
              className="h-9 object-contain"
            />
          </Link>
        </div>

        <div className="relative z-10 max-w-lg space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2A1747]/80 border border-[#8B5CF6]/40 text-xs font-semibold text-[#E9D5FF]">
            <HiOutlineShieldCheck size={15} className="text-[#34D399]" aria-hidden="true" />
            <span>{heroBadge}</span>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight leading-tight text-[#F8FAFC]">
            {heroTitle}
          </h1>
          <p className="text-base text-[#B4B4C0] leading-relaxed">{heroSubtitle}</p>
        </div>

        <div className="relative z-10 text-xs text-[#9494A6]">
          Smart Budget Tracker &bull; JWT Auth &bull; Row-Level Tenant Isolation
        </div>
      </div>

      {/* Right Auth Form Container */}
      <div className="flex-1 flex flex-col justify-center px-4 sm:px-8 py-10 relative">
        <div className="max-w-md w-full mx-auto space-y-6">
          <div className="lg:hidden flex justify-center">
            <Link to="/" className="hover:opacity-95 transition-opacity">
              <img
                src="/images/budgettracker-logo-wordmark-transparent.png"
                alt="BudgetTracker — Fintech Suite"
                className="h-8 object-contain"
              />
            </Link>
          </div>

          <div className="bg-[#14101F]/95 backdrop-blur-xl border border-[#2A2038] rounded-3xl p-6 sm:p-8 shadow-2xl">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-[#F8FAFC] tracking-tight">{title}</h2>
              {subtitle && <p className="text-sm text-[#B4B4C0] mt-1">{subtitle}</p>}
            </div>

            {children}

            {footer && <div className="mt-6 pt-5 border-t border-[#2A2038]">{footer}</div>}
          </div>

          <div className="text-center">
            <Link
              to="/"
              className="text-xs font-medium text-[#9494A6] hover:text-[#F8FAFC] transition-colors"
            >
              &larr; Back to home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
