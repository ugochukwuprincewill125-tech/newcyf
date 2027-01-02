import React, { useEffect, useState } from 'react';
import { Clock, Mail, MapPin } from 'lucide-react';
import { EditorialReveal } from '../../components/common/MotionPrimitives';
import { useToast } from '../../context/ToastContext';
import { contentService } from '../../services/content.service';
import { extractApiError } from '../../services/api';
import type { SiteSettings } from '../../types';

const DEFAULTS: SiteSettings = {
  church_name: 'CYF AVMCC',
  fellowship_name: 'Cathedral Youth Fellowship',
  tagline: '',
  service_times: 'Sundays · 4:00 PM · Midweek Bible Study · Wednesdays 5:30 PM',
  venue: 'AVMCC Youth Chapel & Main Sanctuary',
  contact_email: 'fellowship@cyfavmcc.org',
  contact_phone: '',
  address: '',
  facebook_url: '',
  instagram_url: '',
  youtube_url: '',
};

export function ContactPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '', website: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULTS);

  useEffect(() => {
    contentService.getSiteSettings().then(setSettings).catch(() => undefined);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await contentService.submitContact(form);
      showToast(res.detail, 'success');
      setSubmitted(true);
      setForm({ name: '', email: '', subject: '', message: '', website: '' });
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const infoItems = [
    {
      icon: MapPin,
      title: 'Sanctuary Location',
      value: settings.address || settings.venue,
    },
    {
      icon: Clock,
      title: 'Service Schedule',
      value: settings.service_times,
    },
    {
      icon: Mail,
      title: 'Fellowship Desk',
      value: `${settings.contact_email}${settings.contact_phone ? ` · ${settings.contact_phone}` : ''}`,
    },
  ];

  return (
    <div className="bg-white text-[var(--color-ink)]">
      <section className="py-14 sm:py-16 bg-gradient-to-b from-[#ECEEFF] to-white border-b border-[var(--color-line-blue)]/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="section-kicker">Reach Out</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[var(--color-ink)] mt-2">
            Contact CYF AVMCC
          </h1>
          <p className="text-base text-[var(--color-ink-muted)] mt-3 max-w-2xl leading-relaxed">
            Have questions about joining a family, upcoming conferences, or pastoral care? Send us a message.
          </p>
        </div>
      </section>

      <section className="py-14 sm:py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
          <EditorialReveal className="lg:col-span-5 space-y-5">
            <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
              Fellowship Information
            </h2>
            <div className="space-y-4">
              {infoItems.map(({ icon: Icon, title, value }) => (
                <div key={title} className="surface-card-soft p-5 flex items-start gap-4">
                  <div className="h-10 w-10 rounded-xl bg-white text-[var(--color-primary)] border border-[var(--color-line-blue)] flex items-center justify-center shrink-0">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--color-ink)]">{title}</p>
                    <p className="text-sm text-[var(--color-ink-muted)] mt-0.5 break-words">{value}</p>
                  </div>
                </div>
              ))}
            </div>
          </EditorialReveal>

          <EditorialReveal delay={0.08} className="lg:col-span-7">
            <form onSubmit={handleSubmit} className="surface-card p-6 sm:p-8 space-y-5">
              <div className="absolute left-[-9999px]" aria-hidden="true">
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                />
              </div>
              {submitted && (
                <div className="rounded-xl border border-[var(--color-line-blue)] bg-[var(--color-primary-tint)] px-4 py-3 text-sm text-[var(--color-primary)] font-semibold">
                  Message received. Thank you for reaching out to CYF AVMCC.
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-bold text-[var(--color-ink)] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-[var(--color-line)] bg-white px-4 py-2.5 text-sm text-[var(--color-ink)] focus:border-[var(--color-primary)] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-bold text-[var(--color-ink)] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-xl border border-[var(--color-line)] bg-white px-4 py-2.5 text-sm text-[var(--color-ink)] focus:border-[var(--color-primary)] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="contact-subject" className="block text-xs font-bold text-[var(--color-ink)] mb-1.5">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full rounded-xl border border-[var(--color-line)] bg-white px-4 py-2.5 text-sm text-[var(--color-ink)] focus:border-[var(--color-primary)] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="contact-message" className="block text-xs font-bold text-[var(--color-ink)] mb-1.5">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full rounded-xl border border-[var(--color-line)] bg-white px-4 py-2.5 text-sm text-[var(--color-ink)] focus:border-[var(--color-primary)] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary px-7 py-3 disabled:opacity-60"
              >
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </EditorialReveal>
        </div>
      </section>
    </div>
  );
}
