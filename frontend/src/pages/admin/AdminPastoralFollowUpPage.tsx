import React, { useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { useToast } from '../../context/ToastContext';
import { contentService } from '../../services/content.service';
import { memberService } from '../../services/member.service';
import { extractApiError } from '../../services/api';
import type { MemberDirectoryEntry, PastoralRecord } from '../../types';

export function AdminPastoralFollowUpPage() {
  const { showToast } = useToast();
  const [records, setRecords] = useState<PastoralRecord[]>([]);
  const [members, setMembers] = useState<MemberDirectoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ member_id: '', reason: '', private_notes: '', follow_up_date: '' });
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [recs, dir] = await Promise.all([
        contentService.listPastoralRecords(),
        memberService.listDirectory({ page: 1 }),
      ]);
      setRecords(recs);
      setMembers(dir.results);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load pastoral follow-up records.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await contentService.createPastoralRecord({
        member_id: Number(form.member_id),
        reason: form.reason,
        private_notes: form.private_notes,
        follow_up_date: form.follow_up_date || null,
      });
      showToast('Pastoral follow-up record created.', 'success');
      setForm({ member_id: '', reason: '', private_notes: '', follow_up_date: '' });
      await load();
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const updateStatus = async (id: number, status: 'open' | 'in_progress' | 'resolved') => {
    try {
      await contentService.updatePastoralRecord(id, { status, activity_note: `Status updated to ${status.replace('_', ' ')}` });
      showToast('Follow-up status updated.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err), 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#0B102E]">Pastoral Follow-Up</h1>
            <p className="text-sm text-[#475569] mt-1">
              Confidential member care notes and follow-up schedules. Strictly restricted to pastoral leaders and admins.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0012D8]">
            <ShieldAlert className="h-4 w-4" />
            <span>Confidential Care Module</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleCreate} className="lg:col-span-5 rounded-2xl border border-[#E2E5F2] bg-white p-6 space-y-4 self-start">
            <h2 className="font-display text-lg font-bold text-[#0B102E]">New Follow-Up Record</h2>
            <div>
              <label className="block text-xs font-semibold text-[#0B102E] mb-1">Member</label>
              <select
                required
                value={form.member_id}
                onChange={(e) => setForm({ ...form, member_id: e.target.value })}
                className="w-full rounded-lg border border-[#E2E5F2] bg-white px-3 py-2 text-sm"
              >
                <option value="">Select member...</option>
                {members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.full_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0B102E] mb-1">Follow-Up Reason</label>
              <input
                type="text"
                required
                placeholder="e.g., First-timer welcome, Absence check-in"
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                className="w-full rounded-lg border border-[#E2E5F2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0B102E] mb-1">Follow-Up Date</label>
              <input
                type="date"
                value={form.follow_up_date}
                onChange={(e) => setForm({ ...form, follow_up_date: e.target.value })}
                className="w-full rounded-lg border border-[#E2E5F2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0B102E] mb-1">Private Pastoral Notes</label>
              <textarea
                rows={4}
                required
                value={form.private_notes}
                onChange={(e) => setForm({ ...form, private_notes: e.target.value })}
                className="w-full rounded-lg border border-[#E2E5F2] px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-lg text-[var(--family-contrast,#FFFFFF)] bg-[var(--family-color,#0012D8)] text-sm font-semibold hover:brightness-95"
            >
              {submitting ? 'Saving...' : 'Create Follow-Up'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {records.length === 0 ? (
              <EmptyState title="No Follow-Up Records" description="Create a pastoral follow-up record when needed." />
            ) : (
              records.map((rec) => (
                <div key={rec.id} className="rounded-2xl border border-[#E2E5F2] bg-white p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#0B102E]">{rec.member_name}</h3>
                      <p className="text-xs text-[#0012D8] font-semibold">{rec.reason}</p>
                    </div>
                    <select
                      value={rec.status}
                      onChange={(e) => updateStatus(rec.id, e.target.value as 'open' | 'in_progress' | 'resolved')}
                      aria-label={`Status for ${rec.member_name}`}
                      className="rounded-lg border border-[#E2E5F2] bg-[var(--family-soft,#F6F7FF)] px-3 py-1.5 text-xs font-semibold"
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </div>
                  <p className="text-sm text-[#0B102E] bg-[var(--family-soft,#F6F7FF)] rounded-lg p-3.5 border border-[#E2E5F2]">
                    {rec.private_notes}
                  </p>
                  {rec.follow_up_date && (
                    <p className="text-xs text-[#475569]">Target date: {rec.follow_up_date}</p>
                  )}
                  {rec.activities?.length > 0 && (
                    <div className="pt-2 border-t border-[#E2E5F2] space-y-1">
                      {rec.activities.slice(0, 3).map((act) => (
                        <p key={act.id} className="text-xs text-[#475569]">
                          {act.actor_name}: {act.note}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}


