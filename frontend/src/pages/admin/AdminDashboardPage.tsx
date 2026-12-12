import React, { useEffect, useState } from 'react';
import { attendanceService, type AttendanceRecordItem, type ServiceTypeItem } from '../../services/attendance.service';
import { api, unwrapList } from '../../services/api';
import { familyService } from '../../services/family.service';
import type { AttendanceSession, Family } from '../../types';
import { LoadingSkeleton, ErrorState } from '../../components/ui/StateViews';

type AdminUser = { id:number; full_name?:string; first_name?:string; last_name?:string; email:string; role:string; is_active?:boolean; is_approved:boolean | number; family_name?:string|null };
type AuditLog = { id:number; action:string; actor_name?:string; actor_email?:string; created_at:string };

export function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState<any>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [families, setFamilies] = useState<Family[]>([]);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [serviceTypes, setServiceTypes] = useState<ServiceTypeItem[]>([]);
  const [sessionRecords, setSessionRecords] = useState<AttendanceRecordItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<number | ''>('');
  const [sessionForm, setSessionForm] = useState({ title:'', service_type_id:'', session_date: new Date().toISOString().slice(0,10), expires_in_minutes:'60' });
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const [ov, us, fams, sess, types, logs] = await Promise.all([
        api.get('/dashboard/admin-overview/').then(r=>r.data),
        api.get('/auth/users/').then(r=>unwrapList<AdminUser>(r.data)),
        familyService.list(),
        attendanceService.listSessions(),
        attendanceService.listServiceTypes(),
        api.get('/auth/audit-logs/').then(r=>unwrapList<AuditLog>(r.data)).catch(()=>[] as AuditLog[]),
      ]);
      setOverview(ov); setUsers(us as AdminUser[]); setFamilies(fams); setSessions(sess); setServiceTypes(types as ServiceTypeItem[]); setAuditLogs(logs as AuditLog[]);
      if (sess[0]?.id) setSelectedSessionId((prev) => prev || sess[0].id);
    } catch (e:any) {
      setError(e?.response?.data?.detail || 'Unable to load admin dashboard.');
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);
  useEffect(() => { if (selectedSessionId) attendanceService.sessionRecords(Number(selectedSessionId)).then((d)=>setSessionRecords(d)).catch(()=>setSessionRecords([])); }, [selectedSessionId]);

  const createSession = async (e: React.FormEvent) => {
    e.preventDefault(); setNotice(null);
    try {
      await attendanceService.createSession({
        title: sessionForm.title,
        service_type_id: Number(sessionForm.service_type_id),
        session_date: sessionForm.session_date,
        expires_in_minutes: Number(sessionForm.expires_in_minutes || 60),
      });
      setNotice('Attendance session created.');
      setSessionForm({ ...sessionForm, title:'' });
      await load();
    } catch (err:any) { setNotice(err?.response?.data?.detail || 'Failed to create session.'); }
  };

  const setRole = async (userId:number, role:string) => { await api.post(`/auth/users/${userId}/assign-role/`, { role }); await load(); };
  const toggleApproval = async (userId:number, is_approved:boolean) => { await api.post(`/auth/users/${userId}/set-approval/`, { is_approved }); await load(); };

  if (loading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const stats = {
    total_members: overview?.total_members ?? 0,
    pending_users: users.filter((u) => !Boolean(u.is_approved)).length,
    upcoming_events: overview?.upcoming_events ?? 0,
    open_followups: overview?.open_followups ?? 0,
  };
  return (
    <div className="min-h-screen bg-[#F5F8FC] p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#2456A4]">Admin Console</p>
            <h1 className="font-display text-3xl font-extrabold text-[#17243A]">Dashboard</h1>
          </div>
          <a href="/dashboard" className="text-sm font-semibold text-[#123B78] hover:underline">Back to member portal</a>
        </div>
        {notice && <div className="rounded-lg border border-[#D7E3F3] bg-white px-4 py-3 text-sm text-[#17243A]">{notice}</div>}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[['Members', stats.total_members],['Pending Users', stats.pending_users],['Upcoming Events', stats.upcoming_events],['Open Follow-ups', stats.open_followups]].map(([label, value]) => (
            <div key={String(label)} className="rounded-xl border border-[#E3EAF3] bg-white p-4">
              <p className="text-xs font-semibold text-[#526075]">{label}</p>
              <p className="font-display text-2xl font-extrabold text-[#17243A] mt-2 tabular-nums">{String(value)}</p>
            </div>
          ))}
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          <section className="rounded-xl border border-[#E3EAF3] bg-white p-5">
            <h2 className="font-display text-lg font-bold text-[#17243A]">Create Attendance Session</h2>
            <form onSubmit={createSession} className="mt-4 grid gap-3">
              <input className="border border-[#D7E3F3] rounded-lg px-3 py-2 text-sm" placeholder="Session title" value={sessionForm.title} onChange={e=>setSessionForm({...sessionForm,title:e.target.value})} required />
              <select className="border border-[#D7E3F3] rounded-lg px-3 py-2 text-sm" value={sessionForm.service_type_id} onChange={e=>setSessionForm({...sessionForm,service_type_id:e.target.value})} required>
                <option value="">Select service type</option>
                {serviceTypes.map(st => <option key={st.id} value={st.id}>{st.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input type="date" className="border border-[#D7E3F3] rounded-lg px-3 py-2 text-sm" value={sessionForm.session_date} onChange={e=>setSessionForm({...sessionForm,session_date:e.target.value})} required />
                <input type="number" min={5} className="border border-[#D7E3F3] rounded-lg px-3 py-2 text-sm" placeholder="QR expiry (minutes)" value={sessionForm.expires_in_minutes} onChange={e=>setSessionForm({...sessionForm,expires_in_minutes:e.target.value})} />
              </div>
              <button className="bg-[#123B78] text-white rounded-lg px-4 py-2.5 text-sm font-semibold hover:bg-[#081D3A]">Create session</button>
            </form>
          </section>
          <section className="rounded-xl border border-[#E3EAF3] bg-white p-5">
            <h2 className="font-display text-lg font-bold text-[#17243A]">Attendance Records</h2>
            <select className="mt-4 w-full border border-[#D7E3F3] rounded-lg px-3 py-2 text-sm" value={selectedSessionId} onChange={e=>setSelectedSessionId(e.target.value ? Number(e.target.value) : '')}>
              <option value="">Select session</option>
              {sessions.map(s => <option key={s.id} value={s.id}>{s.title} ({s.session_date})</option>)}
            </select>
            <div className="mt-4 max-h-72 overflow-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-[#526075] border-b"><th className="py-2 pr-2">Member</th><th className="py-2 pr-2">Family</th><th className="py-2">Method</th></tr></thead>
                <tbody>
                  {sessionRecords.map(r => <tr key={r.id} className="border-b border-[#EEF3F8]"><td className="py-2 pr-2">{r.member_name}</td><td className="py-2 pr-2">{r.family_name || '-'}</td><td className="py-2 capitalize">{r.method.replace('_',' ')}</td></tr>)}
                  {sessionRecords.length===0 && <tr><td className="py-3 text-[#526075]" colSpan={3}>No records for this session.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </div>
        <section className="rounded-xl border border-[#E3EAF3] bg-white p-5">
          <h2 className="font-display text-lg font-bold text-[#17243A]">Users</h2>
          <div className="mt-4 overflow-auto">
            <table className="w-full text-sm min-w-[720px]">
              <thead><tr className="text-left text-[#526075] border-b"><th className="py-2 pr-2">Name</th><th className="py-2 pr-2">Email</th><th className="py-2 pr-2">Role</th><th className="py-2 pr-2">Approved</th><th className="py-2">Actions</th></tr></thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id} className="border-b border-[#EEF3F8]">
                    <td className="py-2 pr-2">{u.full_name || `${u.first_name || ''} ${u.last_name || ''}`.trim() || '-'}</td>
                    <td className="py-2 pr-2">{u.email}</td>
                    <td className="py-2 pr-2">{u.role}</td>
                    <td className="py-2 pr-2">{Boolean(u.is_approved) ? 'Yes':'No'}</td>
                    <td className="py-2 flex gap-2 flex-wrap">
                      <button onClick={()=>toggleApproval(u.id, !Boolean(u.is_approved))} className="px-2 py-1 rounded border border-[#D7E3F3] text-xs">{Boolean(u.is_approved)?'Unapprove':'Approve'}</button>
                      <button onClick={()=>setRole(u.id,'admin')} className="px-2 py-1 rounded border border-[#D7E3F3] text-xs">Make Admin</button>
                      <button onClick={()=>setRole(u.id,'member')} className="px-2 py-1 rounded border border-[#D7E3F3] text-xs">Make Member</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <div className="grid lg:grid-cols-2 gap-6">
          <section className="rounded-xl border border-[#E3EAF3] bg-white p-5">
            <h2 className="font-display text-lg font-bold text-[#17243A]">Families</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {families.map(f => <li key={f.id} className="flex justify-between border-b border-[#EEF3F8] py-2"><span>{f.name}</span><span className="text-[#526075] tabular-nums">{f.member_count ?? 0} members - {f.total_points ?? 0} pts</span></li>)}
            </ul>
          </section>
          <section className="rounded-xl border border-[#E3EAF3] bg-white p-5">
            <h2 className="font-display text-lg font-bold text-[#17243A]">Recent Audit Logs</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {auditLogs.slice(0,10).map(l => <li key={l.id} className="border-b border-[#EEF3F8] py-2"><span className="font-medium text-[#17243A]">{l.action}</span><div className="text-xs text-[#526075]">{l.actor_name || l.actor_email || 'System'} - {new Date(l.created_at).toLocaleString()}</div></li>)}
              {auditLogs.length===0 && <li className="text-[#526075]">No audit logs.</li>}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
