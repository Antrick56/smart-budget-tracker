import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  HiOutlineCheckCircle,
  HiOutlineExclamationCircle,
  HiOutlineClock,
  HiOutlineRefresh,
} from 'react-icons/hi';
import api from '../api/axios';

const STATE = {
  LOADING: 'loading',
  SUCCESS: 'success',
  EXPIRED: 'expired',
  INVALID: 'invalid',
  ALREADY_VERIFIED: 'already_verified',
};

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [state, setState] = useState(STATE.LOADING);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setState(STATE.INVALID);
      setMessage('No verification token found in this link.');
      return;
    }

    async function verify() {
      try {
        const res = await api.get(`/auth/verify-email?token=${encodeURIComponent(token)}`);
        if (res.data?.already_verified) {
          setState(STATE.ALREADY_VERIFIED);
        } else {
          setState(STATE.SUCCESS);
        }
        setMessage(res.data?.message || 'Email verified successfully.');
      } catch (err) {
        const serverMsg = err.response?.data?.message || '';
        if (serverMsg.toLowerCase().includes('expired')) {
          setState(STATE.EXPIRED);
        } else {
          setState(STATE.INVALID);
        }
        setMessage(serverMsg || 'This verification link is invalid.');
      }
    }

    verify();
  }, [token]);

  const config = {
    [STATE.LOADING]: {
      icon: null,
      title: 'Verifying Your Email…',
      subtitle: 'Please wait while we confirm your address.',
      iconColor: '',
      iconBg: '',
    },
    [STATE.SUCCESS]: {
      icon: HiOutlineCheckCircle,
      title: 'Email Verified!',
      subtitle: 'Your account is active. You can now sign in to BudgetTracker.',
      iconColor: '#34D399',
      iconBg: '#34D39918',
    },
    [STATE.ALREADY_VERIFIED]: {
      icon: HiOutlineCheckCircle,
      title: 'Already Verified',
      subtitle: 'Your email address has already been verified. Sign in to continue.',
      iconColor: '#8B5CF6',
      iconBg: '#8B5CF618',
    },
    [STATE.EXPIRED]: {
      icon: HiOutlineClock,
      title: 'Link Expired',
      subtitle: 'This verification link has expired. Request a new one below.',
      iconColor: '#FBBF24',
      iconBg: '#FBBF2418',
    },
    [STATE.INVALID]: {
      icon: HiOutlineExclamationCircle,
      title: 'Invalid Link',
      subtitle: message || 'This verification link is invalid or has already been used.',
      iconColor: '#FB7185',
      iconBg: '#FB718518',
    },
  };

  const { icon: Icon, title, subtitle, iconColor, iconBg } = config[state];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#08060D] px-4 relative overflow-hidden">
      {/* Background */}
      <div
        className="absolute inset-0 z-0"
        style={{ backgroundImage: 'url(/images/budgettracker-hero.jpg)', backgroundSize: 'cover', backgroundPosition: 'center' }}
      />
      <div className="absolute inset-0 z-0" style={{ background: 'rgba(8,4,20,0.88)' }} />
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-80 h-80 bg-[#8B5CF6]/15 rounded-full blur-3xl pointer-events-none" />

      {/* Card */}
      <div className="relative z-10 max-w-md w-full bg-[#14101F]/90 backdrop-blur-2xl border border-[#5B21B6]/40 rounded-3xl p-8 shadow-2xl text-center">
        {/* Logo */}
        <div className="flex items-center justify-center mb-6">
          <Link to="/" className="hover:opacity-95 transition-opacity">
            <img
              src="/images/budgettracker-logo-wordmark.png"
              alt="BudgetTracker — Fintech Suite"
              className="h-8 object-contain"
            />
          </Link>
        </div>

        {/* Status icon */}
        {state === STATE.LOADING ? (
          <div className="w-14 h-14 rounded-2xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 flex items-center justify-center mx-auto mb-5">
            <div className="w-7 h-7 border-2 border-[#8B5CF6] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          Icon && (
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-5"
              style={{ background: iconBg, border: `1px solid ${iconColor}30` }}
            >
              <Icon size={28} style={{ color: iconColor }} />
            </div>
          )
        )}

        <h2 className="text-xl font-extrabold text-[#F8FAFC] mb-2">{title}</h2>
        <p className="text-sm text-[#A1A1AA] leading-relaxed mb-6">{subtitle}</p>

        {/* Actions */}
        {state === STATE.SUCCESS || state === STATE.ALREADY_VERIFIED ? (
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-90 transition-all"
          >
            Sign In to Your Account
          </Link>
        ) : state === STATE.EXPIRED ? (
          <div className="space-y-3">
            <ResendVerificationButton />
            <div>
              <Link to="/signup" className="text-xs text-[#71717A] hover:text-[#A1A1AA] transition-colors">
                Create a new account instead
              </Link>
            </div>
          </div>
        ) : state === STATE.INVALID ? (
          <div className="space-y-3">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-[#F8FAFC] border border-[#2A2038] hover:border-[#5B21B6]/50 hover:bg-[#14101F] transition-all"
            >
              Go to Sign In
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* Inline resend component */
function ResendVerificationButton() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleResend(e) {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/resend-verification', { email });
      setSent(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resend. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="bg-[#34D399]/10 border border-[#34D399]/30 rounded-2xl p-3 text-xs text-[#34D399]">
        <HiOutlineCheckCircle size={14} className="inline mr-1.5" />
        Verification email resent! Check your inbox.
      </div>
    );
  }

  return (
    <form onSubmit={handleResend} className="space-y-2">
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Enter your email address"
        className="w-full px-3.5 py-2.5 bg-[#0D0915] border border-[#2A2038] rounded-xl text-[#F8FAFC] placeholder-[#71717A] focus:ring-1 focus:ring-[#8B5CF6] focus:border-[#8B5CF6] focus:outline-none text-xs transition-all"
        required
      />
      {error && <p className="text-xs text-[#FB7185]">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-90 disabled:opacity-50 transition-all"
      >
        {loading ? (
          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : (
          <HiOutlineRefresh size={14} />
        )}
        {loading ? 'Sending…' : 'Resend Verification Email'}
      </button>
    </form>
  );
}
