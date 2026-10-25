import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import {
  HiOutlineLockClosed,
  HiOutlineMail,
  HiOutlineUser,
  HiOutlineShieldCheck,
  HiOutlineArrowRight,
  HiOutlineMailOpen,
} from 'react-icons/hi';

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  // After submit: show "check your email" state if verification is required
  const [verificationSent, setVerificationSent] = useState(false);
  const { signup } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name || !email || !password) {
      toast.error('Please fill in all fields.');
      return;
    }
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const result = await signup(name, email, password);
      // If the server returns verification_required, show check-email screen
      if (result?.data?.verification_required) {
        setVerificationSent(true);
        toast.success('Account created! Please verify your email.');
      } else {
        // Legacy path: immediate login (no verification required)
        toast.success('Account created successfully!');
        navigate('/dashboard');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  /* ── Verification-sent screen ─────────────────────────────── */
  if (verificationSent) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#08060D] px-4 relative overflow-hidden">
        <div
          className="absolute inset-0 z-0"
          style={{ backgroundImage: 'url(/images/budgettracker-hero.jpg)', backgroundSize: 'cover', backgroundPosition: 'center' }}
        />
        <div className="absolute inset-0 z-0" style={{ background: 'rgba(8,4,20,0.88)' }} />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-80 h-80 bg-[#8B5CF6]/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-md w-full bg-[#14101F]/90 backdrop-blur-2xl border border-[#5B21B6]/40 rounded-3xl p-8 shadow-2xl text-center">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#8B5CF6] to-[#DB2777] flex items-center justify-center mx-auto mb-5 shadow-lg">
            <HiOutlineMailOpen size={26} className="text-white" />
          </div>
          <h2 className="text-xl font-extrabold text-[#F8FAFC] mb-2">Check Your Email</h2>
          <p className="text-sm text-[#A1A1AA] leading-relaxed mb-6">
            We've sent a verification link to <span className="text-[#C4B5FD] font-semibold">{email}</span>. 
            Click the link to activate your account and sign in.
          </p>
          <div className="bg-[#0D0915] rounded-2xl p-4 border border-[#2A2038] mb-6 text-xs text-[#71717A] leading-relaxed">
            Didn't receive it? Check your spam folder. The link expires in 24 hours.
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-90 transition-all"
          >
            Go to Sign In
            <HiOutlineArrowRight size={15} />
          </Link>
          <div className="mt-4 text-xs text-[#71717A]">
            Wrong email?{' '}
            <button onClick={() => setVerificationSent(false)} className="text-[#A855F7] hover:text-[#EC4899] transition-colors font-semibold">
              Go back
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex overflow-hidden">
      {/* ── LEFT PANEL — Money image (desktop only) ─────────── */}
      <div
        className="hidden lg:flex lg:w-[58%] relative flex-col justify-between p-10"
        style={{
          backgroundImage: 'url(/images/budgettracker-hero.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      >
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
            Your Financial<br />
            <span className="bg-gradient-to-r from-[#A855F7] to-[#EC4899] bg-clip-text text-transparent">
              Journey Starts Here.
            </span>
          </h2>
          <p className="text-sm text-[#C4B5FD] leading-relaxed max-w-xs">
            Create your account and get instant access to a full-featured personal finance platform.
          </p>
          <div className="mt-8 space-y-2.5">
            {[
              'Set up categories, budgets & goals',
              'Blockchain-verified transaction history',
              'AI-powered insights from day one',
            ].map((feat) => (
              <div key={feat} className="flex items-center gap-2 text-xs text-[#E9D5FF]">
                <HiOutlineShieldCheck size={14} className="text-[#A855F7] flex-shrink-0" />
                <span>{feat}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-[10px] text-[#71717A]">
          Cryptographic Financial Management System
        </div>
      </div>

      {/* ── RIGHT PANEL — Signup form ────────────────────────── */}
      <div className="flex-1 flex flex-col justify-center bg-[#08060D] px-6 sm:px-10 py-12 relative overflow-hidden">
        {/* Mobile background */}
        <div
          className="lg:hidden absolute inset-0 z-0"
          style={{ backgroundImage: 'url(/images/budgettracker-hero.jpg)', backgroundSize: 'cover', backgroundPosition: 'center' }}
        />
        <div className="lg:hidden absolute inset-0 z-0" style={{ background: 'rgba(8, 4, 20, 0.88)' }} />

        <div className="absolute top-1/3 right-0 w-64 h-64 bg-[#8B5CF6]/10 rounded-full blur-3xl pointer-events-none" />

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
            <h1 className="text-2xl font-extrabold text-[#F8FAFC] tracking-tight">Create Your Account</h1>
            <p className="text-sm text-[#C4B5FD] mt-1">Start your financial management journey</p>
          </div>

          {/* Card */}
          <div className="bg-[#14101F]/90 backdrop-blur-2xl border border-[#5B21B6]/40 rounded-3xl p-6 sm:p-8 shadow-2xl">
            <div className="mb-5">
              <h2 className="text-base font-bold text-[#F8FAFC]">Get Started</h2>
              <p className="text-xs text-[#A1A1AA] mt-0.5">Create your portfolio and cryptographic audit vault</p>
            </div>

            <form className="space-y-4" onSubmit={handleSubmit}>
              {/* Name */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#71717A]">
                    <HiOutlineUser size={17} />
                  </div>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="John Doe"
                    className="block w-full pl-10 pr-3.5 py-2.5 bg-[#0D0915] border border-[#2A2038] rounded-xl text-[#F8FAFC] placeholder-[#71717A] focus:ring-1 focus:ring-[#8B5CF6] focus:border-[#8B5CF6] focus:outline-none text-sm transition-all"
                    required
                  />
                </div>
              </div>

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
                    placeholder="At least 6 characters"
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
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <>
                    <span>Create Account</span>
                    <HiOutlineArrowRight size={15} />
                  </>
                )}
              </button>
            </form>

            <div className="mt-5 text-center text-xs text-[#71717A] pt-4 border-t border-[#2A2038]">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-[#A855F7] hover:text-[#EC4899] transition-colors">
                Sign In
              </Link>
            </div>
          </div>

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
