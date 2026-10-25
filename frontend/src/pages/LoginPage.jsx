import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import {
  HiOutlineLockClosed,
  HiOutlineMail,
  HiOutlineShieldCheck,
  HiOutlineArrowRight,
} from 'react-icons/hi';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please enter both email and password.');
      return;
    }

    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex overflow-hidden">
      {/* ── LEFT PANEL — Money image (hidden on mobile) ─────── */}
      <div
        className="hidden lg:flex lg:w-[58%] relative flex-col justify-between p-10"
        style={{
          backgroundImage: 'url(/images/budgettracker-hero.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      >
        {/* Gradient overlay */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(135deg, rgba(8,4,20,0.72) 0%, rgba(42,23,71,0.60) 50%, rgba(8,4,20,0.80) 100%)',
          }}
        />

        {/* Top logo */}
        <div className="relative z-10 flex items-center gap-3">
          <Link to="/" className="hover:opacity-95 transition-opacity">
            <img
              src="/images/budgettracker-logo-wordmark.png"
              alt="BudgetTracker — Fintech Suite"
              className="h-9 object-contain"
            />
          </Link>
        </div>

        {/* Center tagline */}
        <div className="relative z-10">
          <h2 className="text-3xl xl:text-4xl font-extrabold text-[#F8FAFC] leading-tight drop-shadow-lg mb-4">
            Take Control of<br />
            <span className="bg-gradient-to-r from-[#A855F7] to-[#EC4899] bg-clip-text text-transparent">
              Your Money.
            </span>
          </h2>
          <p className="text-sm text-[#C4B5FD] leading-relaxed max-w-xs">
            Manage budgets, track spending, and verify every transaction with blockchain integrity.
          </p>

          <div className="mt-8 space-y-2.5">
            {[
              'Blockchain-verified transaction ledger',
              'AI-powered spending insights',
              'Per-user data isolation & audit logs',
            ].map((feat) => (
              <div key={feat} className="flex items-center gap-2 text-xs text-[#E9D5FF]">
                <HiOutlineShieldCheck size={14} className="text-[#A855F7] flex-shrink-0" />
                <span>{feat}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom attribution */}
        <div className="relative z-10 text-[10px] text-[#71717A]">
          Cryptographic Financial Management System
        </div>
      </div>

      {/* ── RIGHT PANEL — Login form ────────────────────────── */}
      <div className="flex-1 flex flex-col justify-center px-6 sm:px-10 py-12 relative overflow-hidden">
        {/* Blurred purple digital-code background (isolated layer) */}
        <div
          className="absolute inset-[-12px] z-0 pointer-events-none"
          style={{
            backgroundImage:
              'url(/assets/purple-digital-code-wall-server-room-blur-tech-background-website-design-free-photo.jpg)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            filter: 'blur(5px)',
            transform: 'scale(1.05)',
          }}
        />

        {/* Subtle dark-purple overlay for readability */}
        <div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(8, 6, 13, 0.72) 0%, rgba(18, 10, 32, 0.80) 50%, rgba(8, 6, 13, 0.85) 100%)',
          }}
        />

        {/* Ambient glow */}
        <div className="absolute top-1/3 right-0 w-64 h-64 bg-[#8B5CF6]/15 rounded-full blur-3xl pointer-events-none z-0" />

        <div className="relative z-10 w-full max-w-sm mx-auto">
          {/* Mobile-only logo */}
          <div className="lg:hidden flex items-center mb-8 justify-center">
            <Link to="/" className="hover:opacity-95 transition-opacity">
              <img
                src="/images/budgettracker-logo-wordmark.png"
                alt="BudgetTracker — Fintech Suite"
                className="h-8 object-contain"
              />
            </Link>
          </div>

          {/* Desktop header */}
          <div className="hidden lg:block mb-8">
            <h1 className="text-2xl font-extrabold text-[#F8FAFC] tracking-tight">Welcome back</h1>
            <p className="text-sm text-[#C4B5FD] mt-1">Sign in to your financial dashboard</p>
          </div>

          {/* Card */}
          <div className="bg-[#14101F]/90 backdrop-blur-2xl border border-[#5B21B6]/40 rounded-3xl p-6 sm:p-8 shadow-2xl">
            <div className="mb-5">
              <h2 className="text-base font-bold text-[#F8FAFC]">Sign In</h2>
              <p className="text-xs text-[#A1A1AA] mt-0.5">Access your financial ledger</p>
            </div>

            <form className="space-y-4" onSubmit={handleSubmit}>
              {/* Email */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#71717A]">
                    <HiOutlineMail size={17} />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="block w-full pl-10 pr-3.5 py-2.5 bg-[#0D0915] border border-[#2A2038] rounded-xl text-[#F8FAFC] placeholder-[#71717A] focus:ring-1 focus:ring-[#8B5CF6] focus:border-[#8B5CF6] focus:outline-none text-sm transition-all"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#71717A]">
                    <HiOutlineLockClosed size={17} />
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="block w-full pl-10 pr-3.5 py-2.5 bg-[#0D0915] border border-[#2A2038] rounded-xl text-[#F8FAFC] placeholder-[#71717A] focus:ring-1 focus:ring-[#8B5CF6] focus:border-[#8B5CF6] focus:outline-none text-sm transition-all"
                    required
                  />
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl shadow-md text-sm font-semibold text-white bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#8B5CF6] disabled:opacity-50 transition-all active:scale-[0.98] mt-1"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <HiOutlineArrowRight size={15} />
                  </>
                )}
              </button>
            </form>

            <div className="mt-5 text-center text-xs text-[#71717A] pt-4 border-t border-[#2A2038]">
              Don't have an account?{' '}
              <Link to="/signup" className="font-semibold text-[#A855F7] hover:text-[#EC4899] transition-colors">
                Create an account
              </Link>
            </div>
          </div>

          {/* Back to landing */}
          <div className="mt-4 text-center">
            <Link to="/" className="text-xs text-[#71717A] hover:text-[#A1A1AA] transition-colors">
              ← Back to home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
