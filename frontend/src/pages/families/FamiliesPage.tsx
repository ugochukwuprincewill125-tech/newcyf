import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Trophy, Users } from 'lucide-react';
import { InteractiveCard, StaggerGroup, StaggerItem } from '../../components/common/MotionPrimitives';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { familySlotKey, RESPONSIVE_SIZES } from '../../utils/media';
import { useSiteImages } from '../../context/SiteImagesContext';
import { getFamilyPresetBySlug } from '../../theme/familyTheme';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { familyService } from '../../services/family.service';
import type { Family } from '../../types';

export function FamiliesPage() {
  const { rawImageFor } = useSiteImages();
  const [families, setFamilies] = useState<Family[]>([]);
  const [leaderboard, setLeaderboard] = useState<Family[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await familyService.list();
      setFamilies(list);
      setLeaderboard(
        [...list].sort(
          (a, b) =>
            (Number(b.total_points) || 0) - (Number(a.total_points) || 0) ||
            (Number(b.member_count) || 0) - (Number(a.member_count) || 0)
        )
      );
    } catch {
      setError('Unable to load CYF families.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="bg-white text-[var(--color-ink)]">
      <section className="py-14 sm:py-18 bg-gradient-to-b from-[#ECEEFF] to-white border-b border-[var(--color-line-blue)]/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="section-kicker">Fellowship Structure</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[var(--color-ink)] mt-2 max-w-3xl leading-[1.08]">
            Four families. One fellowship in Christ.
          </h1>
          <p className="text-base sm:text-lg text-[var(--color-ink-muted)] mt-4 max-w-2xl leading-relaxed">
            Every member of CYF AVMCC belongs to one of four vibrant families—Agape, Lord&rsquo;s Favour, Triumphant, or Faith—where discipleship, care, and friendly fellowship flourish.
          </p>
        </div>
      </section>

      <section className="py-14 sm:py-20 bg-[#F6F7FF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          {loading ? (
            <LoadingSkeleton rows={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : families.length === 0 ? (
            <EmptyState
              title="No families published yet"
              description="Our four fellowship families will appear here once configured."
            />
          ) : (
            <>
              <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 gap-7">
                {families.map((fam) => {
                  const preset = getFamilyPresetBySlug(fam.slug);
                  const accent = preset.key !== 'default' ? preset.color : fam.color_hex || '#0012D8';
                  const accentSoft = preset.key !== 'default' ? preset.soft : '#ECEEFF';
                  const accentText = preset.key !== 'default' ? preset.mutedText : '#0012D8';
                  return (
                    <StaggerItem key={fam.id}>
                      <InteractiveCard className="group h-full rounded-2xl border border-[var(--color-line)] bg-white overflow-hidden flex flex-col shadow-[0_1px_3px_rgba(11,16,46,0.04),0_12px_30px_-20px_rgba(11,16,46,0.14)] hover:shadow-[0_20px_42px_-20px_rgba(11,16,46,0.22)] transition-shadow">
                        <div className="h-1.5 w-full" style={{ backgroundColor: accent }} aria-hidden="true" />
                        <Link
                          to={`/families/${fam.slug}`}
                          className="aspect-[16/9] overflow-hidden relative block"
                          style={{ backgroundColor: accentSoft }}
                          aria-label={`Open ${fam.name} page`}
                        >
                          <ImageWithFallback
                            src={rawImageFor(familySlotKey(fam.slug)) || fam.banner_image}
                            alt={fam.name}
                            className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                            widths={[400, 720, 960]}
                            sizes={RESPONSIVE_SIZES.familyPageCard}
                            defaultWidth={720}
                            fallbackLabel={fam.name}
                          />
                        </Link>
                        <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between space-y-5">
                          <div>
                            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[var(--color-ink-muted)]">
                              <span className="inline-flex items-center gap-1.5" style={{ color: accentText }}>
                                <span
                                  className="inline-block h-2.5 w-2.5 rounded-full"
                                  style={{ backgroundColor: accent }}
                                  aria-hidden="true"
                                />
                                {fam.color_name}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Users className="h-3.5 w-3.5" style={{ color: accentText }} />
                                <span className="tabular-nums">{fam.member_count}</span> members
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Trophy className="h-3.5 w-3.5" style={{ color: accentText }} />
                                <span className="tabular-nums">{fam.total_points}</span> pts
                              </span>
                            </div>
                            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--color-ink)] mt-3">
                              <Link
                                to={`/families/${fam.slug}`}
                                className="hover:text-[var(--color-primary)] transition-colors"
                              >
                                {fam.name}
                              </Link>
                            </h2>
                            <p className="text-sm text-[var(--color-ink-muted)] mt-2.5 leading-relaxed">
                              {fam.description}
                            </p>
                            {fam.leader_name && (
                              <p className="text-xs font-semibold mt-4" style={{ color: accentText }}>
                                Family Leader:{' '}
                                <span className="text-[var(--color-ink)]">{fam.leader_name}</span>
                              </p>
                            )}
                          </div>
                          <div className="pt-4 border-t border-[var(--color-line)] flex items-center justify-between gap-4">
                            <span className="text-xs sm:text-sm italic text-[var(--color-ink-subtle)] line-clamp-1">
                              &ldquo;{fam.motto}&rdquo;
                            </span>
                            <Link
                              to={`/families/${fam.slug}`}
                              className="inline-flex items-center gap-1.5 text-sm font-bold whitespace-nowrap group/link"
                              style={{ color: accentText }}
                            >
                              Open Space
                              <ArrowRight className="h-4 w-4 transition-transform group-hover/link:translate-x-0.5" />
                            </Link>
                          </div>
                        </div>
                      </InteractiveCard>
                    </StaggerItem>
                  );
                })}
              </StaggerGroup>

              <div className="surface-card p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-6">
                  <div className="h-11 w-11 rounded-2xl bg-[var(--color-primary-tint)] flex items-center justify-center">
                    <Trophy className="h-5 w-5 text-[var(--color-primary)]" />
                  </div>
                  <div>
                    <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
                      Family Standings &amp; Participation
                    </h2>
                    <p className="text-sm text-[var(--color-ink-muted)]">
                      A friendly snapshot of participation across our four families.
                    </p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[var(--color-line)] text-xs uppercase tracking-wider text-[var(--color-ink-subtle)]">
                        <th className="py-3 pr-4 font-bold">Rank</th>
                        <th className="py-3 pr-4 font-bold">Family</th>
                        <th className="py-3 pr-4 text-right font-bold">Members</th>
                        <th className="py-3 text-right font-bold">Total Points</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-line)]">
                      {leaderboard.map((row, idx) => {
                        const preset = getFamilyPresetBySlug(row.slug);
                        const accent = preset.key !== 'default' ? preset.color : row.color_hex || '#0012D8';
                        return (
                          <tr key={row.id} className="hover:bg-[var(--color-primary-tint)]/45 transition-colors">
                            <td className="py-4 pr-4 font-mono tabular-nums font-bold text-[var(--color-primary)]">
                              #{idx + 1}
                            </td>
                            <td className="py-4 pr-4 font-semibold text-[var(--color-ink)]">
                              <Link
                                to={`/families/${row.slug}`}
                                className="inline-flex items-center gap-3 hover:text-[var(--color-primary)] transition-colors"
                              >
                                <span
                                  className="inline-block h-3 w-3 rounded-full shrink-0"
                                  style={{ backgroundColor: accent }}
                                  aria-hidden="true"
                                />
                                <span>{row.name}</span>
                                <span className="text-xs font-medium text-[var(--color-ink-subtle)]">
                                  ({row.color_name})
                                </span>
                              </Link>
                            </td>
                            <td className="py-4 pr-4 text-right font-mono tabular-nums text-[var(--color-ink-muted)]">
                              {row.member_count}
                            </td>
                            <td className="py-4 text-right font-mono tabular-nums font-bold text-[var(--color-ink)]">
                              {row.total_points}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
