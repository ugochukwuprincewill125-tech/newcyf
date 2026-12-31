import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { api, extractApiError, unwrapList } from '../../services/api';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';

type AuditLog = {
  id: number;
  actor_email?: string | null;
  action: string;
  target_model?: string;
  target_id?: string | number | null;
  metadata?: Record<string, unknown> | null;
  created_at: string;
};

export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/auth/audit-logs/');
      setLogs(unwrapList<AuditLog>(data));
    } catch (err) {
      setError(extractApiError(err, 'Unable to load audit logs.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return logs;
    return logs.filter((log) =>
      [log.action, log.actor_email, log.target_model, log.target_id]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
  }, [logs, query]);

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#0012D8]">Admin</p>
          <h1 className="font-display text-2xl font-extrabold text-[#0B102E]">Audit Log</h1>
          <p className="text-sm text-[#475569] mt-1">A record of important actions in the system.</p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0B102E] hover:bg-[#F6F7FF]"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      <div className="flex items-center gap-3 rounded-2xl border border-[#E2E5F2] bg-white p-4">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[#475569] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search action, actor or model"
            className="w-full rounded-lg border border-[#CBD5E1] pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <p className="text-xs text-[#475569] tabular-nums">{filtered.length} entries</p>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E5F2] bg-white px-6 py-12 text-center text-sm text-[#475569]">
          No audit log entries found.
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E2E5F2] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[680px]">
              <thead className="bg-[#F6F7FF] text-[11px] uppercase text-[#475569] border-b border-[#E2E5F2]">
                <tr>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF8]">
                {filtered.map((log) => (
                  <tr key={log.id}>
                    <td className="py-3 px-4 font-medium text-[#0B102E]">{log.action}</td>
                    <td className="py-3 px-4 text-[#475569]">{log.actor_email || 'System'}</td>
                    <td className="py-3 px-4 text-[#475569]">
                      {log.target_model ? `${log.target_model}${log.target_id ? ` #${log.target_id}` : ''}` : '-'}
                    </td>
                    <td className="py-3 px-4 text-xs tabular-nums text-[#475569]">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
