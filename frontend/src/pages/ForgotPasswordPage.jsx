import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AuthLayout, FormField, Input, Button } from '../components/ui';
import { HiOutlineMail, HiOutlineArrowRight, HiOutlineMailOpen } from 'react-icons/hi';
import api from '../api/axios';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('Please enter your email address.');
      toast.error('Please enter your email address.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.post('/auth/forgot-password', { email: trimmedEmail });
      setSubmitted(true);
      toast.success(
        res.data?.message || 'If an account with that email exists, a password reset link has been sent.'
      );
    } catch (err) {
      const msg =
        err.response?.data?.message || 'Unable to process password reset request. Please try again.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title={submitted ? 'Check Your Email' : 'Forgot Password'}
      subtitle={
        submitted
          ? 'Follow the instructions sent to your inbox.'
          : "Enter your account email and we'll send a single-use reset link."
      }
      heroTitle="Account Recovery Without Compromise."
      heroSubtitle="Reset links use single-use SHA-256 tokens valid for 30 minutes and never expose account existence."
      footer={
        <p className="text-center text-xs text-[#9494A6]">
          Remember your password?{' '}
          <Link to="/login" className="font-semibold text-[#A855F7] hover:text-[#EC4899] transition-colors">
            Sign in
          </Link>
        </p>
      }
    >
      {submitted ? (
        <div className="text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#8B5CF6] to-[#DB2777] flex items-center justify-center mx-auto shadow-lg">
            <HiOutlineMailOpen size={26} className="text-white" aria-hidden="true" />
          </div>
          <p className="text-sm text-[#B4B4C0] leading-relaxed">
            If an account exists for{' '}
            <span className="text-[#E9D5FF] font-semibold break-all">{email.trim()}</span>, we&apos;ve sent a password reset link.
          </p>
          <div className="bg-[#0D0915] rounded-2xl p-4 border border-[#2A2038] text-xs text-[#9494A6] leading-relaxed">
            The reset link expires in <strong className="text-[#F8FAFC]">30 minutes</strong> and can only be used once. Check your spam folder if it doesn&apos;t arrive.
          </div>
          <Link
            to="/login"
            className="inline-flex items-center justify-center gap-2 w-full min-h-[42px] px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-95 transition-all"
          >
            <span>Back to Sign In</span>
            <HiOutlineArrowRight size={15} aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setErrorMsg('');
            }}
            className="text-xs font-semibold text-[#A855F7] hover:text-[#EC4899] transition-colors"
          >
            Try a different email
          </button>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <FormField label="Email Address" htmlFor="forgot-email" error={errorMsg} required>
            <Input
              id="forgot-email"
              type="email"
              icon={HiOutlineMail}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              error={errorMsg}
              autoComplete="email"
              required
            />
          </FormField>

          <Button type="submit" loading={loading} size="lg" className="w-full">
            <span>{loading ? 'Sending reset link...' : 'Send Reset Link'}</span>
            {!loading && <HiOutlineArrowRight size={16} aria-hidden="true" />}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
