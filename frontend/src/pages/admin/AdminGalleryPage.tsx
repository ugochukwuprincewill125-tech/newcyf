import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { contentService } from '../../services/content.service';
import { eventService } from '../../services/event.service';
import { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { Modal } from '../../components/ui/Modal';
import { AdminField, AdminFormActions, AdminPageHeader, AdminTable, adminInputClass } from '../../components/admin/AdminUI';
import { resolveImageUrl } from '../../utils/media';
import type { EventItem, MediaAlbum } from '../../types';

type GalleryItem = MediaAlbum['items'][number];

const EMPTY_ALBUM = { title: '', slug: '', category: 'Events', description: '', event: '', is_published: true };
const EMPTY_ITEM = { album: '', media_type: 'image' as 'image' | 'video', url: '', caption: '' };

export function AdminGalleryPage() {
  const { showToast } = useToast();
  const [albums, setAlbums] = useState<MediaAlbum[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [albumModal, setAlbumModal] = useState(false);
  const [itemModal, setItemModal] = useState(false);
  const [editingAlbum, setEditingAlbum] = useState<MediaAlbum | null>(null);
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
  const [albumForm, setAlbumForm] = useState(EMPTY_ALBUM);
  const [itemForm, setItemForm] = useState(EMPTY_ITEM);
  const [cover, setCover] = useState<File | null>(null);
  const [itemFile, setItemFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [albumList, eventList] = await Promise.all([contentService.listGalleryAlbums(), eventService.list()]);
      setAlbums(albumList);
      setEvents(eventList);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load gallery.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openAlbum = (album?: MediaAlbum) => {
    if (album) {
      setEditingAlbum(album);
      setAlbumForm({
        title: album.title,
        slug: album.slug,
        category: album.category || 'Events',
        description: album.description || '',
        event: album.event ? String(album.event) : '',
        is_published: album.is_published === undefined ? true : Boolean(album.is_published),
      });
    } else {
      setEditingAlbum(null);
      setAlbumForm(EMPTY_ALBUM);
    }
    setCover(null);
    setAlbumModal(true);
  };

  const openItem = (item?: GalleryItem, albumId?: number) => {
    if (item) {
      setEditingItem(item);
      setItemForm({
        album: String(item.album_id ?? item.album ?? ''),
        media_type: item.media_type,
        url: item.file ? '' : (item.video_url || item.url || ''),
        caption: item.caption || '',
      });
    } else {
      setEditingItem(null);
      setItemForm({ ...EMPTY_ITEM, album: albumId ? String(albumId) : '' });
    }
    setItemFile(null);
    setItemModal(true);
  };

  const saveAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const values: Record<string, unknown> = {
        title: albumForm.title,
        slug: albumForm.slug,
        category: albumForm.category,
        description: albumForm.description,
        event: albumForm.event || null,
        is_published: albumForm.is_published,
      };
      if (cover) {
        const fd = new FormData();
        Object.entries(values).forEach(([key, value]) => fd.append(key, value === null ? '' : String(value)));
        fd.append('cover_image', cover);
        if (editingAlbum) await contentService.updateGalleryAlbum(editingAlbum.id, fd);
        else await contentService.createGalleryAlbum(fd);
      } else if (editingAlbum) {
        await contentService.updateGalleryAlbum(editingAlbum.id, values);
      } else {
        await contentService.createGalleryAlbum(values);
      }
      showToast(editingAlbum ? 'Album updated.' : 'Album created.', 'success');
      setAlbumModal(false);
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to save album.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const saveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const base = {
        album: Number(itemForm.album),
        media_type: itemForm.media_type,
        caption: itemForm.caption,
      };
      if (itemFile) {
        const fd = new FormData();
        Object.entries(base).forEach(([key, value]) => fd.append(key, String(value)));
        fd.append('file', itemFile);
        if (editingItem) await contentService.updateGalleryItem(editingItem.id, fd);
        else await contentService.addGalleryItem(fd);
      } else {
        const payload = { ...base, video_url: itemForm.media_type === 'video' ? itemForm.url : '' };
        if (editingItem) await contentService.updateGalleryItem(editingItem.id, payload);
        else await contentService.addGalleryItem(payload);
      }
      showToast(editingItem ? 'Media item updated.' : 'Media item added.', 'success');
      setItemModal(false);
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to save media item.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const removeAlbum = async (album: MediaAlbum) => {
    if (!window.confirm(`Delete ${album.title} and all its media?`)) return;
    try {
      await contentService.deleteGalleryAlbum(album.id);
      showToast('Album deleted.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to delete album.'), 'error');
    }
  };

  const removeItem = async (item: GalleryItem) => {
    if (!window.confirm('Delete this media item?')) return;
    try {
      await contentService.deleteGalleryItem(item.id);
      showToast('Media item deleted.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to delete media item.'), 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Gallery"
        description="Create albums and add photos or videos to the memories page."
        action={
          <div className="flex gap-2">
            <button type="button" onClick={() => openItem()} className="inline-flex items-center gap-2 rounded-lg border border-[#D7E3F3] bg-white px-4 py-2 text-sm font-semibold">
              <Plus className="h-4 w-4" /> Add media
            </button>
            <button type="button" onClick={() => openAlbum()} className="inline-flex items-center gap-2 rounded-lg bg-[#123B78] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D2F5F]">
              <Plus className="h-4 w-4" /> New album
            </button>
          </div>
        }
      />

      <AdminTable columns={['Album', 'Category', 'Items', 'Published', 'Actions']} empty={albums.length ? undefined : 'No albums yet.'} minWidth="900px">
        {albums.map((album) => (
          <tr key={album.id}>
            <td className="px-4 py-3">
              <p className="font-medium text-[#17243A]">{album.title}</p>
              <p className="text-xs text-[#526075]">{album.description}</p>
            </td>
            <td className="px-4 py-3 text-[#526075]">{album.category}</td>
            <td className="px-4 py-3 text-[#526075]">{album.items.length}</td>
            <td className="px-4 py-3 text-[#526075]">{album.is_published === undefined ? 'Yes' : album.is_published ? 'Yes' : 'No'}</td>
            <td className="px-4 py-3">
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => openAlbum(album)} className="inline-flex items-center gap-1 text-xs text-[#2456A4] hover:underline"><Pencil className="h-3 w-3" /> Edit</button>
                <button type="button" onClick={() => openItem(undefined, album.id)} className="inline-flex items-center gap-1 text-xs text-[#2456A4] hover:underline"><Plus className="h-3 w-3" /> Add media</button>
                <button type="button" onClick={() => void removeAlbum(album)} className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"><Trash2 className="h-3 w-3" /> Delete</button>
              </div>
            </td>
          </tr>
        ))}
      </AdminTable>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-[#17243A]">Media items</h2>
        <AdminTable columns={['Preview', 'Album', 'Type', 'Caption', 'Actions']} empty={albums.some((album) => album.items.length) ? undefined : 'No media items yet.'} minWidth="900px">
          {albums.flatMap((album) =>
            album.items.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3">
                  {item.media_type === 'image' && (item.url || item.file) ? (
                    <img src={resolveImageUrl(item.url || item.file || '')} alt="" className="h-12 w-16 rounded object-cover" />
                  ) : (
                    <span className="text-xs text-[#526075]">{item.media_type}</span>
                  )}
                </td>
                <td className="px-4 py-3 text-[#526075]">{album.title}</td>
                <td className="px-4 py-3 text-[#526075] capitalize">{item.media_type}</td>
                <td className="px-4 py-3 text-[#526075]">{item.caption}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => openItem(item)} className="inline-flex items-center gap-1 text-xs text-[#2456A4] hover:underline"><Pencil className="h-3 w-3" /> Edit</button>
                    <button type="button" onClick={() => void removeItem(item)} className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"><Trash2 className="h-3 w-3" /> Delete</button>
                  </div>
                </td>
              </tr>
            )),
          )}
        </AdminTable>
      </section>

      <Modal open={albumModal} onClose={() => setAlbumModal(false)} title={editingAlbum ? 'Edit album' : 'New album'}>
        <form onSubmit={saveAlbum} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <AdminField label="Title"><input className={adminInputClass} value={albumForm.title} onChange={(e) => setAlbumForm((f) => ({ ...f, title: e.target.value }))} required /></AdminField>
            <AdminField label="Slug"><input className={adminInputClass} value={albumForm.slug} onChange={(e) => setAlbumForm((f) => ({ ...f, slug: e.target.value }))} required /></AdminField>
            <AdminField label="Category"><input className={adminInputClass} value={albumForm.category} onChange={(e) => setAlbumForm((f) => ({ ...f, category: e.target.value }))} /></AdminField>
            <AdminField label="Related event">
              <select className={adminInputClass} value={albumForm.event} onChange={(e) => setAlbumForm((f) => ({ ...f, event: e.target.value }))}>
                <option value="">None</option>
                {events.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}
              </select>
            </AdminField>
          </div>
          <AdminField label="Description"><textarea className={adminInputClass} rows={3} value={albumForm.description} onChange={(e) => setAlbumForm((f) => ({ ...f, description: e.target.value }))} /></AdminField>
          <AdminField label="Cover image"><input type="file" accept="image/*" className="w-full text-sm" onChange={(e) => setCover(e.target.files?.[0] || null)} /></AdminField>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={albumForm.is_published} onChange={(e) => setAlbumForm((f) => ({ ...f, is_published: e.target.checked }))} /> Published</label>
          <AdminFormActions onCancel={() => setAlbumModal(false)} busy={busy} />
        </form>
      </Modal>

      <Modal open={itemModal} onClose={() => setItemModal(false)} title={editingItem ? 'Edit media item' : 'Add media item'}>
        <form onSubmit={saveItem} className="space-y-4">
          <AdminField label="Album">
            <select className={adminInputClass} value={itemForm.album} onChange={(e) => setItemForm((f) => ({ ...f, album: e.target.value }))} required>
              <option value="">Choose an album</option>
              {albums.map((album) => <option key={album.id} value={album.id}>{album.title}</option>)}
            </select>
          </AdminField>
          <AdminField label="Type">
            <select className={adminInputClass} value={itemForm.media_type} onChange={(e) => setItemForm((f) => ({ ...f, media_type: e.target.value as 'image' | 'video' }))}>
              <option value="image">Image</option>
              <option value="video">Video</option>
            </select>
          </AdminField>
          <AdminField label="File"><input type="file" accept={itemForm.media_type === 'video' ? 'video/*' : 'image/*'} className="w-full text-sm" onChange={(e) => setItemFile(e.target.files?.[0] || null)} /></AdminField>
          <AdminField label="Or video link (YouTube, Vimeo or direct, videos only)"><input className={adminInputClass} value={itemForm.url} onChange={(e) => setItemForm((f) => ({ ...f, url: e.target.value }))} placeholder="https://…" /></AdminField>
          <AdminField label="Caption"><input className={adminInputClass} value={itemForm.caption} onChange={(e) => setItemForm((f) => ({ ...f, caption: e.target.value }))} /></AdminField>
          <AdminFormActions onCancel={() => setItemModal(false)} busy={busy} />
        </form>
      </Modal>
    </div>
  );
}
