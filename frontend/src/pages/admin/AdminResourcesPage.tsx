import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { contentService } from '../../services/content.service';
import { api, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { Modal } from '../../components/ui/Modal';
import type { ResourceItem } from '../../types';

export function AdminResourcesPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<ResourceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    title: '',
    category: 'bulletin' as ResourceItem['category'],
    description: '',
    external_link: '',
    preview_text: '',
    is_published: true,
  });
  const [file, setFile] = useState<File | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await contentService.listResources());
    } catch (e) {
      setError(extractApiError(e, 'Unable to load resources.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('category', form.category);
      fd.append('description', form.description);
      fd.append('external_link', form.external_link);
      fd.append('preview_text', form.preview_text);
      fd.append('is_published', String(form.is_published));
      if (file) fd.append('file', file);
      await contentService.createResource(fd);
      showToast('Resource created.', 'success');
      setModalOpen(false);
      setFile(null);
      setForm({ title: '', category: 'bulletin', description: '', external_link: '', preview_text: '', is_published: true });
      await load();
    } catch (e) {
      showToast(extractApiError(e, 'Unable to create resource.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const togglePublish = async (r: ResourceItem) => {
    try {
      await api.patch(`/resources/${r.id}/`, { is_published: !r.is_published });
      showToast('Updated.', 'success');
      await load();
    } catch (e) {
      showToast(extractApiError(e, 'Unable to update resource.'), 'error');
    }
  };

  const remove = async (id: number) => {
    if (!window.confirm('Delete this resource?')) return;
    try {
      await contentService.deleteResource(id);
      showToast('Deleted.', 'success');
      await load();
    } catch (e) {
      showToast(extractApiError(e, 'Unable to delete resource.'), 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#0012D8]">Admin</p>
          <h1 className="font-display text-2xl font-extrabold text-[#0B102E]">Resources / Bulletins</h1>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-2 rounded-lg bg-[#0012D8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0106B7]">
          <Plus className="h-4 w-4" /> New resource
        </button>
      </div>
      <div className="rounded-2xl border border-[#E2E5F2] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[900px]">
            <thead className="bg-[#F6F7FF] text-[11px] uppercase text-[#475569] border-b border-[#E2E5F2]">
              <tr>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Published</th>
                <th className="py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEEF8]">
              {items.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 px-4 font-medium text-[#0B102E]">{r.title}</td>
                  <td className="py-3 px-4 text-[#475569] capitalize">{r.category}</td>
                  <td className="py-3 px-4">
                    <button type="button" onClick={() => togglePublish(r)} className="rounded-md border border-[#CBD5E1] px-2 py-1 text-xs">
                      {r.is_published ? 'Yes' : 'No'}
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    <button type="button" onClick={() => remove(r.id)} className="text-red-600 hover:underline text-xs inline-flex items-center gap-1"><Trash2 className="h-3 w-3" /> Delete</button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr><td colSpan={4} className="py-8 px-4 text-center text-sm text-[#475569]">No resources yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New resource">
        <form onSubmit={submit} className="space-y-3">
          <input className="w-full rounded border px-3 py-2 text-sm" placeholder="Title" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} required />
          <label className="block text-xs text-[#475569]">Category</label>
          <select className="w-full rounded border px-3 py-2 text-sm" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as ResourceItem['category'] }))}>
            <option value="bulletin">Bulletin</option>
            <option value="study">Study</option>
            <option value="document">Document</option>
            <option value="fellowship">Fellowship</option>
          </select>
          <textarea className="w-full rounded border px-3 py-2 text-sm" placeholder="Description" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={2} />
          <input className="w-full rounded border px-3 py-2 text-sm" placeholder="External link (optional)" value={form.external_link} onChange={(e) => setForm((f) => ({ ...f, external_link: e.target.value }))} />
          <textarea className="w-full rounded border px-3 py-2 text-sm" placeholder="Preview text (optional)" value={form.preview_text} onChange={(e) => setForm((f) => ({ ...f, preview_text: e.target.value }))} rows={2} />
          <label className="block text-xs text-[#475569]">File (optional if external link)</label>
          <input className="w-full text-sm" type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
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
