import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, RefreshCw, UserPlus } from 'lucide-react';
import { familyService } from '../../services/family.service';
import { memberService } from '../../services/member.service';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../../components/ui/Modal';
import { AdminField, AdminFormActions, adminInputClass } from '../../components/admin/AdminUI';
import { extractApiError } from '../../services/api';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import type { Family, MemberDirectoryEntry } from '../../types';

export function AdminFamiliesPage() {
  const [families, setFamilies] = useState<Family[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { showToast } = useToast();

  // Edit family
  const [editing, setEditing] = useState<Family | null>(null);
  const [editForm, setEditForm] = useState({ motto: '', months: '', description: '', leader: '' });
  const [banner, setBanner] = useState<File | null>(null);
  const [leaderOptions, setLeaderOptions] = useState<MemberDirectoryEntry[]>([]);
  const [busy, setBusy] = useState(false);

  // Move member into a family
  const [moveTarget, setMoveTarget] = useState<Family | null>(null);
  const [memberSearch, setMemberSearch] = useState('');
  const [memberResults, setMemberResults] = useState<MemberDirectoryEntry[]>([]);
  const [searching, setSearching] = useState(false);
  const [moveReason, setMoveReason] = useState('');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setFamilies(await familyService.list());
    } catch (err) {
      setError(extractApiError(err, 'Unable to load families.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openEdit = async (family: Family) => {
    setEditing(family);
    setBanner(null);
    setEditForm({
      motto: family.motto || '',
      months: family.months || '',
      description: family.description || '',
      leader: family.leader_id ? String(family.leader_id) : '',
    });
    try {
      const res = await memberService.listDirectory({ family: family.slug });
      setLeaderOptions(res.results);
    } catch {
      setLeaderOptions([]);
    }
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      if (banner) {
        const fd = new FormData();
        fd.append('motto', editForm.motto);
        fd.append('months', editForm.months);
        fd.append('description', editForm.description);
        fd.append('leader', editForm.leader);
        fd.append('banner_image', banner);
        await familyService.updateWithFile(editing.slug, fd);
      } else {
        await familyService.update(editing.slug, {
          motto: editForm.motto,
          months: editForm.months,
          description: editForm.description,
          leader: editForm.leader ? Number(editForm.leader) : null,
        } as Partial<Family>);
      }
      showToast('Family updated.', 'success');
      setEditing(null);
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to update family.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const openMove = (family: Family) => {
    setMoveTarget(family);
    setMemberSearch('');
    setMemberResults([]);
    setMoveReason('');
  };

  const searchMembers = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearching(true);
    try {
      const res = await memberService.listDirectory({ search: memberSearch || undefined, page: 1, page_size: 20 });
      setMemberResults(res.results);
    } catch (err) {
      showToast(extractApiError(err, 'Unable to search members.'), 'error');
    } finally {
      setSearching(false);
    }
  };

  const moveMember = async (member: MemberDirectoryEntry) => {
    if (!moveTarget) return;
    if (!window.confirm(`Move ${member.full_name} to ${moveTarget.name}?`)) return;
    try {
      await familyService.transferMember(moveTarget.slug, member.user_id, moveReason || undefined);
      showToast(`${member.full_name} moved to ${moveTarget.name}.`, 'success');
      setMoveTarget(null);
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to move member.'), 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const totalMembers = families.reduce((sum, family) => sum + (family.member_count || 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#0012D8]">Admin</p>
          <h1 className="font-display text-2xl font-extrabold text-[#0B102E]">Families</h1>
          <p className="text-sm text-[#475569] mt-1">
            {families.length} families · {totalMembers} members in total.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0B102E] hover:bg-[#F6F7FF]"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {families.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E5F2] bg-white px-6 py-12 text-center text-sm text-[#475569]">
          No families have been created yet.
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E2E5F2] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[820px]">
              <thead className="bg-[#F6F7FF] text-[11px] uppercase text-[#475569] border-b border-[#E2E5F2]">
                <tr>
                  <th className="py-3 px-4">Family</th>
                  <th className="py-3 px-4">Months</th>
                  <th className="py-3 px-4">Leader</th>
                  <th className="py-3 px-4">Members</th>
                  <th className="py-3 px-4">Points</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF8]">
                {families.map((family) => (
                  <tr key={family.id}>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3 w-3 rounded-full shrink-0"
                          style={{ backgroundColor: family.color_hex || '#0012D8' }}
                          aria-hidden="true"
                        />
                        <span className="font-medium text-[#0B102E]">{family.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#475569]">{family.months || '-'}</td>
                    <td className="py-3 px-4 text-[#475569]">{family.leader_name || '-'}</td>
                    <td className="py-3 px-4 tabular-nums text-[#475569]">{family.member_count ?? 0}</td>
                    <td className="py-3 px-4 tabular-nums text-[#475569]">{family.total_points ?? 0}</td>
                    <td className="py-3 px-4 text-right space-x-3 whitespace-nowrap">
                      <button type="button" onClick={() => void openEdit(family)} className="inline-flex items-center gap-1 text-xs font-semibold text-[#0012D8] hover:underline">
                        <Pencil className="h-3 w-3" /> Edit
                      </button>
                      <button type="button" onClick={() => openMove(family)} className="inline-flex items-center gap-1 text-xs font-semibold text-[#0012D8] hover:underline">
                        <UserPlus className="h-3 w-3" /> Move member here
                      </button>
                      <Link
                        to={`/families/${family.slug}`}
                        className="text-xs font-semibold text-[#0012D8] hover:underline"
                      >
                        View public page
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing ? `Edit ${editing.name}` : 'Edit family'} maxWidth="max-w-xl">
        <form onSubmit={saveEdit} className="space-y-4">
          <AdminField label="Motto"><input className={adminInputClass} value={editForm.motto} onChange={(e) => setEditForm((f) => ({ ...f, motto: e.target.value }))} /></AdminField>
          <AdminField label="Months"><input className={adminInputClass} value={editForm.months} onChange={(e) => setEditForm((f) => ({ ...f, months: e.target.value }))} placeholder="e.g. January – March" /></AdminField>
          <AdminField label="Family leader">
            <select className={adminInputClass} value={editForm.leader} onChange={(e) => setEditForm((f) => ({ ...f, leader: e.target.value }))}>
              <option value="">No leader assigned</option>
              {leaderOptions.map((m) => (
                <option key={m.user_id} value={m.user_id}>{m.full_name}</option>
              ))}
            </select>
          </AdminField>
          <AdminField label="Description"><textarea className={adminInputClass} rows={3} value={editForm.description} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} /></AdminField>
          <AdminField label="Banner image"><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="w-full text-sm" onChange={(e) => setBanner(e.target.files?.[0] || null)} /></AdminField>
          <p className="text-xs text-[#475569]">The family leader list shows members already in this family. Name and colour are fixed official settings.</p>
          <AdminFormActions onCancel={() => setEditing(null)} busy={busy} />
        </form>
      </Modal>

      <Modal open={Boolean(moveTarget)} onClose={() => setMoveTarget(null)} title={moveTarget ? `Move a member to ${moveTarget.name}` : 'Move member'} maxWidth="max-w-xl">
        <div className="space-y-4">
          <form onSubmit={searchMembers} className="flex gap-2">
            <input className={adminInputClass} value={memberSearch} onChange={(e) => setMemberSearch(e.target.value)} placeholder="Search member by name..." />
            <button type="submit" disabled={searching} className="rounded-lg bg-[#0012D8] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{searching ? '...' : 'Search'}</button>
          </form>
          <AdminField label="Reason (optional)"><input className={adminInputClass} value={moveReason} onChange={(e) => setMoveReason(e.target.value)} maxLength={255} /></AdminField>
          <ul className="max-h-64 divide-y divide-[#ECEEF8] overflow-y-auto rounded-lg border border-[#E2E5F2]">
            {memberResults.length === 0 && <li className="px-3 py-4 text-center text-xs text-[#475569]">Search for a member to move.</li>}
            {memberResults.map((m) => (
              <li key={m.user_id} className="flex items-center justify-between gap-3 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#0B102E]">{m.full_name}</p>
                  <p className="text-xs text-[#475569]">{m.family_name || 'No family yet'}</p>
                </div>
                <button type="button" onClick={() => void moveMember(m)} disabled={m.family_slug === moveTarget?.slug} className="shrink-0 rounded-md border border-[#CBD5E1] px-2 py-1 text-xs font-semibold text-[#0012D8] disabled:opacity-40">
                  {m.family_slug === moveTarget?.slug ? 'Already here' : 'Move'}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </Modal>
    </div>
  );
}
