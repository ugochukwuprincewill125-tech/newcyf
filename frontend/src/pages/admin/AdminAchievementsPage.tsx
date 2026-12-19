import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { contentService } from '../../services/content.service';
import { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { Modal } from '../../components/ui/Modal';
import { AdminField, AdminFormActions, AdminPageHeader, AdminTable, adminInputClass } from '../../components/admin/AdminUI';
import type { AchievementItem } from '../../types';

const EMPTY_FORM = { name: '', description: '', points_threshold: '100' };

export function AdminAchievementsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<AchievementItem[]>([]);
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
      setItems(await contentService.listAchievements());
    } catch (err) {
      setError(extractApiError(err, 'Unable to load achievements.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openEditor = (item?: AchievementItem) => {
    if (item) {
      setEditingId(item.id);
      setForm({ name: item.name, description: item.description, points_threshold: String(item.points_threshold) });
    } else {
      setEditingId(null);
      setForm(EMPTY_FORM);
    }
    setModalOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await contentService.saveAchievement(
        { name: form.name, description: form.description, points_threshold: Number(form.points_threshold) || 0 },
        editingId ?? undefined,
      );
      showToast(editingId ? 'Achievement updated.' : 'Achievement created. Members who already qualify have been awarded it.', 'success');
      setModalOpen(false);
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to save achievement.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (item: AchievementItem) => {
    if (!window.confirm(`Delete the "${item.name}" achievement? Members who earned it will lose it.`)) return;
    try {
      await contentService.deleteAchievement(item.id);
      showToast('Achievement deleted.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to delete achievement.'), 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Achievements"
        description="Members earn an achievement automatically when their verified game points reach its threshold."
        action={
          <button type="button" onClick={() => openEditor()} className="inline-flex items-center gap-2 rounded-lg bg-[#123B78] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D2F5F]">
            <Plus className="h-4 w-4" /> New achievement
          </button>
        }
      />
      <AdminTable columns={['Name', 'Points needed', 'Members who earned it', 'Actions']} empty={items.length ? undefined : 'No achievements yet.'} minWidth="680px">
        {items.map((item) => (
          <tr key={item.id}>
            <td className="px-4 py-3">
              <p className="font-medium text-[#17243A]">{item.name}</p>
              <p className="text-xs text-[#526075]">{item.description}</p>
            </td>
            <td className="px-4 py-3 tabular-nums text-[#526075]">{item.points_threshold}</td>
            <td className="px-4 py-3 tabular-nums text-[#526075]">{item.earned_count ?? 0}</td>
            <td className="px-4 py-3">
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => openEditor(item)} className="inline-flex items-center gap-1 text-xs text-[#2456A4] hover:underline"><Pencil className="h-3 w-3" /> Edit</button>
                <button type="button" onClick={() => void remove(item)} className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"><Trash2 className="h-3 w-3" /> Delete</button>
              </div>
            </td>
          </tr>
        ))}
      </AdminTable>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit achievement' : 'New achievement'}>
        <form onSubmit={submit} className="space-y-4">
          <AdminField label="Name"><input className={adminInputClass} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required maxLength={120} /></AdminField>
          <AdminField label="Description"><textarea className={adminInputClass} rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} required /></AdminField>
          <AdminField label="Points needed"><input type="number" min={0} className={adminInputClass} value={form.points_threshold} onChange={(e) => setForm((f) => ({ ...f, points_threshold: e.target.value }))} required /></AdminField>
          <AdminFormActions onCancel={() => setModalOpen(false)} busy={busy} />
        </form>
      </Modal>
    </div>
  );
}
