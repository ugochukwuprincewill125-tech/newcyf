import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { familyService } from '../../services/family.service';
import { extractApiError } from '../../services/api';
import { normalizePhone, validateEmail, validatePassword, validatePhone } from '../../utils/validation';
import type { Family } from '../../types';

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [families, setFamilies] = useState<Family[]>([]);
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    family_slug: 'agape',
    password: '',
    confirm_password: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    familyService.list().then(setFamilies).catch(() => {});
  }, []);

  const setField = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhoneChange = (value: string) => {
    setField('phone', value.replace(/[^0-9]/g, '').slice(0, 11));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!form.first_name.trim()) {
      setError('Please enter your first name.');
      return;
    }
    if (!form.last_name.trim()) {
      setError('Please enter your last name.');
      return;
    }
    const emailIssue = validateEmail(form.email);
    if (emailIssue) {
      setError(emailIssue);
      return;
    }
    const phoneIssue = validatePhone(form.phone);
    if (phoneIssue) {
      setError(phoneIssue);
      return;
    }
    const passwordIssue = validatePassword(form.password);
    if (passwordIssue) {
      setError(passwordIssue);
      return;
    }
    if (form.password !== form.confirm_password) {
      setError('The two passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: normalizePhone(form.phone),
        family_slug: form.family_slug,
        password: form.password,
      });
      showToast('Welcome to CYF AVMCC! Your member account is ready.', 'success');
      navigate('/dashboard');
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <section className="pt-28 pb-20 min-h-[85vh] bg-[#F5F8FC] flex items-center">
        <div className="mx-auto max-w-lg w-full px-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 mb-4 text-xs font-semibold text-[#526075] hover:text-[#123B78]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>
          <div className="rounded-xl border border-[#E3EAF3] bg-white p-7 sm:p-8 space-y-6">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#2456A4]">Become a Member</p>
              <h1 className="font-display text-2xl font-extrabold text-[#17243A] mt-1">Join CYF AVMCC</h1>
              <p className="text-sm text-[#526075] mt-1">
                Create your fellowship profile and choose your CYF family.
              </p>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-first" className="block text-xs font-semibold text-[#17243A] mb-1.5">
                    First Name
                  </label>
                  <input
                    id="reg-first"
                    type="text"
                    autoComplete="given-name"
                    value={form.first_name}
                    onChange={(e) => setField('first_name', e.target.value)}
                    className="w-full rounded-lg border border-[#E3EAF3] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="reg-last" className="block text-xs font-semibold text-[#17243A] mb-1.5">
                    Last Name
                  </label>
                  <input
                    id="reg-last"
                    type="text"
                    autoComplete="family-name"
                    value={form.last_name}
                    onChange={(e) => setField('last_name', e.target.value)}
                    className="w-full rounded-lg border border-[#E3EAF3] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-xs font-semibold text-[#17243A] mb-1.5">
                  Email Address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setField('email', e.target.value)}
                  className="w-full rounded-lg border border-[#E3EAF3] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-phone" className="block text-xs font-semibold text-[#17243A] mb-1.5">
                    Phone Number (Private)
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={11}
                    placeholder="08031234567"
                    value={form.phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    className="w-full rounded-lg border border-[#E3EAF3] px-3.5 py-2.5 text-sm"
                  />
                  <p className="mt-1 text-[11px] text-[#526075]">11 digits, e.g. 08031234567.</p>
                </div>
                <div>
                  <label htmlFor="reg-family" className="block text-xs font-semibold text-[#17243A] mb-1.5">
                    Select CYF Family
                  </label>
                  <select
                    id="reg-family"
                    value={form.family_slug}
                    onChange={(e) => setField('family_slug', e.target.value)}
                    className="w-full rounded-lg border border-[#E3EAF3] bg-white px-3.5 py-2.5 text-sm"
                  >
                    {families.length > 0 ? (
                      families.map((f) => (
                        <option key={f.slug} value={f.slug}>
                          {f.name} ({f.color_name})
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="agape">Agape Family (Yellow)</option>
                        <option value="gods-favor">God's Favor Family (Red)</option>
                        <option value="faith">Faith Family (Green)</option>
                        <option value="jesus">Jesus Family (Blue)</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-xs font-semibold text-[#17243A] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(e) => setField('password', e.target.value)}
                    className="w-full rounded-lg border border-[#E3EAF3] px-3.5 py-2.5 pr-11 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-[#526075] hover:text-[#123B78]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-[#526075]">
                  At least 8 characters, with one letter and one number.
                </p>
              </div>

              <div>
                <label htmlFor="reg-confirm-password" className="block text-xs font-semibold text-[#17243A] mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id="reg-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={form.confirm_password}
                    onChange={(e) => setField('confirm_password', e.target.value)}
                    className="w-full rounded-lg border border-[#E3EAF3] px-3.5 py-2.5 pr-11 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((visible) => !visible)}
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-[#526075] hover:text-[#123B78]"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-lg bg-[#123B78] text-white text-sm font-semibold hover:bg-[#081D3A] disabled:opacity-60 transition-colors"
              >
                {submitting ? 'Creating Account...' : 'Create CYF Account'}
              </button>

              <p className="text-center text-xs text-[#526075]">
                Already have an account?{' '}
                <Link to="/login" className="text-[#123B78] font-semibold hover:underline">
                  Login
                </Link>
              </p>
            </form>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
