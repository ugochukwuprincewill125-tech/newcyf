import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { contentService } from '../../services/content.service';
import { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { Modal } from '../../components/ui/Modal';
import { AdminField, AdminFormActions, AdminPageHeader, AdminTable, adminInputClass } from '../../components/admin/AdminUI';
import type { SermonItem } from '../../types';

const EMPTY_FORM = {
  title: '',
  speaker: '',
  sermon_date: new Date().toISOString().slice(0, 10),
  scripture_references: '',
  series: '',
  description: '',
  video_url: '',
  audio_url: '',
  duration_minutes: '',
  is_published: true,
};

export function AdminSermonsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<SermonItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SermonItem | null>(null);
  const [audio, setAudio] = useState<File | null>(null);
  const [image, setImage] = useState<File | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await contentService.listSermons());
    } catch (err) {
      setError(extractApiError(err, 'Unable to load sermons.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openEditor = (item?: SermonItem) => {
    if (item) {
      setEditing(item);
      setForm({
        title: item.title,
        speaker: item.speaker || '',
        sermon_date: item.sermon_date || '',
        scripture_references: item.scripture_references || '',
        series: item.series || '',
        description: item.description || '',
        video_url: item.video_url || '',
        audio_url: item.audio_url || '',
        duration_minutes: item.duration_minutes ? String(item.duration_minutes) : '',
        is_published: item.is_published === undefined ? true : Boolean(item.is_published),
      });
    } else {
      setEditing(null);
      setForm(EMPTY_FORM);
    }
    setAudio(null);
    setImage(null);
    setModalOpen(true);
  };

  const buildPayload = () => {
    const fd = new FormData();
    fd.append('title', form.title);
    fd.append('speaker', form.speaker);
    fd.append('sermon_date', form.sermon_date);
    fd.append('scripture_references', form.scripture_references);
    fd.append('series', form.series);
    fd.append('description', form.description);
    fd.append('video_url', form.video_url);
    fd.append('audio_url', form.audio_url);
    fd.append('duration_minutes', form.duration_minutes || '0');
    fd.append('is_published', String(form.is_published));
    if (audio) fd.append('audio_file', audio);
    if (image) fd.append('image', image);
    return fd;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editing) {
        await contentService.updateSermon(editing.id, buildPayload());
        showToast('Sermon updated.', 'success');
      } else {
        await contentService.createSermon(buildPayload());
        showToast('Sermon created.', 'success');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to save sermon.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const togglePublish = async (item: SermonItem) => {
    try {
      await contentService.updateSermon(item.id, { is_published: !item.is_published });
      showToast('Sermon updated.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to update sermon.'), 'error');
    }
  };

  const remove = async (item: SermonItem) => {
    if (!window.confirm(`Delete ${item.title}?`)) return;
    try {
      await contentService.deleteSermon(item.id);
      showToast('Sermon deleted.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to delete sermon.'), 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Sermons"
        description="Add sermon notes, video links, and audio recordings."
        action={
          <button type="button" onClick={() => openEditor()} className="inline-flex items-center gap-2 rounded-lg bg-[#123B78] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D2F5F]">
            <Plus className="h-4 w-4" /> New sermon
          </button>
        }
      />

      <AdminTable columns={['Sermon', 'Speaker', 'Date', 'Published', 'Actions']} empty={items.length ? undefined : 'No sermons yet.'} minWidth="900px">
        {items.map((item) => (
          <tr key={item.id}>
            <td className="px-4 py-3">
              <p className="font-medium text-[#17243A]">{item.title}</p>
              <p className="text-xs text-[#526075]">{item.series || item.scripture_references}</p>
            </td>
            <td className="px-4 py-3 text-[#526075]">{item.speaker || '—'}</td>
            <td className="px-4 py-3 text-xs text-[#526075]">{item.sermon_date}</td>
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit sermon' : 'New sermon'} maxWidth="max-w-2xl">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <AdminField label="Title"><input className={adminInputClass} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} required /></AdminField>
            <AdminField label="Speaker"><input className={adminInputClass} value={form.speaker} onChange={(e) => setForm((f) => ({ ...f, speaker: e.target.value }))} /></AdminField>
            <AdminField label="Date"><input type="date" className={adminInputClass} value={form.sermon_date} onChange={(e) => setForm((f) => ({ ...f, sermon_date: e.target.value }))} required /></AdminField>
            <AdminField label="Scripture references"><input className={adminInputClass} value={form.scripture_references} onChange={(e) => setForm((f) => ({ ...f, scripture_references: e.target.value }))} /></AdminField>
            <AdminField label="Series"><input className={adminInputClass} value={form.series} onChange={(e) => setForm((f) => ({ ...f, series: e.target.value }))} /></AdminField>
            <AdminField label="Duration (minutes)"><input type="number" min="0" className={adminInputClass} value={form.duration_minutes} onChange={(e) => setForm((f) => ({ ...f, duration_minutes: e.target.value }))} /></AdminField>
          </div>
          <AdminField label="Description"><textarea className={adminInputClass} rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} /></AdminField>
          <AdminField label="Video link (YouTube, Vimeo or direct)"><input type="url" className={adminInputClass} value={form.video_url} onChange={(e) => setForm((f) => ({ ...f, video_url: e.target.value }))} placeholder="https://" /></AdminField>
          <AdminField label="Audio link (optional)"><input type="url" className={adminInputClass} value={form.audio_url} onChange={(e) => setForm((f) => ({ ...f, audio_url: e.target.value }))} placeholder="https://" /></AdminField>
          <AdminField label="Sermon image (optional)"><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="w-full text-sm" onChange={(e) => setImage(e.target.files?.[0] || null)} /></AdminField>
          <AdminField label="Audio file"><input type="file" accept="audio/*" className="w-full text-sm" onChange={(e) => setAudio(e.target.files?.[0] || null)} /></AdminField>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_published} onChange={(e) => setForm((f) => ({ ...f, is_published: e.target.checked }))} /> Published</label>
          <AdminFormActions onCancel={() => setModalOpen(false)} busy={busy} />
        </form>
      </Modal>
    </div>
  );
}
