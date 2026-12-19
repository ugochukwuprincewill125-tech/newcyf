import React, { useEffect, useState } from 'react';
import { Mail, MapPin, Clock } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { useToast } from '../../context/ToastContext';
import { contentService } from '../../services/content.service';
import { extractApiError } from '../../services/api';
import type { SiteSettings } from '../../types';

const DEFAULTS: SiteSettings = {
  church_name: 'CYF AVMCC',
  fellowship_name: 'Christian Youth Fellowship',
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

  return (
    <PageTransition>
      <section className="pt-28 pb-12 bg-[#F5F8FC] border-b border-[#E3EAF3]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#2456A4]">Reach Out</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[#17243A] mt-2">
            Contact CYF AVMCC
          </h1>
          <p className="text-base text-[#526075] mt-3 max-w-2xl">
            Have questions about joining a family, upcoming conferences, or pastoral care? Send us a message.
          </p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-6">
            <h2 className="font-display text-2xl font-bold text-[#17243A]">Fellowship Information</h2>
            <div className="space-y-4 text-sm text-[#526075]">
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-[#123B78] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#17243A]">Sanctuary Location</p>
                  <p>{settings.address || settings.venue}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-[#123B78] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#17243A]">Service Schedule</p>
                  <p>{settings.service_times}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-[#123B78] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#17243A]">Fellowship Desk</p>
                  <p>{settings.contact_email}{settings.contact_phone ? ` · ${settings.contact_phone}` : ''}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <form onSubmit={handleSubmit} className="rounded-xl border border-[#E3EAF3] bg-[#F5F8FC] p-6 sm:p-8 space-y-5">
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
                <div className="rounded-lg border border-[#123B78]/25 bg-white px-4 py-3 text-sm text-[#123B78] font-medium">
                  Message received. Thank you for reaching out to CYF AVMCC.
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold text-[#17243A] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-lg border border-[#E3EAF3] bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold text-[#17243A] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-lg border border-[#E3EAF3] bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="contact-subject" className="block text-xs font-semibold text-[#17243A] mb-1.5">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full rounded-lg border border-[#E3EAF3] bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="contact-message" className="block text-xs font-semibold text-[#17243A] mb-1.5">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full rounded-lg border border-[#E3EAF3] bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-lg bg-[#123B78] text-white text-sm font-semibold hover:bg-[#081D3A] disabled:opacity-60 transition-colors"
              >
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
