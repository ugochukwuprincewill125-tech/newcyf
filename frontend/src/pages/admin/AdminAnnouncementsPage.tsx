import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { eventService } from '../../services/event.service';
import { familyService } from '../../services/family.service';
import { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { Modal } from '../../components/ui/Modal';
import { AdminField, AdminFormActions, AdminPageHeader, AdminTable, adminInputClass } from '../../components/admin/AdminUI';
import type { AnnouncementItem, Family } from '../../types';

const EMPTY_FORM = {
  title: '',
  category: 'General',
  summary: '',
  body: '',
  target_family: '',
  publish_at: '',
  is_published: true,
};

const toLocalInput = (value: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 16);
};

export function AdminAnnouncementsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [families, setFamilies] = useState<Family[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AnnouncementItem | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [image, setImage] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [list, familyList] = await Promise.all([eventService.listAnnouncements(), familyService.list()]);
      setItems(list);
      setFamilies(familyList);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load announcements.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openEditor = (item?: AnnouncementItem) => {
    if (item) {
      setEditing(item);
      setForm({
        title: item.title,
        category: item.category,
        summary: item.summary || '',
        body: item.body || '',
        target_family: item.target_family_id ? String(item.target_family_id) : '',
        publish_at: toLocalInput(item.publish_at),
        is_published: Boolean(item.is_published),
      });
    } else {
      setEditing(null);
      setForm({ ...EMPTY_FORM, publish_at: toLocalInput(new Date().toISOString()) });
    }
    setImage(null);
    setModalOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const values = {
        title: form.title,
        category: form.category,
        summary: form.summary,
        body: form.body,
        target_family: form.target_family || null,
        publish_at: form.publish_at ? new Date(form.publish_at).toISOString() : new Date().toISOString(),
        is_published: form.is_published,
      };
      let payload: Record<string, unknown> | FormData = values;
      if (image) {
        const fd = new FormData();
        Object.entries(values).forEach(([key, value]) => fd.append(key, value === null ? '' : String(value)));
        fd.append('image', image);
        payload = fd;
      }
      if (editing) {
        await eventService.updateAnnouncement(editing.id, payload);
        showToast('Announcement updated.', 'success');
      } else {
        await eventService.createAnnouncement(payload);
        showToast('Announcement created.', 'success');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to save announcement.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const togglePublish = async (item: AnnouncementItem) => {
    try {
      await eventService.updateAnnouncement(item.id, { is_published: !item.is_published });
      showToast('Announcement updated.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to update announcement.'), 'error');
    }
  };

  const remove = async (item: AnnouncementItem) => {
    if (!window.confirm(`Delete ${item.title}?`)) return;
    try {
      await eventService.deleteAnnouncement(item.id);
      showToast('Announcement deleted.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to delete announcement.'), 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Announcements"
        description="Share general updates or post to one family."
        action={
          <button type="button" onClick={() => openEditor()} className="inline-flex items-center gap-2 rounded-lg bg-[#123B78] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D2F5F]">
            <Plus className="h-4 w-4" /> New announcement
          </button>
        }
      />

      <AdminTable columns={['Announcement', 'Audience', 'Publish At', 'Published', 'Actions']} empty={items.length ? undefined : 'No announcements yet.'} minWidth="900px">
        {items.map((item) => (
          <tr key={item.id}>
            <td className="px-4 py-3">
              <p className="font-medium text-[#17243A]">{item.title}</p>
              <p className="line-clamp-1 text-xs text-[#526075]">{item.summary}</p>
            </td>
            <td className="px-4 py-3 text-[#526075]">{item.target_family_name || 'General'}</td>
            <td className="px-4 py-3 text-xs text-[#526075]">{new Date(item.publish_at).toLocaleString()}</td>
            <td className="px-4 py-3">
              <button type="button" onClick={() => void togglePublish(item)} className="rounded-md border border-[#D7E3F3] px-2 py-1 text-xs">
                {item.is_published ? 'Yes' : 'No'}
              </button>
            </td>
            <td className="px-4 py-3">
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => openEditor(item)} className="inline-flex items-center gap-1 text-xs text-[#2456A4] hover:underline">
                  <Pencil className="h-3 w-3" /> Edit
                </button>
                <button type="button" onClick={() => void remove(item)} className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline">
                  <Trash2 className="h-3 w-3" /> Delete
                </button>
              </div>
            </td>
          </tr>
        ))}
      </AdminTable>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit announcement' : 'New announcement'} maxWidth="max-w-2xl">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <AdminField label="Title"><input className={adminInputClass} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} required /></AdminField>
            <AdminField label="Category"><input className={adminInputClass} value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} required /></AdminField>
          </div>
          <AdminField label="Audience">
            <select className={adminInputClass} value={form.target_family} onChange={(e) => setForm((f) => ({ ...f, target_family: e.target.value }))}>
              <option value="">General / all families</option>
              {families.map((family) => (
                <option key={family.id} value={family.id}>{family.name}</option>
              ))}
            </select>
          </AdminField>
          <AdminField label="Summary"><input className={adminInputClass} value={form.summary} onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))} /></AdminField>
          <AdminField label="Supporting image (optional)"><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="w-full text-sm" onChange={(e) => setImage(e.target.files?.[0] || null)} /></AdminField>
          <AdminField label="Body"><textarea className={adminInputClass} rows={4} value={form.body} onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))} /></AdminField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <AdminField label="Publish at"><input type="datetime-local" className={adminInputClass} value={form.publish_at} onChange={(e) => setForm((f) => ({ ...f, publish_at: e.target.value }))} /></AdminField>
            <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={form.is_published} onChange={(e) => setForm((f) => ({ ...f, is_published: e.target.checked }))} /> Published</label>
          </div>
          <AdminFormActions onCancel={() => setModalOpen(false)} busy={busy} />
        </form>
      </Modal>
    </div>
  );
}
