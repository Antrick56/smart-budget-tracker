import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AuthLayout, FormField, Input, Button } from '../components/ui';
import {
  HiOutlineLockClosed,
  HiOutlineArrowRight,
  HiOutlineCheckCircle,
  HiOutlineExclamationCircle,
} from 'react-icons/hi';
import api from '../api/axios';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');

    if (!newPassword || newPassword.length < 6) {
      const msg = 'Password must be at least 6 characters long.';
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    if (newPassword.length > 72) {
      const msg = 'Password cannot exceed 72 characters.';
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    if (newPassword !== confirmPassword) {
      const msg = 'Passwords do not match.';
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/auth/reset-password', { token, newPassword });
      setSuccess(true);
      toast.success(res.data?.message || 'Password reset successfully!');
    } catch (err) {
      const msg =
        err.response?.data?.message || 'Failed to reset password. Please request a new link.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title={!token ? 'Invalid Reset Link' : success ? 'Password Reset!' : 'Choose a New Password'}
      subtitle={
        !token
          ? 'This password reset link is incomplete.'
          : success
          ? 'Your credentials have been updated.'
          : 'Enter and confirm your new BudgetTracker password below.'
      }
      footer={
        <p className="text-center text-xs text-[#9494A6]">
          <Link to="/login" className="font-semibold text-[#A855F7] hover:text-[#EC4899] transition-colors">
            &larr; Back to Sign In
          </Link>
        </p>
      }
    >
      {!token ? (
        <div className="text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#FB7185]/15 border border-[#FB7185]/30 flex items-center justify-center mx-auto text-[#FB7185]">
            <HiOutlineExclamationCircle size={28} aria-hidden="true" />
          </div>
          <p className="text-sm text-[#B4B4C0] leading-relaxed">
            No password reset token was found in this URL. Please request a new reset link.
          </p>
          <Link
            to="/forgot-password"
            className="inline-flex items-center justify-center gap-2 w-full min-h-[42px] px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-95 transition-all"
          >
            <span>Request New Reset Link</span>
            <HiOutlineArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      ) : success ? (
        <div className="text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#34D399]/15 border border-[#34D399]/30 flex items-center justify-center mx-auto text-[#34D399]">
            <HiOutlineCheckCircle size={28} aria-hidden="true" />
          </div>
          <p className="text-sm text-[#B4B4C0] leading-relaxed">
            Your password has been updated securely. You can now sign in with your new password.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center justify-center gap-2 w-full min-h-[42px] px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-95 transition-all"
          >
            <span>Sign In to Your Account</span>
            <HiOutlineArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <FormField label="New Password" htmlFor="reset-new-pw" hint="6 to 72 characters" required>
            <Input
              id="reset-new-pw"
              type="password"
              icon={HiOutlineLockClosed}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              minLength={6}
              maxLength={72}
              autoComplete="new-password"
              required
            />
          </FormField>

          <FormField label="Confirm New Password" htmlFor="reset-confirm-pw" required>
            <Input
              id="reset-confirm-pw"
              type="password"
              icon={HiOutlineLockClosed}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              minLength={6}
              maxLength={72}
              autoComplete="new-password"
              required
            />
          </FormField>

          {errorMsg && (
            <div role="alert" className="text-xs text-[#FB7185] bg-[#FB7185]/10 border border-[#FB7185]/30 rounded-xl px-3.5 py-2.5 space-y-1">
              <p>{errorMsg}</p>
              <p>
                Need a fresh link?{' '}
                <Link to="/forgot-password" className="underline text-[#E9D5FF] hover:text-white">
                  Request password reset
                </Link>
              </p>
            </div>
          )}

          <Button type="submit" loading={loading} size="lg" className="w-full">
            <span>{loading ? 'Resetting password...' : 'Reset Password'}</span>
            {!loading && <HiOutlineArrowRight size={16} aria-hidden="true" />}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
