import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { familyService } from '../../services/family.service';
import { extractApiError } from '../../services/api';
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
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    familyService.list().then(setFamilies).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await register(form);
      showToast('Welcome to CYF AVMCC! Your member account is ready.', 'success');
      navigate('/dashboard');
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <section className="pt-28 pb-20 min-h-[85vh] bg-[#F5F8FC] flex items-center">
        <div className="mx-auto max-w-lg w-full px-4">
          <div className="rounded-xl border border-[#E3EAF3] bg-white p-7 sm:p-8 space-y-6">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#2456A4]">Become a Member</p>
              <h1 className="font-display text-2xl font-extrabold text-[#17243A] mt-1">Join CYF AVMCC</h1>
              <p className="text-sm text-[#526075] mt-1">
                Create your fellowship profile and choose your CYF family.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-first" className="block text-xs font-semibold text-[#17243A] mb-1.5">
                    First Name
                  </label>
                  <input
                    id="reg-first"
                    type="text"
                    required
                    value={form.first_name}
                    onChange={(e) => setForm({ ...form, first_name: e.target.value })}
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
                    required
                    value={form.last_name}
                    onChange={(e) => setForm({ ...form, last_name: e.target.value })}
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
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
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
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-lg border border-[#E3EAF3] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="reg-family" className="block text-xs font-semibold text-[#17243A] mb-1.5">
                    Select CYF Family
                  </label>
                  <select
                    id="reg-family"
                    value={form.family_slug}
                    onChange={(e) => setForm({ ...form, family_slug: e.target.value })}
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
                  Password (minimum 8 characters)
                </label>
                <input
                  id="reg-password"
                  type="password"
                  minLength={8}
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full rounded-lg border border-[#E3EAF3] px-3.5 py-2.5 text-sm"
                />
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
                  Sign in here
                </Link>
              </p>
            </form>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
