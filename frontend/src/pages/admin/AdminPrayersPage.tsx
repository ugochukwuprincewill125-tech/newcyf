import React, { useEffect, useMemo, useState } from 'react';
import { Download, Globe, Lock, Mail, Phone, RefreshCw } from 'lucide-react';
import { contentService } from '../../services/content.service';
import { extractApiError } from '../../services/api';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { useToast } from '../../context/ToastContext';
import { resolveImageUrl } from '../../utils/media';
import { saveFile } from '../../utils/download';
import type { PrayerRequestItem } from '../../types';

const STATUS_OPTIONS: Array<{ value: PrayerRequestItem['status']; label: string }> = [
  { value: 'submitted', label: 'Submitted' },
  { value: 'praying', label: 'Praying' },
  { value: 'answered', label: 'Answered' },
];

const STATUS_STYLE: Record<PrayerRequestItem['status'], string> = {
  submitted: 'bg-[#EAF1FB] text-[#123B78]',
  praying: 'bg-[#FFF4E0] text-[#8A5A00]',
  answered: 'bg-[#E7F6EC] text-[#1F6B3B]',
};

type Filter = 'all' | 'private' | 'fellowship';

export function AdminPrayersPage() {
  const { showToast } = useToast();
  const [prayers, setPrayers] = useState<PrayerRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [savingId, setSavingId] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      setPrayers(await contentService.listPrayers());
    } catch (err) {
      if (!silent) setError(extractApiError(err, 'Unable to load prayer requests.'));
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

  const visible = useMemo(() => {
    if (filter === 'private') return prayers.filter((p) => Boolean(p.is_private));
    if (filter === 'fellowship') return prayers.filter((p) => !p.is_private);
    return prayers;
  }, [prayers, filter]);

  const changeStatus = async (prayer: PrayerRequestItem, status: PrayerRequestItem['status']) => {
    setSavingId(prayer.id);
    try {
      const updated = await contentService.updatePrayer(prayer.id, { status });
      setPrayers((prev) => prev.map((item) => (item.id === prayer.id ? { ...item, ...updated } : item)));
      showToast('Prayer status updated.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not update the prayer status.'), 'error');
    } finally {
      setSavingId(null);
    }
  };

  const downloadPdf = async () => {
    setExporting(true);
    try {
      const pdf = await contentService.exportPrayersPdf();
      saveFile(pdf, `prayer-requests-${new Date().toISOString().slice(0, 10)}.pdf`);
      showToast('Prayer requests downloaded as PDF.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not download the prayer requests.'), 'error');
    } finally {
      setExporting(false);
    }
  };

  const privateCount = prayers.filter((p) => Boolean(p.is_private)).length;

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#2456A4]">Admin</p>
          <h1 className="font-display text-2xl font-extrabold text-[#17243A]">Prayers</h1>
          <p className="text-sm text-[#526075] mt-1">
            {prayers.length} prayer requests · {privateCount} private.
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

      <div className="inline-flex rounded-lg bg-white border border-[#E3EAF3] p-1">
        {(['all', 'private', 'fellowship'] as Filter[]).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold capitalize ${
              filter === value ? 'bg-[#123B78] text-white' : 'text-[#526075] hover:text-[#123B78]'
            }`}
          >
            {value === 'fellowship' ? 'Shared' : value}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="No prayer requests"
          description="Prayer requests posted by members will appear here."
        />
      ) : (
        <div className="space-y-4">
          {visible.map((prayer) => (
            <article key={prayer.id} className="rounded-xl border border-[#E3EAF3] bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  {prayer.member_avatar_url ? (
                    <img
                      src={resolveImageUrl(prayer.member_avatar_url)}
                      alt=""
                      className="h-10 w-10 rounded-full object-cover border border-[#E3EAF3] shrink-0"
                    />
                  ) : (
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF1FB] text-sm font-bold text-[#123B78] shrink-0">
                      {(prayer.member_name || '?').slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-[#17243A] truncate">{prayer.member_name || 'Unknown member'}</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5 text-xs text-[#526075]">
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-3 w-3" /> {prayer.member_email || '-'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3" /> {prayer.member_phone || '-'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-[#526075]">
                      {prayer.member_family_name && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F8FC] border border-[#E3EAF3] px-2 py-0.5">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: prayer.member_family_color || '#123B78' }}
                            aria-hidden="true"
                          />
                          {prayer.member_family_name}
                        </span>
                      )}
                      <span className="capitalize">{prayer.member_role?.replace('_', ' ')}</span>
                      {prayer.member_department && <span>· {prayer.member_department}</span>}
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F8FC] border border-[#E3EAF3] px-2 py-0.5">
                        {prayer.is_private ? <Lock className="h-3 w-3" /> : <Globe className="h-3 w-3" />}
                        {prayer.is_private ? 'Private' : 'Shared'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${STATUS_STYLE[prayer.status]}`}
                  >
                    {prayer.status}
                  </span>
                  <p className="text-[11px] text-[#526075] mt-1">{new Date(prayer.created_at).toLocaleString()}</p>
                  {prayer.edited_at && (
                    <p className="mt-1 inline-block rounded-full bg-[#FFF4E0] px-2 py-0.5 text-[10px] font-semibold text-[#8A5A00]">
                      Updated {new Date(prayer.edited_at).toLocaleString()}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2456A4]">
                  {prayer.category}
                </p>
                <h3 className="font-display text-base font-bold text-[#17243A] mt-0.5">{prayer.title}</h3>
                <p className="text-sm text-[#526075] mt-1 whitespace-pre-line">{prayer.request_text}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-[#EEF3F8] pt-3">
                <label htmlFor={`status-${prayer.id}`} className="text-xs font-semibold text-[#17243A]">
                  Status
                </label>
                <select
                  id={`status-${prayer.id}`}
                  value={prayer.status}
                  disabled={savingId === prayer.id}
                  onChange={(e) => changeStatus(prayer, e.target.value as PrayerRequestItem['status'])}
                  className="rounded-lg border border-[#E3EAF3] bg-white px-2.5 py-1.5 text-xs"
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {savingId === prayer.id && <span className="text-xs text-[#526075]">Saving...</span>}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
