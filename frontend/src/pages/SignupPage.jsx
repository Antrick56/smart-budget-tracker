import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { AuthLayout, FormField, Input, Button } from '../components/ui';
import {
  HiOutlineLockClosed,
  HiOutlineMail,
  HiOutlineUser,
  HiOutlineArrowRight,
  HiOutlineMailOpen,
} from 'react-icons/hi';

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [resending, setResending] = useState(false);
  const { signup } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (!cleanName || !cleanEmail || !password) {
      toast.error('Please fill in all fields.');
      return;
    }
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    if (password.length > 72) {
      toast.error('Password must be 72 characters or fewer.');
      return;
    }

    setLoading(true);
    try {
      const result = await signup(cleanName, cleanEmail, password);
      if (result?.data?.verification_required) {
        setVerificationSent(true);
        toast.success('Account created! Please verify your email.');
      } else {
        toast.success('Account created successfully!');
        navigate('/dashboard');
      }
    } catch (err) {
      if (err.response?.data?.verification_pending) {
        setVerificationSent(true);
      }
      toast.error(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (!email.trim()) return;
    setResending(true);
    try {
      const res = await api.post('/auth/resend-verification', { email: email.trim() });
      toast.success(res.data?.message || 'Verification email sent.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to resend verification link.');
    } finally {
      setResending(false);
    }
  }

  if (verificationSent) {
    return (
      <AuthLayout
        title="Verify Your Email"
        subtitle="Almost done — confirm your email address to activate sign in."
        heroTitle="Your Financial Journey Starts Here."
      >
        <div className="text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#8B5CF6] to-[#DB2777] flex items-center justify-center mx-auto shadow-lg">
            <HiOutlineMailOpen size={26} className="text-white" aria-hidden="true" />
          </div>
          <p className="text-sm text-[#B4B4C0] leading-relaxed">
            We&apos;ve sent a verification link to{' '}
            <span className="text-[#E9D5FF] font-semibold break-all">{email.trim()}</span>.
          </p>
          <div className="bg-[#0D0915] rounded-2xl p-4 border border-[#2A2038] text-xs text-[#9494A6] leading-relaxed">
            Check your inbox or spam folder. The link expires in <strong className="text-[#F8FAFC]">24 hours</strong>.
          </div>
          <div className="flex flex-col gap-3">
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-95 transition-all"
            >
              <span>Go to Sign In</span>
              <HiOutlineArrowRight size={15} aria-hidden="true" />
            </Link>
            <Button variant="secondary" onClick={handleResend} loading={resending}>
              Resend Verification Email
            </Button>
          </div>
          <button
            type="button"
            onClick={() => setVerificationSent(false)}
            className="text-xs font-semibold text-[#A855F7] hover:text-[#EC4899] transition-colors"
          >
            Use a different email
          </button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create Your Account"
      subtitle="Set up your personal finance workspace in seconds."
      heroTitle="Your Financial Journey Starts Here."
      heroSubtitle="Organize categories, cap monthly budgets, track savings milestones, and review insightful financial analytics."
      footer={
        <p className="text-center text-xs text-[#9494A6]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#A855F7] hover:text-[#EC4899] transition-colors">
            Sign In
          </Link>
        </p>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <FormField label="Full Name" htmlFor="signup-name" required>
          <Input
            id="signup-name"
            type="text"
            icon={HiOutlineUser}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Morgan"
            autoComplete="name"
            required
          />
        </FormField>

        <FormField label="Email Address" htmlFor="signup-email" required>
          <Input
            id="signup-email"
            type="email"
            icon={HiOutlineMail}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            autoComplete="email"
            required
          />
        </FormField>

        <FormField
          label="Password"
          htmlFor="signup-password"
          hint="Use 6 to 72 characters."
          required
        >
          <Input
            id="signup-password"
            type="password"
            icon={HiOutlineLockClosed}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a strong password"
            minLength={6}
            maxLength={72}
            autoComplete="new-password"
            required
          />
        </FormField>

        <Button type="submit" loading={loading} size="lg" className="w-full mt-2">
          <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
          {!loading && <HiOutlineArrowRight size={16} aria-hidden="true" />}
        </Button>
      </form>
    </AuthLayout>
  );
}
