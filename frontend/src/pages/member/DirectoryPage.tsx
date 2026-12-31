import React, { useEffect, useState } from 'react';
import { Search, Shield } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { memberService } from '../../services/member.service';
import { familyService } from '../../services/family.service';
import { extractApiError } from '../../services/api';
import type { Family, MemberDirectoryEntry } from '../../types';

export function DirectoryPage() {
  const [members, setMembers] = useState<MemberDirectoryEntry[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [family, setFamily] = useState('');
  const [status, setStatus] = useState('');
  const [families, setFamilies] = useState<Family[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    familyService.list().then(setFamilies).catch(() => setFamilies([]));
  }, []);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await memberService.listDirectory({
        search: search || undefined,
        family: family || undefined,
        status: status || undefined,
        page,
        page_size: 20,
      });
      setMembers(res.results);
      setCount(res.count);
      setTotalPages(res.total_pages);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load member directory.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [page, family, status]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    load();
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B102E] tracking-tight">Member Directory</h1>
            <p className="text-sm text-slate-600 mt-1 tabular-nums">
              {count} fellowship members · Private contact fields are protected on the server
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-[var(--family-muted,#0012D8)] font-semibold">
            <Shield className="h-4 w-4" />
            <span>Role-based contact privacy active</span>
          </div>
        </div>

        {/* Filters */}
        <form onSubmit={handleSearch} className="rounded-2xl border border-[#E2E5F2] bg-white p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 shadow-[0_6px_20px_-14px_rgba(11,16,46,0.12)]">
          <div className="relative sm:col-span-2">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              placeholder="Search name or department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#CBD5E1] text-sm focus:border-[#0012D8] focus:outline-none focus:ring-2 focus:ring-[#0012D8]/15"
            />
          </div>
          <select
            value={family}
            onChange={(e) => {
              setFamily(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by family"
            className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0012D8] focus:outline-none focus:ring-2 focus:ring-[#0012D8]/15"
          >
            <option value="">All Families</option>
            {families.map((f) => (
              <option key={f.slug} value={f.slug}>{f.name}</option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
            className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0012D8] focus:outline-none focus:ring-2 focus:ring-[#0012D8]/15"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="new_convert">New Convert</option>
            <option value="first_timer">First Timer</option>
            <option value="alumni">Alumni</option>
          </select>
        </form>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : members.length === 0 ? (
          <EmptyState title="No Members Found" description="Try adjusting your search or family filter." />
        ) : (
          <div className="rounded-2xl border border-[#E2E5F2] bg-white overflow-x-auto shadow-[0_6px_20px_-14px_rgba(11,16,46,0.12)]">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--family-soft,#F6F7FF)] border-b border-[#E2E5F2] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Member</th>
                  <th className="px-4 py-3.5">Family</th>
                  <th className="px-4 py-3.5">Department</th>
                  <th className="px-4 py-3.5">Contact (Authorized)</th>
                  <th className="px-4 py-3.5 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF8]">
                {members.map((m) => (
                  <tr key={m.id} className="hover:bg-[#F6F7FF] transition-colors">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#0B102E]">{m.full_name}</p>
                      <p className="text-xs text-slate-500 capitalize">{m.membership_status.replace('_', ' ')}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      {m.family_name ? (
                        <span className="inline-flex items-center gap-2 text-xs font-medium text-[#0B102E]">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: m.family_color || '#0012D8' }}
                            aria-hidden="true"
                          />
                          {m.family_name}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{m.department || 'General'}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {m.email || m.phone ? (
                        <div>
                          {m.email && <p>{m.email}</p>}
                          {m.phone && <p className="font-mono tabular-nums">{m.phone}</p>}
                        </div>
                      ) : (
                        <span>Private</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums font-semibold text-[var(--family-muted,#0012D8)]">{m.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3.5 py-2 rounded-lg border border-[#E3EAF3] bg-white disabled:opacity-50"
            >
              Previous
            </button>
            <span className="text-[#526075] tabular-nums">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3.5 py-2 rounded-lg border border-[#E3EAF3] bg-white disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </PageTransition>
  );
}

