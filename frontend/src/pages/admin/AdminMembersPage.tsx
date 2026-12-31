import React, { useEffect, useMemo, useState } from 'react';
import { Search, ShieldCheck, Trash2 } from 'lucide-react';
import { api, extractApiError, unwrapList } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { AdminPageHeader, AdminTable } from '../../components/admin/AdminUI';
import type { UserRole } from '../../types';

interface ManagedUser {
  id: number;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_approved: number | boolean;
  is_staff: boolean;
  is_superuser: boolean;
  created_at: string;
  family_name: string | null;
  family_slug: string | null;
  membership_status: string | null;
  points: number;
}

const ROLES: UserRole[] = ['visitor', 'member', 'family_leader', 'pastoral_leader', 'content_manager', 'admin', 'super_admin'];

export function AdminMembersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const isSuperAdmin = Boolean(currentUser?.is_superuser || currentUser?.role === 'super_admin');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/auth/users/');
      setUsers(unwrapList<ManagedUser>(data));
    } catch (err) {
      setError(extractApiError(err, 'Unable to load members.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return users;
    return users.filter((item) =>
      [item.first_name, item.last_name, item.email, item.family_name, item.role]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
  }, [users, query]);

  const setApproval = async (item: ManagedUser) => {
    setBusyId(item.id);
    try {
      await api.post(`/auth/users/${item.id}/set-approval/`, { is_approved: !item.is_approved });
      showToast('Approval updated.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to update approval.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const setRole = async (item: ManagedUser, role: UserRole) => {
    setBusyId(item.id);
    try {
      await api.post(`/auth/users/${item.id}/assign-role/`, { role });
      showToast('Role updated.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to update role.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (item: ManagedUser) => {
    if (!window.confirm(`Remove ${item.first_name} ${item.last_name}?`)) return;
    setBusyId(item.id);
    try {
      await api.delete(`/auth/users/${item.id}/`);
      showToast('Member removed.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to remove member.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Members"
        description="Approve accounts, assign roles, and manage who can use the portal."
        action={
          <div className="flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#475569]">
            <ShieldCheck className="h-4 w-4 text-[#0012D8]" />
            {isSuperAdmin ? 'Super administrator controls enabled' : 'Role changes require a super administrator'}
          </div>
        }
      />

      <div className="flex items-center gap-3 rounded-2xl border border-[#E2E5F2] bg-white p-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, family or role"
            className="w-full rounded-lg border border-[#CBD5E1] py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <p className="text-xs tabular-nums text-[#475569]">{filtered.length} accounts</p>
      </div>

      <AdminTable
        columns={['Member', 'Family', 'Approved', 'Role', 'Actions']}
        empty={filtered.length ? undefined : 'No members found.'}
        minWidth="900px"
      >
        {filtered.map((item) => {
          const isSelf = item.id === currentUser?.id;
          const canChangeRole = isSuperAdmin && !isSelf;
          return (
            <tr key={item.id}>
              <td className="px-4 py-3">
                <p className="font-medium text-[#0B102E]">{item.first_name} {item.last_name}</p>
                <p className="text-xs text-[#475569]">{item.email}</p>
              </td>
              <td className="px-4 py-3 text-[#475569]">{item.family_name || '—'}</td>
              <td className="px-4 py-3">
                <button
                  type="button"
                  disabled={busyId === item.id || isSelf}
                  onClick={() => void setApproval(item)}
                  className={`rounded-md border px-2 py-1 text-xs disabled:opacity-50 ${
                    item.is_approved ? 'border-[#BFE3CB] bg-[#F0FBF3] text-[#176B33]' : 'border-[#F1D2A8] bg-[#FFF8E8] text-[#8A5A00]'
                  }`}
                >
                  {item.is_approved ? 'Approved' : 'Pending'}
                </button>
              </td>
              <td className="px-4 py-3">
                <select
                  value={item.role}
                  disabled={!canChangeRole || busyId === item.id}
                  onChange={(e) => void setRole(item, e.target.value as UserRole)}
                  className="rounded-lg border border-[#CBD5E1] px-2 py-1 text-xs disabled:opacity-60"
                >
                  {ROLES.map((role) => (
                    <option key={role} value={role}>{role.replace('_', ' ')}</option>
                  ))}
                </select>
              </td>
              <td className="px-4 py-3">
                <button
                  type="button"
                  disabled={isSelf || busyId === item.id}
                  onClick={() => void remove(item)}
                  className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline disabled:opacity-50"
                >
                  <Trash2 className="h-3 w-3" /> Remove
                </button>
              </td>
            </tr>
          );
        })}
      </AdminTable>
    </div>
  );
}
