import React, { useEffect, useState } from 'react';
import { Lock, Globe } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { useToast } from '../../context/ToastContext';
import { contentService } from '../../services/content.service';
import { extractApiError } from '../../services/api';
import type { PrayerRequestItem, TestimonyItem } from '../../types';

export function PrayersTestimoniesPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<'prayers' | 'testimonies'>('prayers');
  const [prayers, setPrayers] = useState<PrayerRequestItem[]>([]);
  const [testimonies, setTestimonies] = useState<TestimonyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [prayerForm, setPrayerForm] = useState({ category: 'Personal', title: '', request_text: '', is_private: true });
  const [testimonyForm, setTestimonyForm] = useState({ title: '', story: '', is_public_submission: true });
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, t] = await Promise.all([contentService.listPrayers(), contentService.listTestimonies()]);
      setPrayers(p);
      setTestimonies(t);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load prayer requests and testimonies.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handlePrayerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await contentService.submitPrayer(prayerForm);
      showToast('Prayer request submitted to the fellowship prayer desk.', 'success');
      setPrayerForm({ category: 'Personal', title: '', request_text: '', is_private: true });
      await load();
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTestimonySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await contentService.submitTestimony(testimonyForm);
      showToast('Testimony submitted for administrator review before publication.', 'success');
      setTestimonyForm({ title: '', story: '', is_public_submission: true });
      await load();
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#17243A]">Prayer Requests & Testimonies</h1>
            <p className="text-sm text-[#526075] mt-1">
              Share confidential prayer requests with leadership or submit praise reports for review.
            </p>
          </div>
          <div className="inline-flex rounded-lg bg-white border border-[#E3EAF3] p-1 self-start">
            <button
              type="button"
              onClick={() => setTab('prayers')}
              className={`px-4 py-2 rounded-md text-xs font-semibold ${tab === 'prayers' ? 'text-[var(--family-contrast,#FFFFFF)] bg-[var(--family-color,#123B78)]' : 'text-[#526075]'}`}
            >
              Prayer Requests
            </button>
            <button
              type="button"
              onClick={() => setTab('testimonies')}
              className={`px-4 py-2 rounded-md text-xs font-semibold ${tab === 'testimonies' ? 'text-[var(--family-contrast,#FFFFFF)] bg-[var(--family-color,#123B78)]' : 'text-[#526075]'}`}
            >
              Testimonies
            </button>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : tab === 'prayers' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handlePrayerSubmit} className="lg:col-span-5 rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4 self-start">
              <h2 className="font-display text-lg font-bold text-[#17243A]">Submit a Prayer Request</h2>
              <div>
                <label className="block text-xs font-semibold text-[#17243A] mb-1">Category</label>
                <select
                  value={prayerForm.category}
                  onChange={(e) => setPrayerForm({ ...prayerForm, category: e.target.value })}
                  className="w-full rounded-lg border border-[#E3EAF3] bg-white px-3 py-2 text-sm"
                >
                  <option value="Personal">Personal</option>
                  <option value="Family">Family</option>
                  <option value="Academics & Career">Academics & Career</option>
                  <option value="Health & Healing">Health & Healing</option>
                  <option value="Guidance">Guidance</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17243A] mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={prayerForm.title}
                  onChange={(e) => setPrayerForm({ ...prayerForm, title: e.target.value })}
                  className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17243A] mb-1">Prayer Details</label>
                <textarea
                  rows={4}
                  required
                  value={prayerForm.request_text}
                  onChange={(e) => setPrayerForm({ ...prayerForm, request_text: e.target.value })}
                  className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#526075]">
                <input
                  type="checkbox"
                  checked={prayerForm.is_private}
                  onChange={(e) => setPrayerForm({ ...prayerForm, is_private: e.target.checked })}
                />
                Keep private (visible only to you and authorized pastoral leaders)
              </label>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg text-[var(--family-contrast,#FFFFFF)] bg-[var(--family-color,#123B78)] text-sm font-semibold hover:brightness-95"
              >
                {submitting ? 'Submitting...' : 'Submit Prayer Request'}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-4">
              {prayers.length === 0 ? (
                <EmptyState title="No Prayer Requests" description="Submit a prayer request on the left and our pastoral team will intercede." />
              ) : (
                prayers.map((p) => (
                  <div key={p.id} className="rounded-xl border border-[#E3EAF3] bg-white p-5 space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#526075]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#2456A4]">
                        {p.is_private ? <Lock className="h-3.5 w-3.5" /> : <Globe className="h-3.5 w-3.5" />}
                        {p.category} · {p.is_private ? 'Private' : 'Fellowship'}
                      </span>
                      <span className="capitalize font-semibold text-[var(--family-muted,#123B78)]">{p.status}</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#17243A]">{p.title}</h3>
                    <p className="text-sm text-[#526075]">{p.request_text}</p>
                    {p.admin_followup_note && (
                      <p className="text-xs text-[var(--family-muted,#123B78)] bg-[var(--family-soft,#F5F8FC)] rounded-lg p-3 border border-[#E3EAF3]">
                        Pastoral Note: {p.admin_followup_note}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleTestimonySubmit} className="lg:col-span-5 rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4 self-start">
              <h2 className="font-display text-lg font-bold text-[#17243A]">Share a Testimony</h2>
              <p className="text-xs text-[#526075]">
                All testimonies undergo administrator review before appearing publicly.
              </p>
              <div>
                <label className="block text-xs font-semibold text-[#17243A] mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={testimonyForm.title}
                  onChange={(e) => setTestimonyForm({ ...testimonyForm, title: e.target.value })}
                  className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17243A] mb-1">Your Testimony</label>
                <textarea
                  rows={4}
                  required
                  value={testimonyForm.story}
                  onChange={(e) => setTestimonyForm({ ...testimonyForm, story: e.target.value })}
                  className="w-full rounded-lg border border-[#E3EAF3] px-3 py-2 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#526075]">
                <input
                  type="checkbox"
                  checked={testimonyForm.is_public_submission}
                  onChange={(e) => setTestimonyForm({ ...testimonyForm, is_public_submission: e.target.checked })}
                />
                Allow publication once approved by an administrator
              </label>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg text-[var(--family-contrast,#FFFFFF)] bg-[var(--family-color,#123B78)] text-sm font-semibold hover:brightness-95"
              >
                {submitting ? 'Submitting...' : 'Submit Testimony'}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-4">
              {testimonies.length === 0 ? (
                <EmptyState title="No Testimonies Yet" description="Share what God has done in your life using the form." />
              ) : (
                testimonies.map((t) => (
                  <div key={t.id} className="rounded-xl border border-[#E3EAF3] bg-white p-5 space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#526075]">
                      <span>{t.member_name}</span>
                      <span className="capitalize font-semibold text-[var(--family-muted,#123B78)]">{t.moderation_status}</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#17243A]">{t.title}</h3>
                    <p className="text-sm text-[#526075]">{t.story}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
}


