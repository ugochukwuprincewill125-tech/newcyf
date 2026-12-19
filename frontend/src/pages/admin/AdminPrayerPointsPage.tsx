import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { contentService } from '../../services/content.service';
import { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { Modal } from '../../components/ui/Modal';
import { AdminField, AdminFormActions, AdminPageHeader, AdminTable, adminInputClass } from '../../components/admin/AdminUI';
import type { PrayerPointItem } from '../../types';

const today = () => new Date().toISOString().slice(0, 10);
const EMPTY_FORM = { title: '', description: '', bible_reference: '', prayer_date: today(), is_published: true };

export function AdminPrayerPointsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<PrayerPointItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await contentService.listPrayerPoints());
    } catch (err) {
      setError(extractApiError(err, 'Unable to load prayer points.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openEditor = (item?: PrayerPointItem) => {
    if (item) {
      setEditingId(item.id);
      setForm({
        title: item.title,
        description: item.description,
        bible_reference: item.bible_reference || '',
        prayer_date: item.prayer_date,
        is_published: item.is_published,
      });
    } else {
      setEditingId(null);
      setForm({ ...EMPTY_FORM, prayer_date: today() });
    }
    setModalOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await contentService.savePrayerPoint(form, editingId ?? undefined);
      showToast(editingId ? 'Prayer point updated.' : 'Prayer point created.', 'success');
      setModalOpen(false);
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to save prayer point.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const togglePublish = async (item: PrayerPointItem) => {
    try {
      await contentService.savePrayerPoint({ is_published: !item.is_published }, item.id);
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to change publish status.'), 'error');
    }
  };

  const remove = async (item: PrayerPointItem) => {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    try {
      await contentService.deletePrayerPoint(item.id);
      showToast('Prayer point deleted.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to delete prayer point.'), 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Prayer Points"
        description="Prayer topics posted for members. These are separate from members' private prayer requests."
        action={
          <button type="button" onClick={() => openEditor()} className="inline-flex items-center gap-2 rounded-lg bg-[#123B78] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D2F5F]">
            <Plus className="h-4 w-4" /> New prayer point
          </button>
        }
      />
      <AdminTable columns={['Date', 'Title', 'Bible reference', 'Published', 'Actions']} empty={items.length ? undefined : 'No prayer points yet.'} minWidth="760px">
        {items.map((item) => (
          <tr key={item.id}>
            <td className="px-4 py-3 font-mono text-xs text-[#526075]">{item.prayer_date}</td>
            <td className="px-4 py-3 font-medium text-[#17243A]">{item.title}</td>
            <td className="px-4 py-3 text-[#526075]">{item.bible_reference || '-'}</td>
            <td className="px-4 py-3">
              <button type="button" onClick={() => void togglePublish(item)} className="rounded-md border border-[#D7E3F3] px-2 py-1 text-xs">
                {item.is_published ? 'Published' : 'Draft'}
              </button>
            </td>
            <td className="px-4 py-3">
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => openEditor(item)} className="inline-flex items-center gap-1 text-xs text-[#2456A4] hover:underline"><Pencil className="h-3 w-3" /> Edit</button>
                <button type="button" onClick={() => void remove(item)} className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"><Trash2 className="h-3 w-3" /> Delete</button>
              </div>
            </td>
          </tr>
        ))}
      </AdminTable>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit prayer point' : 'New prayer point'}>
        <form onSubmit={submit} className="space-y-4">
          <AdminField label="Title"><input className={adminInputClass} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} required maxLength={200} /></AdminField>
          <AdminField label="Prayer date (members see it from this day)"><input type="date" className={adminInputClass} value={form.prayer_date} onChange={(e) => setForm((f) => ({ ...f, prayer_date: e.target.value }))} required /></AdminField>
          <AdminField label="Bible reference"><input className={adminInputClass} value={form.bible_reference} onChange={(e) => setForm((f) => ({ ...f, bible_reference: e.target.value }))} placeholder="e.g. Philippians 4:6-7" /></AdminField>
          <AdminField label="Prayer description"><textarea className={adminInputClass} rows={5} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} required /></AdminField>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_published} onChange={(e) => setForm((f) => ({ ...f, is_published: e.target.checked }))} /> Published</label>
          <AdminFormActions onCancel={() => setModalOpen(false)} busy={busy} />
        </form>
      </Modal>
    </div>
  );
}
