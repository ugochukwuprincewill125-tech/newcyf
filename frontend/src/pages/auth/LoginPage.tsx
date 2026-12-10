import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService } from '../../services/auth.service';
import { extractApiError } from '../../services/api';

export function LoginPage() {
  const { login, setUserDirect } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'reset' | 'admin-setup'>('login');
  const [bootstrapInfo, setBootstrapInfo] = useState<{ has_admin: boolean; passcode_configured: boolean }>({
    has_admin: true,
    passcode_configured: false,
  });

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [passcode, setPasscode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    authService
      .bootstrapStatus()
      .then((info) => setBootstrapInfo(info))
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.first_name || user.username}.`, 'success');
      navigate(user.role === 'admin' || user.role === 'super_admin' ? '/admin' : '/dashboard');
    } catch (err) {
      showToast(extractApiError(err, 'Invalid email or password.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await authService.requestPasswordReset(email);
      showToast(res.detail, 'success');
      setMode('login');
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBootstrapAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await authService.bootstrapAdmin({
        email,
        first_name: firstName,
        last_name: lastName,
        password,
        passcode: passcode || undefined,
      });
      setUserDirect(res.user);
      showToast('Administrator account claimed and signed in.', 'success');
      navigate('/admin');
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const showAdminClaimButton = !bootstrapInfo.has_admin || bootstrapInfo.passcode_configured;

  return (
    <PageTransition>
      <section className="pt-28 pb-20 min-h-[85vh] bg-[#F5F8FC] flex items-center">
        <div className="mx-auto max-w-md w-full px-4">
          <div className="rounded-xl border border-[#E3EAF3] bg-white p-7 sm:p-8 space-y-6">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#2456A4]">CYF AVMCC Portal</p>
              <h1 className="font-display text-2xl font-extrabold text-[#17243A] mt-1">
                {mode === 'login'
                  ? 'Sign In to Your Account'
                  : mode === 'reset'
                  ? 'Reset Password'
                  : 'First-Run Admin Setup'}
              </h1>
              <p className="text-sm text-[#526075] mt-1">
                {mode === 'login'
                  ? 'Access your family space, attendance QR check-in, Daily Manna, and games.'
                  : mode === 'reset'
                  ? 'Enter your email address to receive password reset instructions.'
                  : 'Claim the initial CYF AVMCC Super Administrator account.'}
              </p>
            </div>

            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-xs font-semibold text-[#17243A] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-[#E3EAF3] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="login-password" className="block text-xs font-semibold text-[#17243A] mb-1.5">
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-[#E3EAF3] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => setMode('reset')}
                    className="text-[#123B78] font-semibold hover:underline"
                  >
                    Forgot password?
                  </button>
                  <Link to="/register" className="text-[#526075] hover:text-[#123B78]">
                    Create member account
                  </Link>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-lg bg-[#123B78] text-white text-sm font-semibold hover:bg-[#081D3A] disabled:opacity-60 transition-colors"
                >
                  {submitting ? 'Signing in...' : 'Sign In'}
                </button>
              </form>
            )}

            {mode === 'reset' && (
              <form onSubmit={handleReset} className="space-y-4">
                <div>
                  <label htmlFor="reset-email" className="block text-xs font-semibold text-[#17243A] mb-1.5">
                    Account Email
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-[#E3EAF3] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-lg bg-[#123B78] text-white text-sm font-semibold hover:bg-[#081D3A]"
                >
                  {submitting ? 'Sending...' : 'Request Reset Link'}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="w-full text-center text-xs font-semibold text-[#526075] hover:text-[#123B78]"
                >
                  Back to Sign In
                </button>
              </form>
            )}

            {mode === 'admin-setup' && (
              <form onSubmit={handleBootstrapAdmin} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#17243A] mb-1">First Name</label>
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#17243A] mb-1">Last Name</label>
                    <input
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#17243A] mb-1">Admin Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#17243A] mb-1">Password (min 8 chars)</label>
                  <input
                    type="password"
                    minLength={8}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                  />
                </div>
                {bootstrapInfo.passcode_configured && (
                  <div>
                    <label className="block text-xs font-semibold text-[#17243A] mb-1">Setup Passcode</label>
                    <input
                      type="password"
                      required
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                    />
                  </div>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-lg bg-[#123B78] text-white text-sm font-semibold hover:bg-[#081D3A]"
                >
                  {submitting ? 'Setting up...' : 'Claim Administrator Account'}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="w-full text-center text-xs font-semibold text-[#526075] hover:text-[#123B78]"
                >
                  Back to Sign In
                </button>
              </form>
            )}

            {showAdminClaimButton && mode === 'login' && (
              <div className="pt-4 border-t border-[#E3EAF3]">
                <button
                  type="button"
                  onClick={() => setMode('admin-setup')}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-[#123B78]/25 bg-[#EAF1FB]/60 text-xs font-semibold text-[#123B78] hover:bg-[#EAF1FB] transition-colors"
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
