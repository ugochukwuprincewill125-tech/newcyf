import React, { useEffect, useMemo, useState } from 'react';
import { Download, Eye, Search } from 'lucide-react';
import { contentService } from '../../services/content.service';
import { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { Modal } from '../../components/ui/Modal';
import { AdminField, AdminFormActions, AdminPageHeader, AdminTable, adminInputClass } from '../../components/admin/AdminUI';
import type { PrayerRequestItem } from '../../types';

const STATUS_OPTIONS: PrayerRequestItem['status'][] = ['submitted', 'praying', 'answered'];

export function AdminPrayersPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<PrayerRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [selected, setSelected] = useState<PrayerRequestItem | null>(null);
  const [form, setForm] = useState({ status: 'submitted' as PrayerRequestItem['status'], admin_followup_note: '' });
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await contentService.listPrayers());
    } catch (err) {
      setError(extractApiError(err, 'Unable to load prayer requests.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return items.filter((item) => {
      if (status !== 'all' && item.status !== status) return false;
      if (!term) return true;
      return [item.title, item.request_text, item.member_name, item.member_family_name]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [items, query, status]);

  const open = (item: PrayerRequestItem) => {
    setSelected(item);
    setForm({ status: item.status, admin_followup_note: item.admin_followup_note || '' });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setBusy(true);
    try {
      await contentService.updatePrayer(selected.id, form);
      showToast('Prayer request updated.', 'success');
      setSelected(null);
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to update prayer request.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const download = async () => {
    setBusy(true);
    try {
      const blob = await contentService.exportPrayersPdf();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'cyf-prayer-requests.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast('Prayer requests PDF downloaded.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Unable to download prayer requests.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Prayer Requests"
        description="Review requests, follow up pastorally, and export the prayer list."
        action={
          <button type="button" onClick={() => void download()} disabled={busy} className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold disabled:opacity-60">
            <Download className="h-3.5 w-3.5" /> Export PDF
          </button>
        }
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-[#E2E5F2] bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search request or member"
            className="w-full rounded-lg border border-[#CBD5E1] py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm">
          <option value="all">All statuses</option>
          {STATUS_OPTIONS.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
        <p className="text-xs tabular-nums text-[#475569]">{filtered.length} requests</p>
      </div>

      <AdminTable columns={['Request', 'Member', 'Status', 'Updated', 'Actions']} empty={filtered.length ? undefined : 'No prayer requests found.'} minWidth="900px">
        {filtered.map((item) => (
          <tr key={item.id}>
            <td className="px-4 py-3">
              <p className="font-medium text-[#0B102E]">{item.title}</p>
              <p className="line-clamp-1 text-xs text-[#475569]">{item.request_text}</p>
            </td>
            <td className="px-4 py-3">
              <p className="text-[#0B102E]">{item.member_name}</p>
              <p className="text-xs text-[#475569]">{item.member_family_name || 'No family'}</p>
            </td>
            <td className="px-4 py-3">
              <span className="rounded-full bg-[#ECEEFF] px-2 py-1 text-[11px] font-semibold capitalize text-[#0012D8]">{item.status}</span>
              {Boolean(item.has_updates) && <span className="ml-2 text-[11px] font-semibold text-[#B45309]">New edit</span>}
            </td>
            <td className="px-4 py-3 text-xs text-[#475569]">{item.edited_at ? new Date(item.edited_at).toLocaleDateString() : new Date(item.created_at).toLocaleDateString()}</td>
            <td className="px-4 py-3">
              <button type="button" onClick={() => open(item)} className="inline-flex items-center gap-1 text-xs text-[#0012D8] hover:underline">
                <Eye className="h-3 w-3" /> Review
              </button>
            </td>
          </tr>
        ))}
      </AdminTable>

      <Modal open={selected !== null} onClose={() => setSelected(null)} title="Review prayer request" maxWidth="max-w-2xl">
        {selected && (
          <form onSubmit={save} className="space-y-4">
            <div className="rounded-lg border border-[#E2E5F2] bg-[#F6F7FF] p-4">
              <p className="font-semibold text-[#0B102E]">{selected.title}</p>
              <p className="mt-2 whitespace-pre-line text-sm text-[#475569]">{selected.request_text}</p>
              <p className="mt-3 text-xs text-[#475569]">{selected.member_name} · {selected.member_family_name || 'No family'}</p>
            </div>
            <AdminField label="Status">
              <select className={adminInputClass} value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as PrayerRequestItem['status'] }))}>
                {STATUS_OPTIONS.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </AdminField>
            <AdminField label="Private follow-up note">
              <textarea className={adminInputClass} rows={4} value={form.admin_followup_note} onChange={(e) => setForm((f) => ({ ...f, admin_followup_note: e.target.value }))} />
            </AdminField>
            <AdminFormActions onCancel={() => setSelected(null)} busy={busy} label="Save review" />
          </form>
        )}
      </Modal>
    </div>
  );
}
