import React, { useEffect, useState } from 'react';
import { Lock, Globe, Pencil, X } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { contentService } from '../../services/content.service';
import { extractApiError } from '../../services/api';
import type { PrayerRequestItem, TestimonyItem } from '../../types';

const EMPTY_PRAYER_FORM = { category: 'Personal', title: '', request_text: '', is_private: true };
const EMPTY_TESTIMONY_FORM = { title: '', story: '', is_public_submission: true };

export function PrayersTestimoniesPage() {
  const { showToast } = useToast();
  const { user } = useAuth();
  const [tab, setTab] = useState<'prayers' | 'testimonies'>('prayers');
  const [prayers, setPrayers] = useState<PrayerRequestItem[]>([]);
  const [testimonies, setTestimonies] = useState<TestimonyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [prayerForm, setPrayerForm] = useState(EMPTY_PRAYER_FORM);
  const [testimonyForm, setTestimonyForm] = useState(EMPTY_TESTIMONY_FORM);
  const [editingPrayerId, setEditingPrayerId] = useState<number | null>(null);
  const [editingTestimonyId, setEditingTestimonyId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isMine = (memberId: number) => Boolean(user?.id) && memberId === user?.id;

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

  const startPrayerEdit = (prayer: PrayerRequestItem) => {
    setEditingPrayerId(prayer.id);
    setPrayerForm({
      category: prayer.category,
      title: prayer.title,
      request_text: prayer.request_text,
      is_private: Boolean(prayer.is_private),
    });
  };

  const cancelPrayerEdit = () => {
    setEditingPrayerId(null);
    setPrayerForm(EMPTY_PRAYER_FORM);
  };

  const startTestimonyEdit = (testimony: TestimonyItem) => {
    setEditingTestimonyId(testimony.id);
    setTestimonyForm({
      title: testimony.title,
      story: testimony.story,
      is_public_submission: Boolean(testimony.is_public_submission),
    });
  };

  const cancelTestimonyEdit = () => {
    setEditingTestimonyId(null);
    setTestimonyForm(EMPTY_TESTIMONY_FORM);
  };

  const handlePrayerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingPrayerId) {
        await contentService.updatePrayer(editingPrayerId, prayerForm);
        showToast('Prayer request updated.', 'success');
      } else {
        await contentService.submitPrayer(prayerForm);
        showToast('Prayer request submitted to the fellowship prayer desk.', 'success');
      }
      cancelPrayerEdit();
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
      if (editingTestimonyId) {
        await contentService.updateTestimony(editingTestimonyId, testimonyForm);
        showToast('Testimony updated. An administrator will review the change again.', 'success');
      } else {
        await contentService.submitTestimony(testimonyForm);
        showToast('Testimony submitted for administrator review before publication.', 'success');
      }
      cancelTestimonyEdit();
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
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B102E] tracking-tight">Prayer Requests & Testimonies</h1>
            <p className="text-sm text-slate-600 mt-1">
              Share confidential prayer requests with leadership or submit praise reports for review.
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-white border border-[#E2E5F2] p-1 self-start shadow-sm">
            <button
              type="button"
              onClick={() => setTab('prayers')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${tab === 'prayers' ? 'text-[var(--family-contrast,#FFFFFF)] bg-[var(--family-color,#0012D8)]' : 'text-slate-600 hover:text-[#0B102E]'}`}
            >
              Prayer Requests
            </button>
            <button
              type="button"
              onClick={() => setTab('testimonies')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${tab === 'testimonies' ? 'text-[var(--family-contrast,#FFFFFF)] bg-[var(--family-color,#0012D8)]' : 'text-slate-600 hover:text-[#0B102E]'}`}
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
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#17243A]">
                  {editingPrayerId ? 'Edit Prayer Request' : 'Submit a Prayer Request'}
                </h2>
                {editingPrayerId && (
                  <button
                    type="button"
                    onClick={cancelPrayerEdit}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#526075] hover:text-[#17243A]"
                  >
                    <X className="h-3.5 w-3.5" /> Cancel
                  </button>
                )}
              </div>
              {editingPrayerId && (
                <p className="text-xs text-[#526075]">Your change shows at once. No new review is needed.</p>
              )}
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
                className="w-full py-2.5 rounded-lg text-[var(--family-contrast,#FFFFFF)] bg-[var(--family-color,#0012D8)] text-sm font-semibold hover:brightness-95"
              >
                {submitting ? 'Saving...' : editingPrayerId ? 'Update Prayer Request' : 'Submit Prayer Request'}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-4">
              {prayers.length === 0 ? (
                <EmptyState title="No Prayer Requests" description="Submit a prayer request on the left and our pastoral team will intercede." />
              ) : (
                prayers.map((p) => (
                  <div key={p.id} className="rounded-xl border border-[#E3EAF3] bg-white p-5 space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#526075]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#0012D8]">
                        {p.is_private ? <Lock className="h-3.5 w-3.5" /> : <Globe className="h-3.5 w-3.5" />}
                        {p.category} · {p.is_private ? 'Private' : 'Fellowship'}
                      </span>
                      <span className="capitalize font-semibold text-[var(--family-muted,#0012D8)]">{p.status}</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#17243A]">{p.title}</h3>
                    <p className="text-sm text-[#526075]">{p.request_text}</p>
                    {p.admin_followup_note && (
                      <p className="text-xs text-[var(--family-muted,#0012D8)] bg-[var(--family-soft,#F5F8FC)] rounded-lg p-3 border border-[#E3EAF3]">
                        Pastoral Note: {p.admin_followup_note}
                      </p>
                    )}
                    {isMine(p.member_id) && (
                      <button
                        type="button"
                        onClick={() => startPrayerEdit(p)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3EAF3] px-2.5 py-1.5 text-xs font-semibold text-[#0012D8] hover:bg-[#ECEEFF]"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleTestimonySubmit} className="lg:col-span-5 rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4 self-start">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#17243A]">
                  {editingTestimonyId ? 'Edit Testimony' : 'Share a Testimony'}
                </h2>
                {editingTestimonyId && (
                  <button
                    type="button"
                    onClick={cancelTestimonyEdit}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#526075] hover:text-[#17243A]"
                  >
                    <X className="h-3.5 w-3.5" /> Cancel
                  </button>
                )}
              </div>
              <p className="text-xs text-[#526075]">
                All testimonies undergo administrator review before appearing publicly.
                {editingTestimonyId && ' Your edited version goes back for review.'}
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
                className="w-full py-2.5 rounded-lg text-[var(--family-contrast,#FFFFFF)] bg-[var(--family-color,#0012D8)] text-sm font-semibold hover:brightness-95"
              >
                {submitting ? 'Saving...' : editingTestimonyId ? 'Update Testimony' : 'Submit Testimony'}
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
                      <span className="capitalize font-semibold text-[var(--family-muted,#0012D8)]">{t.moderation_status}</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#17243A]">{t.title}</h3>
                    <p className="text-sm text-[#526075]">{t.story}</p>
                    {t.has_pending_edits && (
                      <p className="text-xs text-[#8A5A00] bg-[#FFF4E0] rounded-lg px-3 py-2">
                        Your edit waits for administrator review before it is published again.
                      </p>
                    )}
                    {isMine(t.member_id) && (
                      <button
                        type="button"
                        onClick={() => startTestimonyEdit(t)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3EAF3] px-2.5 py-1.5 text-xs font-semibold text-[#0012D8] hover:bg-[#ECEEFF]"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                    )}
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


