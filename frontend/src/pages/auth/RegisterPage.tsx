import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
<<<<<<< HEAD
import { AlertCircle, ArrowLeft, Eye, EyeOff } from 'lucide-react';
=======
import { Check } from 'lucide-react';
>>>>>>> origin/main
import { PageTransition } from '../../components/common/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { familyService } from '../../services/family.service';
import { extractApiError } from '../../services/api';
import { normalizePhone, validateEmail, validatePassword, validatePhone } from '../../utils/validation';
import type { Family } from '../../types';

const FALLBACK_FAMILIES: Array<Pick<Family, 'name' | 'slug' | 'color_name' | 'color_hex' | 'motto'>> = [
  { name: 'Agape Family', slug: 'agape', color_name: 'Yellow', color_hex: '#D4A017', motto: 'Love in action.' },
  { name: "God's Favor Family", slug: 'gods-favor', color_name: 'Red', color_hex: '#C43A31', motto: 'Grace upon grace.' },
  { name: 'Faith Family', slug: 'faith', color_name: 'Green', color_hex: '#2E8B57', motto: 'Walking by faith.' },
  { name: 'Jesus Family', slug: 'jesus', color_name: 'Blue', color_hex: '#2456A4', motto: 'Christ at the center.' },
];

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
    familyService.list().then((list) => {
      setFamilies(list);
      if (list.length > 0 && !list.some((f) => f.slug === form.family_slug)) {
        setForm((p) => ({ ...p, family_slug: list[0].slug }));
      }
    }).catch(() => {});
  }, []);

<<<<<<< HEAD
  const setField = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhoneChange = (value: string) => {
    setField('phone', value.replace(/[^0-9]/g, '').slice(0, 11));
  };
=======
  const familyOptions = (families.length > 0 ? families : (FALLBACK_FAMILIES as Family[]));
>>>>>>> origin/main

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
<<<<<<< HEAD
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
=======
      <section className="pt-28 pb-20 min-h-[85vh] bg-[#F6F8FB] flex items-center">
        <div className="mx-auto max-w-3xl w-full px-4">
          <div className="rounded-2xl border border-[#E3EAF3] bg-white p-7 sm:p-10 space-y-7 shadow-[0_8px_30px_rgba(8,29,58,0.06)]">
            <div className="max-w-xl">
              <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#2456A4]">Become a Member</p>
              <h1 className="font-display text-3xl sm:text-4xl font-normal text-[#17243A] mt-2">Join CYF AVMCC</h1>
              <p className="text-sm text-[#526075] mt-2 leading-relaxed">
                Create your fellowship profile and choose the CYF family you belong to. Your family colour will personalise your member dashboard after sign-in.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-first" className="block text-xs font-semibold text-[#17243A] mb-1.5">First Name</label>
                  <input id="reg-first" type="text" required value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} className="w-full rounded-xl border border-[#D9E4F2] px-3.5 py-3 text-sm focus:border-[#3976D5] focus:ring-0" />
                </div>
                <div>
                  <label htmlFor="reg-last" className="block text-xs font-semibold text-[#17243A] mb-1.5">Last Name</label>
                  <input id="reg-last" type="text" required value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} className="w-full rounded-xl border border-[#D9E4F2] px-3.5 py-3 text-sm focus:border-[#3976D5] focus:ring-0" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-email" className="block text-xs font-semibold text-[#17243A] mb-1.5">Email Address</label>
                  <input id="reg-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-[#D9E4F2] px-3.5 py-3 text-sm focus:border-[#3976D5] focus:ring-0" />
                </div>
                <div>
                  <label htmlFor="reg-phone" className="block text-xs font-semibold text-[#17243A] mb-1.5">Phone Number <span className="text-[#7A8798] font-normal">(Private)</span></label>
                  <input id="reg-phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border border-[#D9E4F2] px-3.5 py-3 text-sm focus:border-[#3976D5] focus:ring-0" />
>>>>>>> origin/main
                </div>
              </div>

              <div>
<<<<<<< HEAD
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
=======
                <div className="flex items-end justify-between gap-4 mb-2">
                  <label className="block text-xs font-semibold text-[#17243A]">Select Your CYF Family</label>
                  <span className="text-[11px] text-[#6B7C93]">This sets your dashboard accent colour</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {familyOptions.map((f) => {
                    const selected = form.family_slug === f.slug;
                    return (
                      <button
                        key={f.slug}
                        type="button"
                        onClick={() => setForm({ ...form, family_slug: f.slug })}
                        className="relative text-left rounded-xl border p-4 transition-all duration-200"
                        style={{
                          borderColor: selected ? f.color_hex : '#DCE6F2',
                          backgroundColor: selected ? `${f.color_hex}10` : '#FFFFFF',
                          boxShadow: selected ? `0 0 0 2px ${f.color_hex}33` : 'none',
                        }}
                        aria-pressed={selected}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="inline-block h-4 w-4 rounded-full ring-2 ring-white shadow-sm shrink-0" style={{ backgroundColor: f.color_hex }} aria-hidden="true" />
                            <div>
                              <p className="text-sm font-bold text-[#17243A] leading-tight">{f.name}</p>
                              <p className="text-[11px] mt-0.5" style={{ color: f.color_hex }}>{f.color_name} family</p>
                            </div>
                          </div>
                          <span
                            className={`h-5 w-5 rounded-full border flex items-center justify-center shrink-0 transition-colors`}
                            style={{ borderColor: selected ? f.color_hex : '#CBD7E6', backgroundColor: selected ? f.color_hex : '#fff', color: '#fff' }}
                            aria-hidden="true"
                          >
                            {selected && <Check className="h-3 w-3" />}
                          </span>
                        </div>
                        {f.motto && <p className="text-[11px] text-[#6B7C93] mt-3 line-clamp-1 italic pl-7">“{f.motto}”</p>}
                      </button>
                    );
                  })}
>>>>>>> origin/main
                </div>
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-xs font-semibold text-[#17243A] mb-1.5">Password <span className="text-[#7A8798] font-normal">(minimum 8 characters)</span></label>
                <input id="reg-password" type="password" minLength={8} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full rounded-xl border border-[#D9E4F2] px-3.5 py-3 text-sm focus:border-[#3976D5] focus:ring-0" />
              </div>

<<<<<<< HEAD
              <p className="text-center text-xs text-[#526075]">
                Already have an account?{' '}
                <Link to="/login" className="text-[#123B78] font-semibold hover:underline">
                  Login
                </Link>
              </p>
=======
              <div className="pt-2 flex flex-col sm:flex-row items-center gap-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-[#123B78] text-white text-sm font-semibold hover:bg-[#081D3A] disabled:opacity-60 transition-colors shadow-sm"
                >
                  {submitting ? 'Creating Account...' : 'Create CYF Account'}
                </button>
                <p className="text-xs text-[#526075]">
                  Already have an account?{' '}
                  <Link to="/login" className="text-[#123B78] font-semibold hover:underline">Sign in here</Link>
                </p>
              </div>
>>>>>>> origin/main
            </form>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
