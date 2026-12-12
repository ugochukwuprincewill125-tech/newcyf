import React, { useEffect, useMemo, useState } from 'react';
import { Search, ShieldCheck, UserCheck, UserX } from 'lucide-react';
import { api, extractApiError, unwrapList } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';

type AdminUser = {
  id: number;
  full_name?: string;
  first_name?: string;
  last_name?: string;
  email: string;
  role: string;
  is_active?: boolean;
  is_approved: boolean | number;
  family_name?: string | null;
};

export function AdminMembersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/auth/users/');
      setUsers(unwrapList<AdminUser>(data));
    } catch (err) {
      setError(extractApiError(err, 'Unable to load members.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return users;
    return users.filter((user) =>
      [user.full_name, user.first_name, user.last_name, user.email, user.family_name, user.role]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
  }, [users, query]);

  const setRole = async (userId: number, role: string) => {
    setBusyId(userId);
    try {
      await api.post(`/auth/users/${userId}/assign-role/`, { role });
      showToast(`Role changed to ${role.replace('_', ' ')}.`, 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to change the role.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const toggleApproval = async (userId: number, is_approved: boolean) => {
    setBusyId(userId);
    try {
      await api.post(`/auth/users/${userId}/set-approval/`, { is_approved });
      showToast(is_approved ? 'Member approved.' : 'Member approval removed.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to change approval.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#2456A4]">Admin</p>
        <h1 className="font-display text-2xl font-extrabold text-[#17243A]">Members</h1>
        <p className="text-sm text-[#526075] mt-1">Approve accounts and change member roles.</p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-[#E3EAF3] bg-white p-4">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[#526075] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email or family"
            className="w-full rounded-lg border border-[#D7E3F3] pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <p className="text-xs text-[#526075] tabular-nums">
          {filtered.length} of {users.length} members
        </p>
      </div>

      <div className="rounded-xl border border-[#E3EAF3] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[820px]">
            <thead className="bg-[#F5F8FC] text-[11px] uppercase text-[#526075] border-b border-[#E3EAF3]">
              <tr>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Family</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Approved</th>
                <th className="py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3F8]">
              {filtered.map((user) => {
                const approved = Boolean(user.is_approved);
                const name =
                  user.full_name || `${user.first_name || ''} ${user.last_name || ''}`.trim() || '-';
                return (
                  <tr key={user.id}>
                    <td className="py-3 px-4 font-medium text-[#17243A]">{name}</td>
                    <td className="py-3 px-4 text-[#526075]">{user.email}</td>
                    <td className="py-3 px-4 text-[#526075]">{user.family_name || '-'}</td>
                    <td className="py-3 px-4">
                      <span className="rounded-full bg-[#EAF1FB] px-2 py-0.5 text-[11px] font-semibold capitalize text-[#123B78]">
                        {user.role.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          approved ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {approved ? 'Approved' : 'Pending'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyId === user.id}
                          onClick={() => toggleApproval(user.id, !approved)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#D7E3F3] px-2 py-1 text-xs font-semibold text-[#17243A] hover:bg-[#F5F8FC] disabled:opacity-50"
                        >
                          {approved ? <UserX className="h-3 w-3" /> : <UserCheck className="h-3 w-3" />}
                          {approved ? 'Unapprove' : 'Approve'}
                        </button>
                        {user.role !== 'admin' && user.role !== 'super_admin' ? (
                          <button
                            type="button"
                            disabled={busyId === user.id}
                            onClick={() => setRole(user.id, 'admin')}
                            className="inline-flex items-center gap-1 rounded-md border border-[#D7E3F3] px-2 py-1 text-xs font-semibold text-[#17243A] hover:bg-[#F5F8FC] disabled:opacity-50"
                          >
                            <ShieldCheck className="h-3 w-3" /> Make admin
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === user.id}
                            onClick={() => setRole(user.id, 'member')}
                            className="rounded-md border border-[#D7E3F3] px-2 py-1 text-xs font-semibold text-[#17243A] hover:bg-[#F5F8FC] disabled:opacity-50"
                          >
                            Make member
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 px-4 text-center text-sm text-[#526075]">
                    No members match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
