import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { contentService } from '../../services/content.service';
import type { HistoricalLeader } from '../../types';

export function LeadershipArchivePage() {
  const [records, setRecords] = useState<HistoricalLeader[]>([]);
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (role: string) => {
    setLoading(true);
    setError(null);
    try {
      setRecords(await contentService.listLeadershipArchive(role === 'all' ? undefined : role, false));
    } catch {
      setError('Unable to load leadership archive.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(roleFilter);
  }, [roleFilter]);

  const roles = [
    { key: 'all', label: 'All Offices' },
    { key: 'chaplain', label: 'Past Chaplains' },
    { key: 'president', label: 'Past Presidents' },
    { key: 'vice_president', label: 'Past Vice Presidents' },
    { key: 'secretary', label: 'Past Secretaries' },
    { key: 'executive', label: 'Past Executives' },
  ];

  return (
    <PageTransition>
      <section className="pt-28 pb-12 bg-[#F5F8FC] border-b border-[#E3EAF3]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#2456A4]">Heritage & Stewardship</p>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[#17243A] mt-2">
                Historical Leadership Archive
              </h1>
              <p className="text-base text-[#526075] mt-3 max-w-2xl">
                Preserving the tenures of past Chaplains, Presidents, Vice Presidents, Secretaries, and Executive Officers of CYF AVMCC.
              </p>
            </div>
            <Link to="/chaplain" className="text-sm font-bold text-[#123B78] hover:underline whitespace-nowrap">
              View Current Chaplain
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap gap-2">
            {roles.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRoleFilter(r.key)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  roleFilter === r.key
                    ? 'bg-[#123B78] text-white'
                    : 'bg-white border border-[#E3EAF3] text-[#526075] hover:text-[#123B78]'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <LoadingSkeleton rows={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => load(roleFilter)} />
          ) : records.length === 0 ? (
            <EmptyState title="No Records in This Category" description="Administrators can add historical leadership tenures from the Admin Console." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {records.map((item) => (
                <article key={item.id} className="rounded-xl border border-[#E3EAF3] bg-white overflow-hidden flex flex-col">
                  <div className="aspect-[4/3] bg-[#F5F8FC] overflow-hidden">
                    <ImageWithFallback
                      src={item.portrait_url}
                      alt={item.full_name}
                      fallbackLabel={item.office_title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 space-y-2 flex-1">
                    <div className="text-xs font-semibold text-[#2456A4] flex items-center gap-2">
                      <span>{item.office_title}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{item.years_of_service}</span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-[#17243A]">{item.full_name}</h2>
                    <p className="text-sm text-[#526075] leading-relaxed">{item.description}</p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}
