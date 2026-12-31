import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, Eye, Search, XCircle } from 'lucide-react';
import { contentService } from '../../services/content.service';
import { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { Modal } from '../../components/ui/Modal';
import { AdminPageHeader, AdminTable } from '../../components/admin/AdminUI';
import type { DiffLine, TestimonyItem } from '../../types';

const STATUS_OPTIONS: TestimonyItem['moderation_status'][] = ['pending', 'approved', 'rejected'];

function DiffView({ lines }: { lines: DiffLine[] }) {
  if (!lines?.length) return null;
  return (
    <div className="space-y-0.5 rounded-lg border border-[#E2E5F2] bg-white p-3 text-xs">
      {lines.map((line, index) => (
        <p
          key={`${line.type}-${index}`}
          className={`whitespace-pre-wrap rounded px-1 ${
            line.type === 'added' ? 'bg-[#E8F7EC] text-[#176B33]' : line.type === 'removed' ? 'bg-[#FDECEC] text-[#A82828] line-through' : 'text-[#475569]'
          }`}
        >
          {line.text}
        </p>
      ))}
    </div>
  );
}

export function AdminTestimoniesPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<TestimonyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [selected, setSelected] = useState<TestimonyItem | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await contentService.listTestimonies());
    } catch (err) {
      setError(extractApiError(err, 'Unable to load testimonies.'));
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
      if (status !== 'all' && item.moderation_status !== status) return false;
      if (!term) return true;
      return [item.title, item.story, item.member_name, item.member_family_name]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [items, query, status]);

  const moderate = async (item: TestimonyItem, next: 'approved' | 'rejected') => {
    setBusyId(item.id);
    try {
      await contentService.moderateTestimony(item.id, next);
      showToast(`Testimony ${next}.`, 'success');
      setSelected(null);
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to update testimony.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const download = async () => {
    setBusyId(-1);
    try {
      const blob = await contentService.exportTestimoniesPdf(status === 'all' ? undefined : status as TestimonyItem['moderation_status']);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'cyf-testimonies.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast('Testimonies PDF downloaded.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Unable to download testimonies.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Testimonies"
        description="Moderate member stories before they appear publicly."
        action={
          <button type="button" onClick={() => void download()} disabled={busyId === -1} className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold disabled:opacity-60">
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
            placeholder="Search testimony or member"
            className="w-full rounded-lg border border-[#CBD5E1] py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm">
          <option value="all">All statuses</option>
          {STATUS_OPTIONS.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
        <p className="text-xs tabular-nums text-[#475569]">{filtered.length} testimonies</p>
      </div>

      <AdminTable columns={['Testimony', 'Member', 'Status', 'Submitted', 'Actions']} empty={filtered.length ? undefined : 'No testimonies found.'} minWidth="900px">
        {filtered.map((item) => (
          <tr key={item.id}>
            <td className="px-4 py-3">
              <p className="font-medium text-[#0B102E]">{item.title}</p>
              <p className="line-clamp-1 text-xs text-[#475569]">{item.story}</p>
            </td>
            <td className="px-4 py-3">
              <p className="text-[#0B102E]">{item.member_name}</p>
              <p className="text-xs text-[#475569]">{item.member_family_name || 'No family'}</p>
            </td>
            <td className="px-4 py-3">
              <span className="rounded-full bg-[#ECEEFF] px-2 py-1 text-[11px] font-semibold capitalize text-[#0012D8]">{item.moderation_status}</span>
              {Boolean(item.has_pending_edits) && <span className="ml-2 text-[11px] font-semibold text-[#B45309]">Pending edit</span>}
            </td>
            <td className="px-4 py-3 text-xs text-[#475569]">{new Date(item.created_at).toLocaleDateString()}</td>
            <td className="px-4 py-3">
              <button type="button" onClick={() => setSelected(item)} className="inline-flex items-center gap-1 text-xs text-[#0012D8] hover:underline">
                <Eye className="h-3 w-3" /> Review
              </button>
            </td>
          </tr>
        ))}
      </AdminTable>

      <Modal open={selected !== null} onClose={() => setSelected(null)} title="Review testimony" maxWidth="max-w-3xl">
        {selected && (
          <div className="space-y-4">
            <div className="rounded-lg border border-[#E2E5F2] bg-[#F6F7FF] p-4">
              <p className="font-semibold text-[#0B102E]">{selected.title}</p>
              <p className="mt-1 text-xs text-[#475569]">{selected.member_name} · {selected.member_family_name || 'No family'}</p>
              <p className="mt-3 whitespace-pre-line text-sm text-[#475569]">{selected.story}</p>
            </div>
            {selected.has_pending_edits && (
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#475569]">Proposed changes</p>
                <DiffView lines={selected.title_diff} />
                <DiffView lines={selected.story_diff} />
              </div>
            )}
            {selected.reviewed_by_name && (
              <p className="text-xs text-[#475569]">Last reviewed by {selected.reviewed_by_name}{selected.reviewed_at ? ` on ${new Date(selected.reviewed_at).toLocaleString()}` : ''}</p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setSelected(null)} className="rounded-lg border border-[#CBD5E1] px-4 py-2 text-sm font-semibold">Close</button>
              <button type="button" disabled={busyId === selected.id} onClick={() => void moderate(selected, 'rejected')} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-60">
                <XCircle className="h-4 w-4" /> Reject
              </button>
              <button type="button" disabled={busyId === selected.id} onClick={() => void moderate(selected, 'approved')} className="inline-flex items-center gap-2 rounded-lg bg-[#0012D8] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
                <CheckCircle2 className="h-4 w-4" /> Approve
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
