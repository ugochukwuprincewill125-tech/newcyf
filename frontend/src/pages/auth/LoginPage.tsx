import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService } from '../../services/auth.service';
import { extractApiError } from '../../services/api';
import { validateEmail } from '../../utils/validation';
import { CyfLogo } from '../../components/common/CyfLogo';

const REMEMBERED_EMAIL_KEY = 'cyf_remembered_email';

const inputClass =
  'w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0B102E] placeholder:text-slate-400 focus:border-[#0012D8] focus:outline-none focus:ring-2 focus:ring-[#0012D8]/15 transition-colors';

export function LoginPage() {
  const { login, setUserDirect } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'reset' | 'admin-setup'>('login');
  const [bootstrapInfo, setBootstrapInfo] = useState<{ has_admin: boolean; passcode_configured: boolean }>({
    has_admin: true,
    passcode_configured: false,
  });

  const [email, setEmail] = useState(() => localStorage.getItem(REMEMBERED_EMAIL_KEY) || '');
  const [rememberMe, setRememberMe] = useState(() => Boolean(localStorage.getItem(REMEMBERED_EMAIL_KEY)));
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [passcode, setPasscode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    authService
      .bootstrapStatus()
      .then((info) => setBootstrapInfo(info))
      .catch(() => {});
  }, []);

  const switchMode = (next: 'login' | 'reset' | 'admin-setup') => {
    setMode(next);
    setError('');
    setResetSent(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const emailIssue = validateEmail(email);
    if (emailIssue) {
      setError(emailIssue);
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      if (rememberMe) {
        localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim());
      } else {
        localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }
      showToast(`Welcome back, ${user.first_name || user.username}.`, 'success');
      navigate(user.role === 'admin' || user.role === 'super_admin' || user.role === 'content_manager' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(extractApiError(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const emailIssue = validateEmail(email);
    if (emailIssue) {
      setError(emailIssue);
      return;
    }
    setSubmitting(true);
    try {
      const res = await authService.requestPasswordReset(email.trim());
      setResetSent(true);
      showToast(res.detail, 'success');
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleBootstrapAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!firstName.trim() || !lastName.trim()) {
      setError('Please enter your first and last name.');
      return;
    }
    const emailIssue = validateEmail(email);
    if (emailIssue) {
      setError(emailIssue);
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await authService.bootstrapAdmin({
        email: email.trim(),
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        password,
        passcode: passcode || undefined,
      });
      setUserDirect(res.user);
      showToast('Administrator account claimed and signed in.', 'success');
      navigate('/admin');
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const showAdminClaimButton = !bootstrapInfo.has_admin || bootstrapInfo.passcode_configured;

  return (
    <PageTransition>
      <section className="min-h-screen bg-gradient-to-b from-[#ECEEFF] via-[#F6F7FF] to-white py-12 sm:py-16 flex items-center">
        <div className="mx-auto max-w-md w-full px-4">
          <div className="flex items-center justify-between mb-5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0012D8] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to home
            </Link>
            <Link to="/" className="inline-flex items-center gap-2 font-display text-sm font-extrabold tracking-tight text-[var(--color-primary)]">
              <CyfLogo size={26} />
              <span>CYF AVMCC</span>
            </Link>
          </div>
          <div className="rounded-2xl border border-[#D7DCFF] bg-white p-7 sm:p-8 space-y-6 shadow-[0_14px_40px_-20px_rgba(0,18,216,0.22)]">
            <div className="flex flex-col items-start gap-3">
              <CyfLogo size={48} />
              <div>
                <p className="section-kicker">CYF AVMCC Portal</p>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B102E] mt-1 tracking-tight">
                {mode === 'login'
                  ? 'Sign in to your account'
                  : mode === 'reset'
                  ? 'Forgot password'
                  : 'First-run admin setup'}
              </h1>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                {mode === 'login'
                  ? 'Access your family space, attendance QR check-in, Daily Manna, and games.'
                  : mode === 'reset'
                  ? 'Enter your email address and we will send you a link to set a new password.'
                  : 'Claim the initial CYF AVMCC Super Administrator account.'}
              </p>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4" noValidate>
                <div>
                  <label htmlFor="login-email" className="block text-xs font-semibold text-[#0B102E] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={inputClass}
                  />
                  <p className="mt-1 text-[11px] text-slate-500">Use the email you used to register your account.</p>
                </div>
                <div>
                  <label htmlFor="login-password" className="block text-xs font-semibold text-[#0B102E] mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className={`${inputClass} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-[#0012D8] transition-colors"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">Enter your password. Click the eye icon to show it.</p>
                </div>
                <div className="flex items-center justify-between gap-3 text-xs">
                  <label htmlFor="remember-me" className="inline-flex items-center gap-2 text-slate-600 cursor-pointer select-none">
                    <input
                      id="remember-me"
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-[#CBD5E1] text-[#0012D8] focus:ring-[#0012D8]"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('reset')}
                    className="text-[#0012D8] font-semibold hover:text-[#0106B7] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary w-full justify-center py-3 disabled:opacity-60"
                >
                  {submitting ? 'Signing in...' : 'Sign In'}
                </button>
                <p className="text-center text-xs text-slate-600 pt-1">
                  Don&apos;t have an account?{' '}
                  <Link to="/register" className="text-[#0012D8] font-semibold hover:text-[#0106B7] hover:underline">
                    Join CYF
                  </Link>
                </p>
              </form>
            )}

            {mode === 'reset' && (
              <form onSubmit={handleReset} className="space-y-4" noValidate>
                {resetSent ? (
                  <div className="rounded-xl border border-[#D7DCFF] bg-[#ECEEFF] px-4 py-4 text-sm text-[#0B102E] space-y-1.5">
                    <p className="font-semibold">Check your email</p>
                    <p className="text-slate-600">
                      If an account exists for <span className="font-medium text-[#0B102E]">{email.trim()}</span>, a reset link is on its way.
                      The link expires in 2 hours.
                    </p>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="reset-email" className="block text-xs font-semibold text-[#0B102E] mb-1.5">
                      Account Email
                    </label>
                    <input
                      id="reset-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className={inputClass}
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      Enter the email linked to your account. We will send a reset link that expires in 2 hours.
                    </p>
                  </div>
                )}
                {!resetSent && (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-primary w-full justify-center py-3 disabled:opacity-60"
                  >
                    {submitting ? 'Sending...' : 'Send Reset Link'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="w-full text-center text-xs font-semibold text-slate-600 hover:text-[#0012D8] transition-colors"
                >
                  Back to Sign In
                </button>
              </form>
            )}

            {mode === 'admin-setup' && (
              <form onSubmit={handleBootstrapAdmin} className="space-y-4" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#0B102E] mb-1">First Name</label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Ernest"
                      className={inputClass}
                    />
                    <p className="mt-1 text-[11px] text-slate-500">Your first name.</p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0B102E] mb-1">Last Name</label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Prince"
                      className={inputClass}
                    />
                    <p className="mt-1 text-[11px] text-slate-500">Your last name.</p>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B102E] mb-1">Admin Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className={inputClass}
                  />
                  <p className="mt-1 text-[11px] text-slate-500">You will sign in with this email.</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B102E] mb-1">Password (min 8 chars)</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClass}
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    At least 8 characters, with one letter and one number.
                  </p>
                </div>
                {bootstrapInfo.passcode_configured && (
                  <div>
                    <label className="block text-xs font-semibold text-[#0B102E] mb-1">Setup Passcode</label>
                    <input
                      type="password"
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      className={inputClass}
                    />
                    <p className="mt-1 text-[11px] text-slate-500">The passcode set in the server settings.</p>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary w-full justify-center py-3 disabled:opacity-60"
                >
                  {submitting ? 'Setting up...' : 'Claim Administrator Account'}
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="w-full text-center text-xs font-semibold text-slate-600 hover:text-[#0012D8] transition-colors"
                >
                  Back to Sign In
                </button>
              </form>
            )}

            {showAdminClaimButton && mode === 'login' && (
              <div className="pt-4 border-t border-[#E2E5F2]">
                <button
                  type="button"
                  onClick={() => switchMode('admin-setup')}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#0012D8]/25 bg-[#ECEEFF] text-xs font-semibold text-[#0012D8] hover:bg-[#D7DCFF] transition-colors"
                >
                  <ShieldCheck className="h-4 w-4" />
                  First-Run Admin Setup
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
