import React, { useEffect, useMemo, useState } from 'react';
import { Check, Download, Mail, Pencil, Phone, RefreshCw, X } from 'lucide-react';
import { contentService } from '../../services/content.service';
import { extractApiError } from '../../services/api';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { useToast } from '../../context/ToastContext';
import { resolveImageUrl } from '../../utils/media';
import { saveFile } from '../../utils/download';
import type { DiffLine, TestimonyItem } from '../../types';

function hasChanges(lines: DiffLine[]) {
  return lines.some((line) => line.type !== 'same');
}

const DIFF_SIGN: Record<DiffLine['type'], string> = { same: ' ', added: '+', removed: '-' };

const DIFF_ROW: Record<DiffLine['type'], string> = {
  same: '',
  added: 'bg-[#E7F6EC]',
  removed: 'bg-[#FCECEC]',
};

const DIFF_SIGN_STYLE: Record<DiffLine['type'], string> = {
  same: 'text-[#8A95A5]',
  added: 'text-[#1F6B3B]',
  removed: 'text-[#9B2C2C]',
};

/** Line by line patch of one edited field, in the same layout as a GitHub diff. */
function DiffBlock({ label, lines }: { label: string; lines: DiffLine[] }) {
  const added = lines.filter((line) => line.type === 'added').length;
  const removed = lines.filter((line) => line.type === 'removed').length;

  return (
    <div className="overflow-hidden rounded-lg border border-[#D7E3F3] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D7E3F3] bg-[#F5F8FC] px-3 py-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2456A4]">{label}</span>
        <span className="text-[11px] font-semibold">
          <span className="text-[#1F6B3B]">+{added}</span>{' '}
          <span className="text-[#9B2C2C]">-{removed}</span>
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse font-mono text-xs leading-5">
          <tbody>
            {lines.map((line, index) => (
              <tr key={index} className={DIFF_ROW[line.type]}>
                <td className="w-10 select-none border-r border-[#E3EAF3] px-2 text-right align-top text-[#8A95A5]">
                  {line.old_line ?? ''}
                </td>
                <td className="w-10 select-none border-r border-[#E3EAF3] px-2 text-right align-top text-[#8A95A5]">
                  {line.new_line ?? ''}
                </td>
                <td className={`w-5 select-none px-1 text-center align-top font-bold ${DIFF_SIGN_STYLE[line.type]}`}>
                  {DIFF_SIGN[line.type]}
                </td>
                <td className="whitespace-pre-wrap break-words py-0 pr-3 align-top text-[#17243A]">
                  {line.text || ' '}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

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
  const [exporting, setExporting] = useState(false);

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

  // Download the current tab (all, pending, approved or rejected) as a PDF.
  const downloadPdf = async () => {
    setExporting(true);
    try {
      const pdf = await contentService.exportTestimoniesPdf(filter === 'all' ? undefined : filter);
      const suffix = filter === 'all' ? '' : `-${filter}`;
      saveFile(pdf, `testimonies${suffix}-${new Date().toISOString().slice(0, 10)}.pdf`);
      showToast('Testimonies downloaded as PDF.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not download the testimonies.'), 'error');
    } finally {
      setExporting(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const filters: Filter[] = ['all', 'pending', 'approved', 'rejected'];
  const filterCount = (value: Filter) => (value === 'all' ? testimonies.length : counts[value]);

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
        <div className="flex items-center gap-2 self-start">
          <button
            type="button"
            onClick={downloadPdf}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#123B78] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0E2E5E] disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" /> {exporting ? 'Preparing...' : 'Download PDF'}
          </button>
          <button
            type="button"
            onClick={() => load()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#D7E3F3] bg-white px-3 py-2 text-xs font-semibold text-[#17243A] hover:bg-[#F5F8FC]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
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
            {filterCount(value) > 0 && (
              <span
                className={`ml-1.5 inline-flex min-w-4 items-center justify-center rounded-full px-1 py-0.5 text-[10px] font-bold leading-none ${
                  value === 'pending' && counts.pending > 0
                    ? 'bg-[#E4572E] text-white'
                    : filter === value
                      ? 'bg-white/20 text-white'
                      : 'bg-[#EEF3F8] text-[#526075]'
                }`}
              >
                {filterCount(value)}
              </span>
            )}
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

              {testimony.has_pending_edits &&
                (hasChanges(testimony.title_diff) || hasChanges(testimony.story_diff)) && (
                  <div className="space-y-2 rounded-lg border border-[#E3EAF3] bg-[#F9FBFE] p-3">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2456A4]">
                      <Pencil className="h-3 w-3" /> Member edit
                      {testimony.edited_at && (
                        <span className="font-normal normal-case tracking-normal text-[#526075]">
                          · {new Date(testimony.edited_at).toLocaleString()}
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-[#526075]">
                      Compare the old version with the new one. A green line is added. A red line is removed.
                    </p>
                    {hasChanges(testimony.title_diff) && (
                      <DiffBlock label="Title" lines={testimony.title_diff} />
                    )}
                    {hasChanges(testimony.story_diff) && (
                      <DiffBlock label="Story" lines={testimony.story_diff} />
                    )}
                  </div>
                )}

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
