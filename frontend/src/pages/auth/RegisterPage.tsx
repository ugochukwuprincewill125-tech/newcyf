import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Check, Eye, EyeOff } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { familyService } from '../../services/family.service';
import { extractApiError } from '../../services/api';
import { getFamilyPresetBySlug } from '../../theme/familyTheme';
import { normalizePhone, validateEmail, validatePassword, validatePhone } from '../../utils/validation';
import { CyfLogo } from '../../components/common/CyfLogo';
import type { Family } from '../../types';

const FALLBACK_FAMILIES: Array<Pick<Family, 'name' | 'slug' | 'color_name' | 'color_hex' | 'motto'>> = [
  { name: 'Agape Family', slug: 'agape', color_name: 'Dark Green', color_hex: '#166534', motto: 'Love in action' },
  { name: "Lord's Favour Family", slug: 'lords-favour', color_name: 'Yellow', color_hex: '#EAB308', motto: 'Favored to flourish' },
  { name: 'Faith Family', slug: 'faith', color_name: 'Red', color_hex: '#DC2626', motto: 'Rooted and built up in Him' },
  { name: 'Triumphant Family', slug: 'triumphant', color_name: 'Blue', color_hex: '#1D4ED8', motto: 'Christ at the centre' },
];

const inputClass =
  'w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-3 text-sm text-[#0B102E] placeholder:text-slate-400 focus:border-[#0012D8] focus:outline-none focus:ring-2 focus:ring-[#0012D8]/15 transition-colors';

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
    familyService
      .list()
      .then((list) => {
        setFamilies(list);
        if (list.length > 0 && !list.some((f) => f.slug === form.family_slug)) {
          setForm((prev) => ({ ...prev, family_slug: list[0].slug }));
        }
      })
      .catch(() => {});
    // The family list only needs to load once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setField = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhoneChange = (value: string) => {
    setField('phone', value.replace(/[^0-9]/g, '').slice(0, 11));
  };

  const familyOptions = families.length > 0 ? families : (FALLBACK_FAMILIES as Family[]);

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
      <section className="min-h-screen bg-gradient-to-b from-[#ECEEFF] via-[#F6F7FF] to-white py-12 sm:py-16 flex items-center">
        <div className="mx-auto max-w-3xl w-full px-4">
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
          <div className="rounded-2xl border border-[#D7DCFF] bg-white p-7 sm:p-10 space-y-7 shadow-[0_14px_40px_-20px_rgba(0,18,216,0.22)]">
            <div className="flex items-start gap-4 max-w-2xl">
              <CyfLogo size={54} className="hidden sm:inline-flex mt-0.5" />
              <div>
                <p className="section-kicker">Become a Member</p>
                <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0B102E] mt-1 tracking-tight">
                  Join CYF AVMCC
                </h1>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Create your fellowship profile and choose the CYF family you belong to. Your family colour will
                  personalise your member dashboard after sign-in.
                </p>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-first" className="block text-xs font-semibold text-[#0B102E] mb-1.5">
                    First Name
                  </label>
                  <input
                    id="reg-first"
                    type="text"
                    autoComplete="given-name"
                    placeholder="Ernest"
                    value={form.first_name}
                    onChange={(e) => setField('first_name', e.target.value)}
                    className={inputClass}
                  />
                  <p className="mt-1 text-[11px] text-slate-500">Enter your first name.</p>
                </div>
                <div>
                  <label htmlFor="reg-last" className="block text-xs font-semibold text-[#0B102E] mb-1.5">
                    Last Name
                  </label>
                  <input
                    id="reg-last"
                    type="text"
                    autoComplete="family-name"
                    placeholder="Prince"
                    value={form.last_name}
                    onChange={(e) => setField('last_name', e.target.value)}
                    className={inputClass}
                  />
                  <p className="mt-1 text-[11px] text-slate-500">Enter your last name.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-email" className="block text-xs font-semibold text-[#0B102E] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(e) => setField('email', e.target.value)}
                    className={inputClass}
                  />
                  <p className="mt-1 text-[11px] text-slate-500">Use an email you can access. You will sign in with it.</p>
                </div>
                <div>
                  <label htmlFor="reg-phone" className="block text-xs font-semibold text-[#0B102E] mb-1.5">
                    Phone Number <span className="text-slate-500 font-normal">(Private)</span>
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={11}
                    placeholder="09025968416"
                    value={form.phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    className={inputClass}
                  />
                  <p className="mt-1 text-[11px] text-slate-500">11 digits, e.g. 09025968416.</p>
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-end justify-between gap-2 mb-2.5">
                  <label className="block text-xs font-semibold text-[#0B102E]">Select Your CYF Family</label>
                  <span className="text-[11px] text-slate-500">This sets your dashboard accent colour</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {familyOptions.map((f) => {
                    const selected = form.family_slug === f.slug;
                    const preset = getFamilyPresetBySlug(f.slug);
                    const colorHex = preset.key !== 'default' ? preset.color : f.color_hex;
                    const textAccent = preset.key !== 'default' ? preset.mutedText : f.color_hex;
                    const checkInk = preset.key === 'lords-favour' ? '#422006' : '#FFFFFF';
                    return (
                      <button
                        key={f.slug}
                        type="button"
                        onClick={() => setField('family_slug', f.slug)}
                        className="relative text-left rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5"
                        style={{
                          borderColor: selected ? colorHex : '#D7DCFF',
                          backgroundColor: selected ? preset.soft : '#FFFFFF',
                          boxShadow: selected ? `0 0 0 2px ${colorHex}40` : 'none',
                        }}
                        aria-pressed={selected}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span
                              className="inline-block h-4 w-4 rounded-full ring-2 ring-white shadow-sm shrink-0"
                              style={{ backgroundColor: colorHex }}
                              aria-hidden="true"
                            />
                            <div>
                              <p className="text-sm font-bold text-[#0B102E] leading-tight">{f.name}</p>
                              <p className="text-[11px] font-semibold mt-0.5" style={{ color: textAccent }}>
                                {f.color_name} family
                              </p>
                            </div>
                          </div>
                          <span
                            className="h-5 w-5 rounded-full border flex items-center justify-center shrink-0 transition-colors"
                            style={{
                              borderColor: selected ? colorHex : '#CBD5E1',
                              backgroundColor: selected ? colorHex : '#FFFFFF',
                              color: checkInk,
                            }}
                            aria-hidden="true"
                          >
                            {selected && <Check className="h-3 w-3" />}
                          </span>
                        </div>
                        {f.motto && (
                          <p className="text-[11px] text-slate-600 mt-3 line-clamp-1 italic pl-7">“{f.motto}”</p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-xs font-semibold text-[#0B102E] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={(e) => setField('password', e.target.value)}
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
                <p className="mt-1 text-[11px] text-slate-500">
                  At least 8 characters, with one letter and one number.
                </p>
              </div>

              <div>
                <label htmlFor="reg-confirm-password" className="block text-xs font-semibold text-[#0B102E] mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id="reg-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Type the same password again"
                    value={form.confirm_password}
                    onChange={(e) => setField('confirm_password', e.target.value)}
                    className={`${inputClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((visible) => !visible)}
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-[#0012D8] transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">Type the same password again.</p>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-center gap-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary w-full sm:w-auto justify-center px-8 py-3.5 disabled:opacity-60"
                >
                  {submitting ? 'Creating Account...' : 'Create CYF Account'}
                </button>
                <p className="text-xs text-slate-600">
                  Already have an account?{' '}
                  <Link to="/login" className="text-[#0012D8] font-semibold hover:text-[#0106B7] hover:underline">
                    Sign In
                  </Link>
                </p>
              </div>
            </form>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
