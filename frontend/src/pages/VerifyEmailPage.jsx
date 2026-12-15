import { useEffect, useState, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  HiOutlineCheckCircle,
  HiOutlineExclamationCircle,
  HiOutlineClock,
  HiOutlineRefresh,
  HiOutlineMail,
} from 'react-icons/hi';
import api from '../api/axios';
import { AuthLayout, Button, FormField, Input } from '../components/ui';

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

  const verifiedTokenRef = useRef(null);

  useEffect(() => {
    if (!token) {
      setState(STATE.INVALID);
      setMessage('No verification token found in this link.');
      return;
    }

    // Prevent React 18 StrictMode double-invocation from consuming the single-use token twice
    if (verifiedTokenRef.current === token) return;
    verifiedTokenRef.current = token;

    let cancelled = false;
    async function verify() {
      try {
        const res = await api.get(`/auth/verify-email?token=${encodeURIComponent(token)}`);
        if (cancelled) return;
        if (res.data?.already_verified) {
          setState(STATE.ALREADY_VERIFIED);
        } else {
          setState(STATE.SUCCESS);
        }
        setMessage(res.data?.message || 'Email verified successfully.');
      } catch (err) {
        if (cancelled) return;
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
    return () => {
      cancelled = true;
    };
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
    <AuthLayout
      title={title}
      subtitle={subtitle}
      heroTitle="Verified Financial Workspace."
      heroSubtitle="Email verification ensures only authorized account owners access personal transaction history and budget configurations."
      heroBadge="Email Verification"
    >
      <div className="text-center space-y-5">
        {state === STATE.LOADING ? (
          <div className="w-14 h-14 rounded-2xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 flex items-center justify-center mx-auto">
            <div className="w-7 h-7 border-2 border-[#8B5CF6] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          Icon && (
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto"
              style={{ background: iconBg, border: `1px solid ${iconColor}30` }}
            >
              <Icon size={28} style={{ color: iconColor }} aria-hidden="true" />
            </div>
          )
        )}

        {state === STATE.SUCCESS || state === STATE.ALREADY_VERIFIED ? (
          <Link
            to="/login"
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-95 shadow-glow-purple transition-all"
          >
            Sign In to Your Account
          </Link>
        ) : state === STATE.EXPIRED ? (
          <div className="space-y-4 text-left">
            <ResendVerificationButton />
            <div className="text-center">
              <Link to="/signup" className="text-xs text-[#9494A6] hover:text-[#F8FAFC] transition-colors">
                Create a new account instead
              </Link>
            </div>
          </div>
        ) : state === STATE.INVALID ? (
          <div className="space-y-4 text-left">
            <ResendVerificationButton />
            <div className="text-center">
              <Link
                to="/login"
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-[#F8FAFC] border border-[#2A2038] hover:border-[#4C376B] hover:bg-[#1B1429] transition-all"
              >
                Go to Sign In
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </AuthLayout>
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
    if (!email.trim()) return;
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/resend-verification', { email: email.trim() });
      setSent(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resend. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="bg-[#34D399]/10 border border-[#34D399]/30 rounded-2xl p-3.5 text-xs text-[#34D399] flex items-center gap-2">
        <HiOutlineCheckCircle size={16} className="flex-shrink-0" aria-hidden="true" />
        <span>Verification email resent! Check your inbox.</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleResend} className="space-y-3">
      <FormField label="Email Address" htmlFor="resend-verify-email" error={error} required>
        <Input
          id="resend-verify-email"
          type="email"
          icon={HiOutlineMail}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
        />
      </FormField>
      <Button type="submit" loading={loading} className="w-full">
        {!loading && <HiOutlineRefresh size={15} aria-hidden="true" />}
        {loading ? 'Sending…' : 'Resend Verification Email'}
      </Button>
    </form>
  );
}
