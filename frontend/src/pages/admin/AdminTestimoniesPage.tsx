import React, { useEffect, useMemo, useState } from 'react';
import { Check, Mail, Phone, RefreshCw, X } from 'lucide-react';
import { contentService } from '../../services/content.service';
import { extractApiError } from '../../services/api';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { useToast } from '../../context/ToastContext';
import { resolveImageUrl } from '../../utils/media';
import type { TestimonyItem } from '../../types';

const STATUS_STYLE: Record<TestimonyItem['moderation_status'], string> = {
  pending: 'bg-[#FFF4E0] text-[#8A5A00]',
  approved: 'bg-[#E7F6EC] text-[#1F6B3B]',
  rejected: 'bg-[#FCECEC] text-[#9B2C2C]',
};

type Filter = 'all' | TestimonyItem['moderation_status'];

export function AdminTestimoniesPage() {
  const { showToast } = useToast();
  const [testimonies, setTestimonies] = useState<TestimonyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [savingId, setSavingId] = useState<number | null>(null);

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      setTestimonies(await contentService.listTestimonies());
    } catch (err) {
      if (!silent) setError(extractApiError(err, 'Unable to load testimonies.'));
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // New member submissions appear automatically without a manual refresh.
    const timer = window.setInterval(() => void load(true), 15000);
    return () => window.clearInterval(timer);
  }, []);

  const counts = useMemo(
    () => ({
      pending: testimonies.filter((t) => t.moderation_status === 'pending').length,
      approved: testimonies.filter((t) => t.moderation_status === 'approved').length,
      rejected: testimonies.filter((t) => t.moderation_status === 'rejected').length,
    }),
    [testimonies],
  );

  const visible = useMemo(
    () => (filter === 'all' ? testimonies : testimonies.filter((t) => t.moderation_status === filter)),
    [testimonies, filter],
  );

  const moderate = async (testimony: TestimonyItem, status: 'approved' | 'rejected') => {
    setSavingId(testimony.id);
    try {
      const updated = await contentService.moderateTestimony(testimony.id, status);
      setTestimonies((prev) => prev.map((item) => (item.id === testimony.id ? { ...item, ...updated } : item)));
      showToast(status === 'approved' ? 'Testimony approved.' : 'Testimony rejected.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not update the testimony.'), 'error');
    } finally {
      setSavingId(null);
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const filters: Filter[] = ['all', 'pending', 'approved', 'rejected'];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#2456A4]">Admin</p>
          <h1 className="font-display text-2xl font-extrabold text-[#17243A]">Testimonies</h1>
          <p className="text-sm text-[#526075] mt-1">
            {testimonies.length} testimonies · {counts.pending} pending · {counts.approved} approved.
          </p>
        </div>
        <button
          type="button"
          onClick={() => load()}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-[#D7E3F3] bg-white px-3 py-2 text-xs font-semibold text-[#17243A] hover:bg-[#F5F8FC]"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      <div className="inline-flex flex-wrap rounded-lg bg-white border border-[#E3EAF3] p-1">
        {filters.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold capitalize ${
              filter === value ? 'bg-[#123B78] text-white' : 'text-[#526075] hover:text-[#123B78]'
            }`}
          >
            {value}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState title="No testimonies" description="Testimonies posted by members will appear here." />
      ) : (
        <div className="space-y-4">
          {visible.map((testimony) => (
            <article key={testimony.id} className="rounded-xl border border-[#E3EAF3] bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  {testimony.member_avatar_url ? (
                    <img
                      src={resolveImageUrl(testimony.member_avatar_url)}
                      alt=""
                      className="h-10 w-10 rounded-full object-cover border border-[#E3EAF3] shrink-0"
                    />
                  ) : (
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF1FB] text-sm font-bold text-[#123B78] shrink-0">
                      {(testimony.member_name || '?').slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-[#17243A] truncate">{testimony.member_name || 'Unknown member'}</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5 text-xs text-[#526075]">
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-3 w-3" /> {testimony.member_email || '-'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3" /> {testimony.member_phone || '-'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-[#526075]">
                      {testimony.member_family_name && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F8FC] border border-[#E3EAF3] px-2 py-0.5">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: testimony.member_family_color || '#123B78' }}
                            aria-hidden="true"
                          />
                          {testimony.member_family_name}
                        </span>
                      )}
                      <span className="capitalize">{testimony.member_role?.replace('_', ' ')}</span>
                      {testimony.member_department && <span>· {testimony.member_department}</span>}
                      <span className="rounded-full bg-[#F5F8FC] border border-[#E3EAF3] px-2 py-0.5">
                        {testimony.is_public_submission ? 'Allow publication' : 'No publication'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                      STATUS_STYLE[testimony.moderation_status]
                    }`}
                  >
                    {testimony.moderation_status}
                  </span>
                  <p className="text-[11px] text-[#526075] mt-1">{new Date(testimony.created_at).toLocaleString()}</p>
                </div>
              </div>

              <div>
                <h3 className="font-display text-base font-bold text-[#17243A]">{testimony.title}</h3>
                <p className="text-sm text-[#526075] mt-1 whitespace-pre-line">{testimony.story}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-[#EEF3F8] pt-3">
                <button
                  type="button"
                  disabled={savingId === testimony.id || testimony.moderation_status === 'approved'}
                  onClick={() => moderate(testimony, 'approved')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#123B78] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#081D3A] disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" /> Approve
                </button>
                <button
                  type="button"
                  disabled={savingId === testimony.id || testimony.moderation_status === 'rejected'}
                  onClick={() => moderate(testimony, 'rejected')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3EAF3] bg-white px-3 py-1.5 text-xs font-semibold text-[#9B2C2C] hover:bg-[#FCECEC] disabled:opacity-50"
                >
                  <X className="h-3.5 w-3.5" /> Reject
                </button>
                {savingId === testimony.id && <span className="text-xs text-[#526075]">Saving...</span>}
                {testimony.reviewed_by_name && testimony.reviewed_at && (
                  <span className="text-[11px] text-[#526075] ml-auto">
                    Reviewed by {testimony.reviewed_by_name} · {new Date(testimony.reviewed_at).toLocaleString()}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
