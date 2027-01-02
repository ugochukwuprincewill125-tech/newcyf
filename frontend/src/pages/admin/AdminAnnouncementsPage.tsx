import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { eventService } from '../../services/event.service';
import { familyService } from '../../services/family.service';
import { extractApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { Modal } from '../../components/ui/Modal';
import { AdminField, AdminFormActions, AdminPageHeader, AdminTable, adminInputClass } from '../../components/admin/AdminUI';
import { resolveImageUrl } from '../../utils/media';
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
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16);
};

export function AdminAnnouncementsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isFamilyLeader = user?.role === 'family_leader';

  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [families, setFamilies] = useState<Family[]>([]);
  const [audienceFilter, setAudienceFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AnnouncementItem | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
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

  useEffect(() => {
    if (!image) return;
    const objectUrl = URL.createObjectURL(image);
    setImagePreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [image]);

  const availableFamilies = useMemo(() => {
    if (!isFamilyLeader || !user?.family_id) return families;
    return families.filter((f) => f.id === user.family_id);
  }, [families, isFamilyLeader, user?.family_id]);

  const filteredItems = useMemo(() => {
    if (audienceFilter === 'all') return items;
    if (audienceFilter === 'general') {
      return items.filter((item) => !(item.target_family_id ?? item.target_family));
    }
    return items.filter((item) => item.target_family_slug === audienceFilter);
  }, [items, audienceFilter]);

  const openEditor = (item?: AnnouncementItem) => {
    if (item) {
      const famId = item.target_family_id ?? item.target_family ?? '';
      setEditing(item);
      setForm({
        title: item.title,
        category: item.category,
        summary: item.summary || '',
        body: item.body || '',
        target_family: famId ? String(famId) : '',
        publish_at: toLocalInput(item.publish_at),
        is_published: Boolean(item.is_published),
      });
      setImagePreview(item.image_url ? resolveImageUrl(item.image_url, { width: 640 }) : '');
    } else {
      const defaultFamily =
        isFamilyLeader && user?.family_id
          ? String(user.family_id)
          : audienceFilter !== 'all' && audienceFilter !== 'general'
          ? String(families.find((f) => f.slug === audienceFilter)?.id || '')
          : '';
      setEditing(null);
      setForm({
        ...EMPTY_FORM,
        target_family: defaultFamily,
        publish_at: toLocalInput(new Date().toISOString()),
      });
      setImagePreview('');
    }
    setImage(null);
    setModalOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const values = {
        title: form.title.trim(),
        category: form.category.trim() || 'General',
        summary: form.summary.trim(),
        body: form.body.trim(),
        target_family: form.target_family ? Number(form.target_family) : null,
        publish_at: form.publish_at ? new Date(form.publish_at).toISOString() : new Date().toISOString(),
        is_published: form.is_published,
      };
      let payload: Record<string, unknown> | FormData = values;
      if (image) {
        const fd = new FormData();
        fd.append('title', values.title);
        fd.append('category', values.category);
        fd.append('summary', values.summary);
        fd.append('body', values.body);
        fd.append('target_family', values.target_family === null ? '' : String(values.target_family));
        fd.append('publish_at', values.publish_at);
        fd.append('is_published', String(values.is_published));
        fd.append('image', image);
        payload = fd;
      }
      if (editing) {
        await eventService.updateAnnouncement(editing.id, payload);
        showToast('Announcement updated.', 'success');
      } else {
        await eventService.createAnnouncement(payload);
        const targetName = families.find((f) => f.id === values.target_family)?.name;
        showToast(
          targetName ? `Announcement published for ${targetName}.` : 'Announcement created.',
          'success'
        );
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
        description="Share general updates or publish notices strictly to one fellowship family."
        action={
          <button type="button" onClick={() => openEditor()} className="inline-flex items-center gap-2 rounded-lg bg-[#0012D8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0106B7]">
            <Plus className="h-4 w-4" /> New announcement
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: 'all', label: 'All' },
          { key: 'general', label: 'General' },
          ...families.map((f) => ({ key: f.slug, label: f.name })),
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setAudienceFilter(tab.key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              audienceFilter === tab.key
                ? 'bg-[#0012D8] text-white'
                : 'border border-[#CBD5E1] bg-white text-[#475569] hover:border-[#0012D8]/40 hover:text-[#0012D8]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <AdminTable
        columns={['Announcement', 'Audience', 'Publish At', 'Published', 'Actions']}
        empty={filteredItems.length ? undefined : 'No announcements in this view yet.'}
        minWidth="900px"
      >
        {filteredItems.map((item) => (
          <tr key={item.id}>
            <td className="px-4 py-3">
              <div className="flex items-center gap-3">
                {item.image_url && (
                  <img
                    src={resolveImageUrl(item.image_url, { width: 120 })}
                    alt=""
                    className="h-10 w-10 rounded-lg object-cover shrink-0 border border-[#E2E5F2]"
                  />
                )}
                <div className="min-w-0">
                  <p className="font-medium text-[#0B102E]">{item.title}</p>
                  <p className="line-clamp-1 text-xs text-[#475569]">{item.summary}</p>
                </div>
              </div>
            </td>
            <td className="px-4 py-3 text-[#475569]">
              <div className="flex flex-col gap-0.5">
                <span className="font-medium text-[#0B102E]">{item.target_family_name || 'General'}</span>
                {item.target_family_slug && (
                  <Link
                    to={`/families/${item.target_family_slug}`}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0012D8] hover:underline"
                  >
                    View family page <ExternalLink className="h-3 w-3" />
                  </Link>
                )}
              </div>
            </td>
            <td className="px-4 py-3 text-xs text-[#475569]">{new Date(item.publish_at).toLocaleString()}</td>
            <td className="px-4 py-3">
              <button type="button" onClick={() => void togglePublish(item)} className="rounded-md border border-[#CBD5E1] px-2 py-1 text-xs">
                {item.is_published ? 'Yes' : 'No'}
              </button>
            </td>
            <td className="px-4 py-3">
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => openEditor(item)} className="inline-flex items-center gap-1 text-xs text-[#0012D8] hover:underline">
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
            <AdminField label="Title">
              <input className={adminInputClass} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} required />
            </AdminField>
            <AdminField label="Category">
              <input className={adminInputClass} value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} required />
            </AdminField>
          </div>
          <AdminField label="Audience">
            <select
              className={adminInputClass}
              value={form.target_family}
              onChange={(e) => setForm((f) => ({ ...f, target_family: e.target.value }))}
              required={isFamilyLeader}
            >
              {!isFamilyLeader && <option value="">General / all families</option>}
              {availableFamilies.map((family) => (
                <option key={family.id} value={family.id}>{family.name}</option>
              ))}
            </select>
            <p className="mt-1 text-xs text-[#64748B]">
              Family-specific announcements appear only on the selected family&apos;s page.
            </p>
          </AdminField>
          <AdminField label="Summary">
            <input
              className={adminInputClass}
              value={form.summary}
              onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
              maxLength={320}
              required
            />
          </AdminField>
          <AdminField label="Supporting image (optional)">
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="w-full text-sm"
              onChange={(e) => setImage(e.target.files?.[0] || null)}
            />
            {imagePreview && (
              <img
                src={imagePreview}
                alt="Announcement preview"
                className="mt-2 h-32 w-auto rounded-xl border border-[#E2E5F2] object-cover"
              />
            )}
          </AdminField>
          <AdminField label="Body">
            <textarea
              className={adminInputClass}
              rows={4}
              value={form.body}
              onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
              required
            />
          </AdminField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <AdminField label="Publish at">
              <input type="datetime-local" className={adminInputClass} value={form.publish_at} onChange={(e) => setForm((f) => ({ ...f, publish_at: e.target.value }))} />
            </AdminField>
            <label className="flex items-end gap-2 pb-2 text-sm">
              <input type="checkbox" checked={form.is_published} onChange={(e) => setForm((f) => ({ ...f, is_published: e.target.checked }))} />
              Published
            </label>
          </div>
          <AdminFormActions onCancel={() => setModalOpen(false)} busy={busy} />
        </form>
      </Modal>
    </div>
  );
}
