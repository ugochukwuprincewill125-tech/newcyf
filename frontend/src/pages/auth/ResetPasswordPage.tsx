import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { useToast } from '../../context/ToastContext';
import { authService } from '../../services/auth.service';
import { extractApiError } from '../../services/api';
import { validatePassword } from '../../utils/validation';
import { CyfLogo } from '../../components/common/CyfLogo';

const inputClass =
  'w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0B102E] placeholder:text-slate-400 focus:border-[#0012D8] focus:outline-none focus:ring-2 focus:ring-[#0012D8]/15 transition-colors';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = (searchParams.get('token') || '').trim();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!token) {
      setError('This reset link is invalid. Request a new link from the sign-in page.');
      return;
    }
    const passwordIssue = validatePassword(newPassword);
    if (passwordIssue) {
      setError(passwordIssue);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The two passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authService.confirmPasswordReset({
        token,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setDone(true);
      showToast(res.detail, 'success');
      setTimeout(() => navigate('/login', { replace: true }), 1800);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <section className="min-h-screen bg-gradient-to-b from-[#ECEEFF] via-[#F6F7FF] to-white py-12 sm:py-16 flex items-center">
        <div className="mx-auto max-w-md w-full px-4">
          <div className="flex items-center justify-between mb-5">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0012D8] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to sign in
            </Link>
            <Link to="/" className="inline-flex items-center gap-2 font-display text-sm font-extrabold tracking-tight text-[var(--color-primary)]">
              <CyfLogo size={26} />
              <span>CYF AVMCC</span>
            </Link>
          </div>
          <div className="rounded-2xl border border-[#D7DCFF] bg-white p-7 sm:p-8 space-y-6 shadow-[0_14px_40px_-20px_rgba(0,18,216,0.22)]">
            <div className="flex flex-col items-start gap-3">
              <CyfLogo size={46} />
              <div>
                <p className="section-kicker">Account Recovery</p>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B102E] mt-1 tracking-tight">
                  Set a new password
                </h1>
                <p className="text-sm text-slate-600 mt-1.5">
                  Choose a new password for your CYF AVMCC account.
                </p>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            {done ? (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800">
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                <p>Your password has been changed. Taking you to the sign-in page...</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div>
                  <label htmlFor="new-password" className="block text-xs font-semibold text-[#0B102E] mb-1.5">
                    New password
                  </label>
                  <input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="confirm-password" className="block text-xs font-semibold text-[#0B102E] mb-1.5">
                    Confirm new password
                  </label>
                  <input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  At least 8 characters, with one letter and one number.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary w-full justify-center py-3 disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : 'Save New Password'}
                </button>
                <p className="text-center text-xs text-slate-600">
                  Need a new link?{' '}
                  <Link to="/login" className="text-[#0012D8] font-semibold hover:text-[#0106B7] hover:underline">
                    Request another
                  </Link>
                </p>
              </form>
            )}
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
