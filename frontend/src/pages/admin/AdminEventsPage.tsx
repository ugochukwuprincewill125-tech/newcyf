import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { eventService } from '../../services/event.service';
import { familyService } from '../../services/family.service';
import { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { Modal } from '../../components/ui/Modal';
import { AdminField, AdminFormActions, AdminPageHeader, AdminTable, adminInputClass } from '../../components/admin/AdminUI';
import type { EventItem, Family } from '../../types';

const EMPTY_FORM = {
  title: '',
  category: 'Fellowship',
  description: '',
  venue: '',
  start_at: '',
  end_at: '',
  family: '',
  is_featured: false,
  registration_required: false,
  is_published: true,
};

const toLocalInput = (value: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 16);
};

export function AdminEventsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<EventItem[]>([]);
  const [families, setFamilies] = useState<Family[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [banner, setBanner] = useState<File | null>(null);
  const [flyer, setFlyer] = useState<File | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [eventList, familyList] = await Promise.all([eventService.list(), familyService.list()]);
      setItems(eventList);
      setFamilies(familyList);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load events.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openEditor = (item?: EventItem) => {
    if (item) {
      setEditing(item);
      setForm({
        title: item.title,
        category: item.category,
        description: item.description || '',
        venue: item.venue || '',
        start_at: toLocalInput(item.start_at),
        end_at: toLocalInput(item.end_at),
        family: item.family_id ? String(item.family_id) : '',
        is_featured: Boolean(item.is_featured),
        registration_required: Boolean(item.registration_required),
        is_published: item.is_published === undefined ? true : Boolean(item.is_published),
      });
    } else {
      setEditing(null);
      setForm(EMPTY_FORM);
    }
    setBanner(null);
    setFlyer(null);
    setModalOpen(true);
  };

  const buildPayload = () => {
    const values: Record<string, unknown> = {
      title: form.title,
      category: form.category,
      description: form.description,
      venue: form.venue,
      start_at: new Date(form.start_at).toISOString(),
      end_at: new Date(form.end_at).toISOString(),
      is_featured: form.is_featured,
      registration_required: form.registration_required,
      is_published: form.is_published,
      family: form.family || null,
    };
    if (banner || flyer) {
      const fd = new FormData();
      Object.entries(values).forEach(([key, value]) => fd.append(key, value === null ? '' : String(value)));
      if (banner) fd.append('banner', banner);
      if (flyer) fd.append('flyer', flyer);
      return fd;
    }
    return values;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = buildPayload();
      if (editing) {
        await eventService.update(editing.slug, payload);
        showToast('Event updated.', 'success');
      } else {
        await eventService.create(payload);
        showToast('Event created.', 'success');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to save event.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const togglePublish = async (item: EventItem) => {
    try {
      await eventService.update(item.slug, { is_published: !item.is_published });
      showToast('Event updated.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to update event.'), 'error');
    }
  };

  const remove = async (item: EventItem) => {
    if (!window.confirm(`Delete ${item.title}?`)) return;
    try {
      await eventService.remove(item.slug);
      showToast('Event deleted.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to delete event.'), 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Events"
        description="Create church events and control which ones are visible publicly."
        action={
          <button type="button" onClick={() => openEditor()} className="inline-flex items-center gap-2 rounded-lg bg-[#123B78] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D2F5F]">
            <Plus className="h-4 w-4" /> New event
          </button>
        }
      />

      <AdminTable columns={['Event', 'When', 'Family', 'Published', 'Actions']} empty={items.length ? undefined : 'No events yet.'} minWidth="900px">
        {items.map((item) => (
          <tr key={item.id}>
            <td className="px-4 py-3">
              <p className="font-medium text-[#17243A]">{item.title}</p>
              <p className="text-xs text-[#526075]">{item.category} · {item.venue}</p>
            </td>
            <td className="px-4 py-3 text-xs text-[#526075]">{new Date(item.start_at).toLocaleString()}</td>
            <td className="px-4 py-3 text-[#526075]">{item.family_name || 'General'}</td>
            <td className="px-4 py-3">
              <button type="button" onClick={() => void togglePublish(item)} className="rounded-md border border-[#D7E3F3] px-2 py-1 text-xs">
                {item.is_published === undefined ? 'Yes' : item.is_published ? 'Yes' : 'No'}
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit event' : 'New event'} maxWidth="max-w-2xl">
        <form onSubmit={submit} className="space-y-4">
          <AdminField label="Title"><input className={adminInputClass} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} required /></AdminField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <AdminField label="Category"><input className={adminInputClass} value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} required /></AdminField>
            <AdminField label="Venue"><input className={adminInputClass} value={form.venue} onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))} /></AdminField>
            <AdminField label="Starts"><input type="datetime-local" className={adminInputClass} value={form.start_at} onChange={(e) => setForm((f) => ({ ...f, start_at: e.target.value }))} required /></AdminField>
            <AdminField label="Ends"><input type="datetime-local" className={adminInputClass} value={form.end_at} onChange={(e) => setForm((f) => ({ ...f, end_at: e.target.value }))} required /></AdminField>
          </div>
          <AdminField label="Family">
            <select className={adminInputClass} value={form.family} onChange={(e) => setForm((f) => ({ ...f, family: e.target.value }))}>
              <option value="">General / all families</option>
              {families.map((family) => (
                <option key={family.id} value={family.id}>{family.name}</option>
              ))}
            </select>
          </AdminField>
          <AdminField label="Description"><textarea className={adminInputClass} rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} /></AdminField>
          <AdminField label="Banner image"><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="w-full text-sm" onChange={(e) => setBanner(e.target.files?.[0] || null)} /></AdminField>
          <AdminField label="Flyer (image or PDF)"><input type="file" accept="image/png,image/jpeg,image/webp,image/gif,application/pdf" className="w-full text-sm" onChange={(e) => setFlyer(e.target.files?.[0] || null)} /></AdminField>
          <div className="flex flex-wrap gap-5">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_featured} onChange={(e) => setForm((f) => ({ ...f, is_featured: e.target.checked }))} /> Featured</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.registration_required} onChange={(e) => setForm((f) => ({ ...f, registration_required: e.target.checked }))} /> Registration required</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_published} onChange={(e) => setForm((f) => ({ ...f, is_published: e.target.checked }))} /> Published</label>
          </div>
          <AdminFormActions onCancel={() => setModalOpen(false)} busy={busy} />
        </form>
      </Modal>
    </div>
  );
}
