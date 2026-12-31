import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { contentService } from '../../services/content.service';
import { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { Modal } from '../../components/ui/Modal';
import type { DailyMannaItem } from '../../types';

const EMPTY_FORM = {
  devotional_date: '',
  title: '',
  scripture_reference: '',
  scripture_text: '',
  reflection: '',
  prayer_points: '',
  author: '',
  is_published: true,
};

export function AdminDailyMannaPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<DailyMannaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [image, setImage] = useState<File | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await contentService.listDailyManna());
    } catch (e) {
      setError(extractApiError(e, 'Unable to load daily manna.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openEditor = (item?: DailyMannaItem) => {
    if (item) {
      setEditingId(item.id);
      setForm({
        devotional_date: item.devotional_date,
        title: item.title,
        scripture_reference: item.scripture_reference,
        scripture_text: item.scripture_text,
        reflection: item.reflection,
        prayer_points: item.prayer_points,
        author: item.author,
        is_published: !!item.is_published,
      });
    } else {
      setEditingId(null);
      setForm(EMPTY_FORM);
    }
    setImage(null);
    setModalOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      let payload: Record<string, unknown> | FormData = form as unknown as Record<string, unknown>;
      if (image) {
        const fd = new FormData();
        Object.entries(form).forEach(([key, value]) => fd.append(key, String(value)));
        fd.append('image', image);
        payload = fd;
      }
      if (editingId !== null) {
        await contentService.updateDailyManna(editingId, payload);
        showToast('Daily manna updated.', 'success');
      } else {
        await contentService.createDailyManna(payload);
        showToast('Daily manna created.', 'success');
      }
      setModalOpen(false);
      setEditingId(null);
      setImage(null);
      setForm(EMPTY_FORM);
      await load();
    } catch (e) {
      showToast(extractApiError(e, editingId !== null ? 'Unable to update daily manna.' : 'Unable to create daily manna.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const togglePublish = async (d: DailyMannaItem) => {
    try {
      await contentService.updateDailyManna(d.id, { is_published: !d.is_published });
      showToast('Updated.', 'success');
      await load();
    } catch (e) {
      showToast(extractApiError(e, 'Unable to update.'), 'error');
    }
  };

  const remove = async (id: number) => {
    if (!window.confirm('Delete this entry?')) return;
    try {
      await contentService.deleteDailyManna(id);
      showToast('Deleted.', 'success');
      await load();
    } catch (e) {
      showToast(extractApiError(e, 'Unable to delete.'), 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#0012D8]">Admin</p>
          <h1 className="font-display text-2xl font-extrabold text-[#0B102E]">Daily Manna</h1>
        </div>
        <button type="button" onClick={() => openEditor()} className="inline-flex items-center gap-2 rounded-lg bg-[#0012D8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0106B7]">
          <Plus className="h-4 w-4" /> New entry
        </button>
      </div>
      <div className="rounded-2xl border border-[#E2E5F2] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[900px]">
            <thead className="bg-[#F6F7FF] text-[11px] uppercase text-[#475569] border-b border-[#E2E5F2]">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Published</th>
                <th className="py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEEF8]">
              {items.map((d) => (
                <tr key={d.id}>
                  <td className="py-3 px-4 text-[#475569]">{d.devotional_date}</td>
                  <td className="py-3 px-4 font-medium text-[#0B102E]">{d.title}</td>
                  <td className="py-3 px-4">
                    <button type="button" onClick={() => togglePublish(d)} className="rounded-md border border-[#CBD5E1] px-2 py-1 text-xs">
                      {d.is_published ? 'Yes' : 'No'}
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <button type="button" onClick={() => openEditor(d)} className="text-[#0012D8] hover:underline text-xs inline-flex items-center gap-1"><Pencil className="h-3 w-3" /> Edit</button>
                      <button type="button" onClick={() => remove(d.id)} className="text-red-600 hover:underline text-xs inline-flex items-center gap-1"><Trash2 className="h-3 w-3" /> Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr><td colSpan={4} className="py-8 px-4 text-center text-sm text-[#475569]">No entries yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId !== null ? 'Edit daily manna' : 'New daily manna'}>
        <form onSubmit={submit} className="space-y-3">
          <label className="block text-xs text-[#475569]">Date</label>
          <input className="w-full rounded border px-3 py-2 text-sm" type="date" value={form.devotional_date} onChange={(e) => setForm((f) => ({ ...f, devotional_date: e.target.value }))} required />
          <input className="w-full rounded border px-3 py-2 text-sm" placeholder="Title" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} required />
          <input className="w-full rounded border px-3 py-2 text-sm" placeholder="Scripture reference" value={form.scripture_reference} onChange={(e) => setForm((f) => ({ ...f, scripture_reference: e.target.value }))} required />
          <textarea className="w-full rounded border px-3 py-2 text-sm" placeholder="Scripture text" value={form.scripture_text} onChange={(e) => setForm((f) => ({ ...f, scripture_text: e.target.value }))} required rows={2} />
          <textarea className="w-full rounded border px-3 py-2 text-sm" placeholder="Reflection" value={form.reflection} onChange={(e) => setForm((f) => ({ ...f, reflection: e.target.value }))} required rows={2} />
          <textarea className="w-full rounded border px-3 py-2 text-sm" placeholder="Prayer points" value={form.prayer_points} onChange={(e) => setForm((f) => ({ ...f, prayer_points: e.target.value }))} required rows={2} />
          <input className="w-full rounded border px-3 py-2 text-sm" placeholder="Author (optional)" value={form.author} onChange={(e) => setForm((f) => ({ ...f, author: e.target.value }))} />
          <label className="block text-xs text-[#475569]">Supporting image (optional)</label>
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="w-full text-sm" onChange={(e) => setImage(e.target.files?.[0] || null)} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_published} onChange={(e) => setForm((f) => ({ ...f, is_published: e.target.checked }))} /> Published</label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded border px-4 py-2 text-sm">Cancel</button>
            <button type="submit" disabled={busy} className="rounded bg-[#0012D8] px-4 py-2 text-sm text-white disabled:opacity-50">{busy ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
