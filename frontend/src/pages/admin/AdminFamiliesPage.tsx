import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { familyService } from '../../services/family.service';
import { extractApiError } from '../../services/api';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import type { Family } from '../../types';

export function AdminFamiliesPage() {
  const [families, setFamilies] = useState<Family[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const totalMembers = families.reduce((sum, family) => sum + (family.member_count || 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#2456A4]">Admin</p>
          <h1 className="font-display text-2xl font-extrabold text-[#17243A]">Families</h1>
          <p className="text-sm text-[#526075] mt-1">
            {families.length} families · {totalMembers} members in total.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-[#D7E3F3] bg-white px-3 py-2 text-xs font-semibold text-[#17243A] hover:bg-[#F5F8FC]"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {families.length === 0 ? (
        <div className="rounded-xl border border-[#E3EAF3] bg-white px-6 py-12 text-center text-sm text-[#526075]">
          No families have been created yet.
        </div>
      ) : (
        <div className="rounded-xl border border-[#E3EAF3] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[620px]">
              <thead className="bg-[#F5F8FC] text-[11px] uppercase text-[#526075] border-b border-[#E3EAF3]">
                <tr>
                  <th className="py-3 px-4">Family</th>
                  <th className="py-3 px-4">Leader</th>
                  <th className="py-3 px-4">Members</th>
                  <th className="py-3 px-4">Points</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F8]">
                {families.map((family) => (
                  <tr key={family.id}>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3 w-3 rounded-full shrink-0"
                          style={{ backgroundColor: family.color_hex || '#123B78' }}
                          aria-hidden="true"
                        />
                        <span className="font-medium text-[#17243A]">{family.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#526075]">{family.leader_name || '-'}</td>
                    <td className="py-3 px-4 tabular-nums text-[#526075]">{family.member_count ?? 0}</td>
                    <td className="py-3 px-4 tabular-nums text-[#526075]">{family.total_points ?? 0}</td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/families/${family.slug}`}
                        className="text-xs font-semibold text-[#123B78] hover:underline"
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
    </div>
  );
}
