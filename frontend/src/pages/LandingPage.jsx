import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  HiOutlineViewGrid,
  HiOutlineCreditCard,
  HiOutlineTag,
  HiOutlineChartPie,
  HiOutlineFlag,
  HiOutlineDocumentReport,
  HiOutlineShieldCheck,
  HiOutlineSparkles,
  HiOutlineLockClosed,
  HiOutlineMenu,
  HiOutlineX,
  HiOutlineArrowRight,
  HiOutlineCheckCircle,
  HiOutlineCurrencyDollar,
  HiOutlineTrendingUp,
} from 'react-icons/hi';

/* ─── Feature cards data ──────────────────────────────────────── */
const FEATURES = [
  {
    icon: HiOutlineViewGrid,
    title: 'Financial Dashboard',
    desc: 'A real-time overview of income, expenses, net balance, and savings rate — all in one smart panel.',
    color: '#8B5CF6',
  },
  {
    icon: HiOutlineCreditCard,
    title: 'Transaction Management',
    desc: 'Log, filter, search, and export every transaction with full pagination and CSV export.',
    color: '#A855F7',
  },
  {
    icon: HiOutlineTag,
    title: 'Category Management',
    desc: 'Create custom income and expense categories to organize your spending exactly the way you think.',
    color: '#DB2777',
  },
  {
    icon: HiOutlineChartPie,
    title: 'Monthly Budgets',
    desc: 'Set per-category spending limits and watch your live burn rate track against each budget.',
    color: '#EC4899',
  },
  {
    icon: HiOutlineFlag,
    title: 'Financial Goals',
    desc: 'Define savings goals with target amounts and deadlines. Track progress with visual milestones.',
    color: '#34D399',
  },
  {
    icon: HiOutlineDocumentReport,
    title: 'Reports & Analytics',
    desc: 'Monthly trend charts, category breakdowns, and AI-powered spending insights built-in.',
    color: '#FBBF24',
  },
  {
    icon: HiOutlineShieldCheck,
    title: 'Blockchain Integrity',
    desc: 'Transactions generate canonical SHA-256 hashes with optional Ethereum smart-contract anchoring for tamper-evident audit trails.',
    color: '#22D3EE',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Create Your Account',
    desc: 'Sign up with your name and email. Your data is isolated per user with row-level security.',
  },
  {
    step: '02',
    title: 'Log Your Finances',
    desc: 'Add income and expenses, assign categories, and set monthly budgets that auto-track against your spending.',
  },
  {
    step: '03',
    title: 'Gain Real Insights',
    desc: 'Explore reports, review your financial health score, and let the AI assistant surface personalized recommendations.',
  },
];

/* ─── Navbar ──────────────────────────────────────────────────── */
function LandingNav({ mobileOpen, setMobileOpen }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKey(e) {
      if (e.key === 'Escape') setMobileOpen(false);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileOpen, setMobileOpen]);

  const navLinks = [
    { label: 'Features', href: '#features' },
    { label: 'Preview', href: '#preview' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Security', href: '#security' },
  ];

  function handleAnchor(href) {
    setMobileOpen(false);
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#08060D]/95 backdrop-blur-xl border-b border-[#2A2038] shadow-lg'
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 hover:opacity-95 transition-opacity">
            <img
              src="/images/budgettracker-logo-wordmark-transparent.png"
              alt="BudgetTracker — Fintech Suite"
              className="h-8 sm:h-9 object-contain"
            />
          </Link>

          {/* Desktop nav links */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <button
                type="button"
                key={link.href}
                onClick={() => handleAnchor(link.href)}
                className="px-3.5 py-2 rounded-lg text-sm text-[#B4B4C0] hover:text-[#F8FAFC] hover:bg-[#14101F] transition-all"
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Desktop CTA buttons */}
          <div className="hidden md:flex items-center gap-2.5">
            <Link
              to="/login"
              className="px-4 py-2 rounded-xl text-sm font-semibold text-[#B4B4C0] hover:text-[#F8FAFC] hover:bg-[#14101F] border border-transparent hover:border-[#2A2038] transition-all"
            >
              Sign In
            </Link>
            <Link
              to="/signup"
              className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-90 shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              Get Started
            </Link>
          </div>

          {/* Mobile hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-expanded={mobileOpen}
            aria-controls="landing-mobile-nav"
            className="md:hidden p-2 rounded-xl text-[#B4B4C0] hover:text-[#F8FAFC] hover:bg-[#14101F] transition-all"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <HiOutlineX size={22} aria-hidden="true" /> : <HiOutlineMenu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <nav
          id="landing-mobile-nav"
          aria-label="Mobile navigation"
          className="md:hidden bg-[#0D0915]/98 backdrop-blur-xl border-t border-[#2A2038] px-4 py-4 space-y-1 animate-dropdown"
        >
          {navLinks.map((link) => (
            <button
              type="button"
              key={link.href}
              onClick={() => handleAnchor(link.href)}
              className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm text-[#B4B4C0] hover:text-[#F8FAFC] hover:bg-[#1A1224] transition-all"
            >
              {link.label}
            </button>
          ))}
          <div className="pt-2 flex flex-col gap-2 border-t border-[#2A2038] mt-2">
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="w-full text-center px-4 py-2.5 rounded-xl text-sm font-semibold text-[#B4B4C0] hover:text-[#F8FAFC] border border-[#2A2038] hover:border-[#4C376B] transition-all"
            >
              Sign In
            </Link>
            <Link
              to="/signup"
              onClick={() => setMobileOpen(false)}
              className="w-full text-center px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-90 transition-all"
            >
              Get Started
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}

/* ─── Main Page ───────────────────────────────────────────────── */
export default function LandingPage() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#08060D] text-[#F8FAFC] font-sans overflow-x-hidden">
      <LandingNav mobileOpen={mobileNavOpen} setMobileOpen={setMobileNavOpen} />

      {/* ── HERO ───────────────────────────────────────────────── */}
      <section className="relative min-h-screen flex items-center justify-center pt-16 overflow-hidden">
        {/* Background money image */}
        <div
          className="absolute inset-0 z-0"
          style={{
            backgroundImage: 'url(/images/budgettracker-hero.jpg)',
            backgroundSize: 'cover',
            backgroundPosition: 'center 38%',
            backgroundRepeat: 'no-repeat',
          }}
        />
        {/* Dark black & deep-purple overlay with subtle magenta accents */}
        <div
          className="absolute inset-0 z-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(8, 6, 13, 0.72) 0%, rgba(13, 9, 21, 0.84) 55%, rgba(8, 6, 13, 0.98) 100%)',
          }}
        />
        {/* Subtle magenta and purple ambient glow */}
        <div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at 50% 35%, rgba(139, 92, 246, 0.16) 0%, rgba(219, 39, 119, 0.10) 45%, transparent 75%)',
          }}
        />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center py-12">
          {/* Headline */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.08] text-[#F8FAFC] drop-shadow-lg mb-6">
            Take Control of{' '}
            <span className="bg-gradient-to-r from-[#8B5CF6] via-[#A855F7] to-[#EC4899] bg-clip-text text-transparent">
              Your Money.
            </span>
          </h1>

          {/* Subheading */}
          <p className="text-base sm:text-lg text-[#B4B4C0] max-w-2xl mx-auto leading-relaxed mb-10">
            Track spending, manage budgets, monitor financial goals, and understand your financial
            health — all in one secure platform with optional blockchain integrity verification.
          </p>

          {/* CTA buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/signup"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:from-[#7C3AED] hover:to-[#BE185D] shadow-lg shadow-[#8B5CF6]/25 transition-all hover:scale-[1.03] active:scale-[0.97]"
            >
              Get Started — It's Free
              <HiOutlineArrowRight size={16} />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-[#F8FAFC] border border-[#2A2038] hover:border-[#5B21B6]/60 hover:bg-[#14101F] backdrop-blur-sm transition-all"
            >
              Sign In to Your Account
            </Link>
            <button
              onClick={() => {
                const el = document.querySelector('#features');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1.5 px-6 py-3.5 rounded-xl text-sm font-semibold text-[#A1A1AA] hover:text-[#F8FAFC] transition-all"
            >
              Explore Features
              <span className="text-xs text-[#A855F7]">↓</span>
            </button>
          </div>
        </div>
      </section>

      {/* ── FEATURES ───────────────────────────────────────────── */}
      <section id="features" className="py-24 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2A1747] text-xs font-semibold text-[#A855F7] mb-4 border border-[#8B5CF6]/30">
              <HiOutlineViewGrid size={12} />
              <span>Everything You Need</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F8FAFC] mb-3">
              A Complete Financial Suite
            </h2>
            <p className="text-[#A1A1AA] max-w-xl mx-auto text-sm leading-relaxed">
              Every feature is built into the platform — not locked behind paywalls or add-ons.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {FEATURES.map(({ icon: Icon, title, desc, color }) => (
              <div
                key={title}
                className="group bg-[#14101F] border border-[#2A2038] rounded-2xl p-5 hover:border-[#3D2F52] hover:bg-[#1B1429] transition-all duration-200 hover:-translate-y-1"
                style={{ '--feat-color': color }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center mb-4"
                  style={{ background: `${color}18`, border: `1px solid ${color}30` }}
                >
                  <Icon size={20} style={{ color }} />
                </div>
                <h3 className="text-sm font-bold text-[#F8FAFC] mb-1.5">{title}</h3>
                <p className="text-xs text-[#A1A1AA] leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── DASHBOARD PREVIEW ──────────────────────────────────── */}
      <section id="preview" className="py-20 px-4 sm:px-6 bg-[#0D0915]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2A1747] text-xs font-semibold text-[#A855F7] mb-4 border border-[#8B5CF6]/30">
              <HiOutlineSparkles size={12} />
              <span>Interface Preview</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F8FAFC] mb-3">
              See What You're Working With
            </h2>
            <p className="text-[#A1A1AA] max-w-xl mx-auto text-sm">
              A glimpse of the actual BudgetTracker dashboard. The data below is illustrative demo
              data — your account will show your real financial picture.
            </p>
          </div>

          {/* Demo dashboard mockup */}
          <div className="rounded-3xl border border-[#2A2038] overflow-hidden shadow-2xl bg-[#08060D]">
            {/* Fake titlebar */}
            <div className="flex items-center gap-1.5 px-4 py-3 bg-[#0D0915] border-b border-[#2A2038]">
              <div className="w-3 h-3 rounded-full bg-[#FB7185]/60" />
              <div className="w-3 h-3 rounded-full bg-[#FBBF24]/60" />
              <div className="w-3 h-3 rounded-full bg-[#34D399]/60" />
              <span className="ml-4 text-[10px] text-[#71717A] font-mono">budgettracker.app/dashboard</span>
              <div className="ml-auto flex items-center gap-1 text-[10px] text-[#A855F7] font-semibold">
                <HiOutlineShieldCheck size={11} />
                <span>Blockchain Verified</span>
              </div>
            </div>

            {/* Dashboard content mockup */}
            <div className="flex">
              {/* Fake sidebar */}
              <div className="hidden sm:flex flex-col w-16 bg-[#0D0915] border-r border-[#2A2038] py-4 px-2 gap-3 items-center">
                {[HiOutlineViewGrid, HiOutlineCreditCard, HiOutlineTag, HiOutlineChartPie, HiOutlineFlag, HiOutlineDocumentReport].map(
                  (Icon, i) => (
                    <div
                      key={i}
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${i === 0 ? 'bg-[#2A1747] border border-[#8B5CF6]/40' : 'opacity-40'}`}
                    >
                      <Icon size={18} className={i === 0 ? 'text-[#A855F7]' : 'text-[#71717A]'} />
                    </div>
                  )
                )}
              </div>

              {/* Main area */}
              <div className="flex-1 p-4 sm:p-6 space-y-4">
                {/* Welcome banner */}
                <div className="bg-gradient-to-r from-[#0D0915] via-[#14101F] to-[#0D0915] rounded-2xl p-4 border border-[#2A2038]">
                  <div className="text-[10px] text-[#A855F7] font-semibold mb-1">Smart Financial Ledger</div>
                  <div className="text-base font-extrabold text-[#F8FAFC]">Welcome back, Demo User</div>
                  <div className="text-[10px] text-[#71717A] mt-0.5">October 2026</div>
                </div>

                {/* Summary cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Total Income', value: '₹84,500', color: '#34D399' },
                    { label: 'Total Expenses', value: '₹52,300', color: '#FB7185' },
                    { label: 'Net Balance', value: '₹32,200', color: '#8B5CF6' },
                    { label: 'Savings Rate', value: '38.1%', color: '#FBBF24' },
                  ].map(({ label, value, color }) => (
                    <div key={label} className="bg-[#14101F] rounded-xl p-3 border border-[#2A2038]">
                      <div className="text-xs text-[#9494A6] font-semibold uppercase tracking-wider mb-1">{label}</div>
                      <div className="text-sm font-extrabold tabular-nums" style={{ color }}>{value}</div>
                    </div>
                  ))}
                </div>

                {/* Recent transactions strip */}
                <div className="bg-[#14101F] rounded-xl border border-[#2A2038] overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-[#2A2038] flex items-center justify-between">
                    <span className="text-xs font-bold text-[#F8FAFC] uppercase tracking-wider">Recent Transactions</span>
                    <span className="text-xs text-[#C084FC]">Illustrative preview</span>
                  </div>
                  {[
                    { name: 'Salary Credit', type: 'income', amount: '+₹45,000', cat: 'Salary' },
                    { name: 'Grocery Shopping', type: 'expense', amount: '-₹3,200', cat: 'Food' },
                    { name: 'Netflix Subscription', type: 'expense', amount: '-₹649', cat: 'Entertainment' },
                  ].map((tx) => (
                    <div key={tx.name} className="flex items-center justify-between px-4 py-2.5 border-b border-[#2A2038] last:border-0">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${tx.type === 'income' ? 'bg-[#34D399]/15 text-[#34D399]' : 'bg-[#FB7185]/15 text-[#FB7185]'}`}>
                          {tx.type === 'income' ? '↑' : '↓'}
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-[#F8FAFC]">{tx.name}</div>
                          <div className="text-xs text-[#9494A6]">{tx.cat}</div>
                        </div>
                      </div>
                      <div className={`text-xs font-bold tabular-nums ${tx.type === 'income' ? 'text-[#34D399]' : 'text-[#FB7185]'}`}>
                        {tx.amount}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <p className="text-center mt-4 text-xs text-[#9494A6]">
            Illustrative preview only — sign in to manage your real financial ledger
          </p>
        </div>
      </section>

      {/* ── HOW IT WORKS ───────────────────────────────────────── */}
      <section id="how-it-works" className="py-24 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2A1747] text-xs font-semibold text-[#A855F7] mb-4 border border-[#8B5CF6]/30">
              <HiOutlineArrowRight size={12} />
              <span>Simple Onboarding</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F8FAFC] mb-3">
              Up and Running in Minutes
            </h2>
          </div>

          <div className="grid sm:grid-cols-3 gap-6">
            {HOW_IT_WORKS.map(({ step, title, desc }) => (
              <div key={step} className="relative bg-[#14101F] border border-[#2A2038] rounded-2xl p-6 hover:border-[#3D2F52] transition-all">
                <div className="text-4xl font-black text-[#8B5CF6]/20 mb-4 leading-none">{step}</div>
                <h3 className="text-sm font-bold text-[#F8FAFC] mb-2">{title}</h3>
                <p className="text-xs text-[#A1A1AA] leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECURITY & TRUST ───────────────────────────────────── */}
      <section id="security" className="py-20 px-4 sm:px-6 bg-[#0D0915]">
        <div className="max-w-5xl mx-auto">
          <div className="grid md:grid-cols-2 gap-10 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2A1747] text-xs font-semibold text-[#A855F7] mb-5 border border-[#8B5CF6]/30">
                <HiOutlineShieldCheck size={12} />
                <span>Security Architecture</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F8FAFC] mb-5 leading-snug">
                Built for Integrity.<br />Not Just Convenience.
              </h2>
              <p className="text-sm text-[#A1A1AA] leading-relaxed mb-6">
                BudgetTracker treats your financial data as critical infrastructure. Every layer of
                the system is designed with security as a first-class requirement.
              </p>
              <ul className="space-y-3">
                {[
                  'Passwords hashed with bcrypt — never stored in plaintext',
                  'JWT-authenticated API with per-user tenant data isolation',
                  'Optional blockchain anchoring: SHA-256 transaction hashes recorded on-chain',
                  'Tamper-evident audit log for every create, update, and delete',
                  'Financial insights run server-side — your ledger stays inside your account',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-xs text-[#B4B4C0]">
                    <HiOutlineCheckCircle size={16} className="text-[#34D399] mt-0.5 flex-shrink-0" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: HiOutlineLockClosed, label: 'bcrypt Password Hashing', color: '#8B5CF6' },
                { icon: HiOutlineShieldCheck, label: 'Blockchain Integrity Layer', color: '#06B6D4' },
                { icon: HiOutlineCurrencyDollar, label: 'Per-User Data Isolation', color: '#34D399' },
                { icon: HiOutlineDocumentReport, label: 'Full Audit Logging', color: '#FBBF24' },
              ].map(({ icon: Icon, label, color }) => (
                <div
                  key={label}
                  className="bg-[#14101F] border border-[#2A2038] rounded-2xl p-5 flex flex-col items-center text-center gap-3 hover:border-[#3D2F52] transition-all"
                >
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{ background: `${color}18`, border: `1px solid ${color}30` }}
                  >
                    <Icon size={22} style={{ color }} />
                  </div>
                  <span className="text-[11px] font-semibold text-[#F8FAFC] leading-tight">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ──────────────────────────────────────────── */}
      <section className="py-24 px-4 sm:px-6 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-[#8B5CF6]/10 rounded-full blur-3xl" />
        </div>
        <div className="max-w-2xl mx-auto text-center relative z-10">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F8FAFC] mb-4">
            Ready to take charge of your finances?
          </h2>
          <p className="text-[#A1A1AA] text-sm mb-8 leading-relaxed">
            Join BudgetTracker and turn your financial data into clarity, confidence, and control.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/signup"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:from-[#7C3AED] hover:to-[#BE185D] shadow-lg shadow-[#8B5CF6]/25 transition-all hover:scale-[1.03] active:scale-[0.97]"
            >
              Create Your Free Account
              <HiOutlineArrowRight size={16} />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-xl text-sm font-semibold text-[#A1A1AA] border border-[#2A2038] hover:border-[#5B21B6]/50 hover:text-[#F8FAFC] hover:bg-[#14101F] transition-all"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ─────────────────────────────────────────────── */}
      <footer className="border-t border-[#2A2038] bg-[#0D0915] py-10 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-8">
            {/* Brand */}
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <img
                  src="/images/budgettracker-logo-wordmark-transparent.png"
                  alt="BudgetTracker"
                  className="h-7 object-contain"
                />
              </div>
              <p className="text-xs text-[#9494A6] max-w-xs">
                Cryptographic financial management with analytics insights and optional blockchain audit integrity.
              </p>
            </div>

            {/* Links */}
            <div className="flex flex-wrap gap-x-10 gap-y-4 text-xs text-[#9494A6]">
              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#B4B4C0] mb-1">Product</span>
                <button type="button" onClick={() => document.querySelector('#features')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-[#F8FAFC] transition-colors text-left">Features</button>
                <button type="button" onClick={() => document.querySelector('#preview')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-[#F8FAFC] transition-colors text-left">Dashboard Preview</button>
                <button type="button" onClick={() => document.querySelector('#security')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-[#F8FAFC] transition-colors text-left">Security</button>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#B4B4C0] mb-1">Account</span>
                <Link to="/signup" className="hover:text-[#F8FAFC] transition-colors">Create Account</Link>
                <Link to="/login" className="hover:text-[#F8FAFC] transition-colors">Sign In</Link>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-[#2A2038] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#9494A6]">
            <span>© 2026 BudgetTracker — Fintech Suite</span>
            <div className="flex items-center gap-1.5">
              <HiOutlineShieldCheck size={13} className="text-[#34D399]" aria-hidden="true" />
              <span>SHA-256 ledger integrity • JWT secured • bcrypt protected</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
