import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { StaggerGroup, StaggerItem } from '../../components/common/MotionPrimitives';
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
    <div className="bg-white text-[var(--color-ink)]">
      <section className="py-14 sm:py-16 bg-gradient-to-b from-[#ECEEFF] to-white border-b border-[var(--color-line-blue)]/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="section-kicker">Heritage &amp; Stewardship</p>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[var(--color-ink)] mt-2">
                Historical Leadership Archive
              </h1>
              <p className="text-base text-[var(--color-ink-muted)] mt-3 max-w-2xl leading-relaxed">
                Preserving the tenures of past Chaplains, Presidents, Vice Presidents, Secretaries, and Executive Officers of CYF AVMCC.
              </p>
            </div>
            <Link
              to="/chaplain"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] whitespace-nowrap"
            >
              View Current Chaplain
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap gap-2">
            {roles.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRoleFilter(r.key)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                  roleFilter === r.key
                    ? 'bg-[var(--color-primary)] text-white shadow-sm'
                    : 'bg-white border border-[var(--color-line)] text-[var(--color-ink-muted)] hover:border-[var(--color-line-blue)] hover:text-[var(--color-primary)]'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-18 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <LoadingSkeleton rows={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => load(roleFilter)} />
          ) : records.length === 0 ? (
            <EmptyState
              title="No Records in This Category"
              description="Administrators can add historical leadership tenures from the Admin Console."
            />
          ) : (
            <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {records.map((item) => (
                <StaggerItem key={item.id}>
                  <article className="surface-card-interactive h-full overflow-hidden flex flex-col">
                    <div className="aspect-[4/3] bg-[var(--color-primary-tint)] overflow-hidden">
                      <ImageWithFallback
                        src={item.portrait_url}
                        alt={item.full_name}
                        fallbackLabel={item.office_title}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div className="p-6 space-y-2 flex-1">
                      <div className="text-xs font-bold text-[var(--color-primary)] flex flex-wrap items-center gap-2">
                        <span>{item.office_title}</span>
                        {item.years_of_service && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums text-[var(--color-ink-subtle)]">
                              {item.years_of_service}
                            </span>
                          </>
                        )}
                      </div>
                      <h2 className="font-display text-xl font-bold text-[var(--color-ink)]">
                        {item.full_name}
                      </h2>
                      {item.description && (
                        <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </article>
                </StaggerItem>
              ))}
            </StaggerGroup>
          )}
        </div>
      </section>
    </div>
  );
}
