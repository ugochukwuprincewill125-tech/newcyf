import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { contentService } from '../../services/content.service';
import { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { Modal } from '../../components/ui/Modal';
import { AdminField, AdminFormActions, AdminPageHeader, AdminTable, adminInputClass } from '../../components/admin/AdminUI';
import { resolveImageUrl } from '../../utils/media';
import type { CurrentChaplain, HistoricalLeader } from '../../types';

const ROLES: Array<{ value: HistoricalLeader['office_role']; label: string }> = [
  { value: 'chaplain', label: 'Chaplain' },
  { value: 'president', label: 'President' },
  { value: 'vice_president', label: 'Vice President' },
  { value: 'secretary', label: 'Secretary' },
  { value: 'executive', label: 'Executive' },
];

const EMPTY_CHAPLAIN = {
  full_name: '',
  official_title: '',
  introduction: '',
  biography: '',
  tenure_start: '',
};

const EMPTY_LEADER = {
  full_name: '',
  office_role: 'chaplain' as HistoricalLeader['office_role'],
  office_title: '',
  years_of_service: '',
  tenure_start_year: '',
  tenure_end_year: '',
  description: '',
  is_current: false,
  display_order: '0',
};

export function AdminLeadershipPage() {
  const { showToast } = useToast();
  const [chaplain, setChaplain] = useState<CurrentChaplain | null>(null);
  const [chaplainForm, setChaplainForm] = useState(EMPTY_CHAPLAIN);
  const [chaplainPortrait, setChaplainPortrait] = useState<File | null>(null);
  const [archive, setArchive] = useState<HistoricalLeader[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [archiveModal, setArchiveModal] = useState(false);
  const [editing, setEditing] = useState<HistoricalLeader | null>(null);
  const [leaderForm, setLeaderForm] = useState(EMPTY_LEADER);
  const [leaderPortrait, setLeaderPortrait] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [current, list] = await Promise.all([contentService.getCurrentChaplain(), contentService.listLeadershipArchive()]);
      setChaplain(current);
      setChaplainForm({
        full_name: current?.full_name || '',
        official_title: current?.official_title || '',
        introduction: current?.introduction || '',
        biography: current?.biography || '',
        tenure_start: current?.tenure_start ? String(current.tenure_start).slice(0, 10) : '',
      });
      setArchive(list);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load leadership records.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const saveChaplain = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(chaplainForm).forEach(([key, value]) => fd.append(key, value));
      if (chaplainPortrait) fd.append('portrait', chaplainPortrait);
      await contentService.updateCurrentChaplain(fd);
      showToast('Current chaplain updated.', 'success');
      setChaplainPortrait(null);
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to save current chaplain.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const retireChaplain = async () => {
    if (!chaplain) return;
    if (!window.confirm(`Move ${chaplain.full_name} to the past chaplains list? The Chaplain page will be empty until you enter the new Chaplain.`)) return;
    try {
      await contentService.retireCurrentChaplain();
      showToast('Chaplain moved to past leaders.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to retire the chaplain.'), 'error');
    }
  };

  const openLeader = (leader?: HistoricalLeader) => {
    if (leader) {
      setEditing(leader);
      setLeaderForm({
        full_name: leader.full_name,
        office_role: leader.office_role,
        office_title: leader.office_title,
        years_of_service: leader.years_of_service || '',
        tenure_start_year: String(leader.tenure_start_year),
        tenure_end_year: leader.tenure_end_year ? String(leader.tenure_end_year) : '',
        description: leader.description || '',
        is_current: Boolean(leader.is_current),
        display_order: String(leader.display_order ?? 0),
      });
    } else {
      setEditing(null);
      setLeaderForm(EMPTY_LEADER);
    }
    setLeaderPortrait(null);
    setArchiveModal(true);
  };

  const saveLeader = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const values: Record<string, unknown> = {
        full_name: leaderForm.full_name,
        office_role: leaderForm.office_role,
        office_title: leaderForm.office_title,
        years_of_service: leaderForm.years_of_service,
        tenure_start_year: Number(leaderForm.tenure_start_year),
        tenure_end_year: leaderForm.tenure_end_year ? Number(leaderForm.tenure_end_year) : null,
        description: leaderForm.description,
        is_current: leaderForm.is_current,
        is_archived: !leaderForm.is_current,
        display_order: Number(leaderForm.display_order) || 0,
      };
      if (leaderPortrait) {
        const fd = new FormData();
        Object.entries(values).forEach(([key, value]) => fd.append(key, value === null ? '' : String(value)));
        fd.append('portrait', leaderPortrait);
        if (editing) await contentService.updateHistoricalLeader(editing.id, fd);
        else await contentService.addHistoricalLeader(fd);
      } else if (editing) {
        await contentService.updateHistoricalLeader(editing.id, values);
      } else {
        await contentService.addHistoricalLeader(values);
      }
      showToast(editing ? 'Leadership record updated.' : 'Leadership record created.', 'success');
      setArchiveModal(false);
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to save leadership record.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const removeLeader = async (leader: HistoricalLeader) => {
    if (!window.confirm(`Delete ${leader.full_name}?`)) return;
    try {
      await contentService.deleteHistoricalLeader(leader.id);
      showToast('Leadership record deleted.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to delete leadership record.'), 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-6">
      <AdminPageHeader title="Leadership" description="Manage the current chaplain and the historical leadership archive." />

      <section className="rounded-2xl border border-[#E2E5F2] bg-white p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0B102E]">Current Chaplain</h2>
            <p className="text-sm text-[#475569]">Shown on the public chaplain page and home page.</p>
          </div>
          {chaplain?.portrait_url && (
            <img src={resolveImageUrl(chaplain.portrait_url)} alt="Current chaplain" className="h-14 w-14 rounded-full object-cover" />
          )}
        </div>
        <form onSubmit={saveChaplain} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <AdminField label="Full name"><input className={adminInputClass} value={chaplainForm.full_name} onChange={(e) => setChaplainForm((f) => ({ ...f, full_name: e.target.value }))} required /></AdminField>
          <AdminField label="Official title"><input className={adminInputClass} value={chaplainForm.official_title} onChange={(e) => setChaplainForm((f) => ({ ...f, official_title: e.target.value }))} required /></AdminField>
          <AdminField label="Tenure start"><input type="date" className={adminInputClass} value={chaplainForm.tenure_start} onChange={(e) => setChaplainForm((f) => ({ ...f, tenure_start: e.target.value }))} /></AdminField>
          <AdminField label="Portrait"><input type="file" accept="image/*" className="w-full text-sm" onChange={(e) => setChaplainPortrait(e.target.files?.[0] || null)} /></AdminField>
          <AdminField label="Introduction"><textarea className={adminInputClass} rows={3} value={chaplainForm.introduction} onChange={(e) => setChaplainForm((f) => ({ ...f, introduction: e.target.value }))} /></AdminField>
          <AdminField label="Biography"><textarea className={adminInputClass} rows={3} value={chaplainForm.biography} onChange={(e) => setChaplainForm((f) => ({ ...f, biography: e.target.value }))} /></AdminField>
          <div className="sm:col-span-2">
            <AdminFormActions onCancel={() => void load()} busy={busy} label="Save chaplain" />
            {chaplain && (
              <button type="button" onClick={() => void retireChaplain()} className="mt-3 text-xs font-semibold text-red-600 hover:underline">
                Retire this chaplain to past leaders
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-[#0B102E]">Current and past leaders</h2>
          <button type="button" onClick={() => openLeader()} className="inline-flex items-center gap-2 rounded-lg bg-[#0012D8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0106B7]">
            <Plus className="h-4 w-4" /> Add record
          </button>
        </div>
        <AdminTable columns={['Name', 'Role', 'Service', 'Status', 'Order', 'Actions']} empty={archive.length ? undefined : 'No leadership records yet.'} minWidth="900px">
          {archive.map((leader) => (
            <tr key={leader.id}>
              <td className="px-4 py-3 font-medium text-[#0B102E]">{leader.full_name}</td>
              <td className="px-4 py-3 text-[#475569]">{ROLES.find((role) => role.value === leader.office_role)?.label || leader.office_role}<span className="block text-xs">{leader.office_title}</span></td>
              <td className="px-4 py-3 text-xs text-[#475569]">{leader.years_of_service || `${leader.tenure_start_year}–${leader.tenure_end_year || 'Present'}`}</td>
              <td className="px-4 py-3 text-[#475569]">{leader.is_current ? 'Current' : 'Past'}</td>
              <td className="px-4 py-3 text-[#475569]">{leader.display_order ?? 0}</td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => openLeader(leader)} className="inline-flex items-center gap-1 text-xs text-[#0012D8] hover:underline"><Pencil className="h-3 w-3" /> Edit</button>
                  <button type="button" onClick={() => void removeLeader(leader)} className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"><Trash2 className="h-3 w-3" /> Delete</button>
                </div>
              </td>
            </tr>
          ))}
        </AdminTable>
      </section>

      <Modal open={archiveModal} onClose={() => setArchiveModal(false)} title={editing ? 'Edit leadership record' : 'New leadership record'} maxWidth="max-w-2xl">
        <form onSubmit={saveLeader} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <AdminField label="Full name"><input className={adminInputClass} value={leaderForm.full_name} onChange={(e) => setLeaderForm((f) => ({ ...f, full_name: e.target.value }))} required /></AdminField>
            <AdminField label="Office role">
              <select className={adminInputClass} value={leaderForm.office_role} onChange={(e) => setLeaderForm((f) => ({ ...f, office_role: e.target.value as HistoricalLeader['office_role'] }))}>
                {ROLES.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}
              </select>
            </AdminField>
            <AdminField label="Office title"><input className={adminInputClass} value={leaderForm.office_title} onChange={(e) => setLeaderForm((f) => ({ ...f, office_title: e.target.value }))} required /></AdminField>
            <AdminField label="Years of service"><input className={adminInputClass} value={leaderForm.years_of_service} onChange={(e) => setLeaderForm((f) => ({ ...f, years_of_service: e.target.value }))} /></AdminField>
            <AdminField label="Start year"><input type="number" className={adminInputClass} value={leaderForm.tenure_start_year} onChange={(e) => setLeaderForm((f) => ({ ...f, tenure_start_year: e.target.value }))} required /></AdminField>
            <AdminField label="End year"><input type="number" className={adminInputClass} value={leaderForm.tenure_end_year} onChange={(e) => setLeaderForm((f) => ({ ...f, tenure_end_year: e.target.value }))} /></AdminField>
          </div>
          <AdminField label="Description"><textarea className={adminInputClass} rows={3} value={leaderForm.description} onChange={(e) => setLeaderForm((f) => ({ ...f, description: e.target.value }))} /></AdminField>
          <AdminField label="Portrait"><input type="file" accept="image/*" className="w-full text-sm" onChange={(e) => setLeaderPortrait(e.target.files?.[0] || null)} /></AdminField>
          <AdminField label="Display order (lower shows first)"><input type="number" min={0} className={adminInputClass} value={leaderForm.display_order} onChange={(e) => setLeaderForm((f) => ({ ...f, display_order: e.target.value }))} /></AdminField>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={leaderForm.is_current} onChange={(e) => setLeaderForm((f) => ({ ...f, is_current: e.target.checked }))} /> Current leader (shown on the landing page)</label>
          <AdminFormActions onCancel={() => setArchiveModal(false)} busy={busy} />
        </form>
      </Modal>
    </div>
  );
}
