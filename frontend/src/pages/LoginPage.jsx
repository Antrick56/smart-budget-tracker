import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { AuthLayout, FormField, Input, Button } from '../components/ui';
import { HiOutlineLockClosed, HiOutlineMail, HiOutlineArrowRight } from 'react-icons/hi';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [resending, setResending] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      toast.error('Please enter both email and password.');
      return;
    }

    setLoading(true);
    setUnverifiedEmail('');
    try {
      await login(trimmedEmail, password);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      const code = err.response?.data?.code;
      if (err.response?.status === 403 && code === 'EMAIL_NOT_VERIFIED') {
        setUnverifiedEmail(trimmedEmail);
      }
      toast.error(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  }

  async function handleResendVerification() {
    if (!unverifiedEmail) return;
    setResending(true);
    try {
      const res = await api.post('/auth/resend-verification', { email: unverifiedEmail });
      toast.success(res.data?.message || 'Verification email sent.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend verification email.');
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Sign in to access your financial dashboard and ledgers."
      heroTitle="Manage Your Money with Precision."
      heroSubtitle="Monitor income, enforce category budget caps, reach savings milestones, and review real-time analytics from one secure dashboard."
      footer={
        <div className="space-y-3 text-center text-xs text-[#9494A6]">
          {unverifiedEmail && (
            <div className="p-3 rounded-xl bg-[#FBBF24]/10 border border-[#FBBF24]/30 text-[#FBBF24] space-y-1.5">
              <p>Your email address is not verified yet.</p>
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={resending}
                className="font-semibold text-[#F8FAFC] underline hover:text-[#A855F7] disabled:opacity-50"
              >
                {resending ? 'Sending verification link...' : 'Resend verification email'}
              </button>
            </div>
          )}
          <p>
            Don&apos;t have an account?{' '}
            <Link to="/signup" className="font-semibold text-[#A855F7] hover:text-[#EC4899] transition-colors">
              Create an account
            </Link>
          </p>
        </div>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <FormField label="Email Address" htmlFor="login-email" required>
          <Input
            id="login-email"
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
          htmlFor="login-password"
          required
          rightSlot={
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-[#A855F7] hover:text-[#EC4899] transition-colors"
            >
              Forgot password?
            </Link>
          }
        >
          <Input
            id="login-password"
            type="password"
            icon={HiOutlineLockClosed}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
            required
          />
        </FormField>

        <Button type="submit" loading={loading} size="lg" className="w-full mt-2">
          <span>{loading ? 'Signing in...' : 'Sign In'}</span>
          {!loading && <HiOutlineArrowRight size={16} aria-hidden="true" />}
        </Button>
      </form>
    </AuthLayout>
  );
}
