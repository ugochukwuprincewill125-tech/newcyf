import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Trophy } from 'lucide-react';
import { InteractiveCard, PageTransition } from '../../components/common/MotionPrimitives';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { familyService } from '../../services/family.service';
import type { Family } from '../../types';

export function FamiliesPage() {
  const [families, setFamilies] = useState<Family[]>([]);
  const [leaderboard, setLeaderboard] = useState<Family[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [list, lb] = await Promise.all([familyService.list(), familyService.leaderboard()]);
      setFamilies(list);
      setLeaderboard(lb);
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
    <PageTransition>
      <section className="pt-28 pb-12 bg-[#F5F8FC] border-b border-[#E3EAF3]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#2456A4]">Fellowship Structure</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[#17243A] mt-2">
            Our Four Families
          </h1>
          <p className="text-base text-[#526075] mt-3 max-w-2xl">
            Every member of CYF AVMCC belongs to one of four vibrant families—Agape, God’s Favor, Faith, or Jesus—where discipleship, care, and friendly fellowship flourish.
          </p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          {loading ? (
            <LoadingSkeleton rows={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {families.map((fam) => (
                  <InteractiveCard
                    key={fam.id}
                    className="rounded-xl border border-[#E3EAF3] bg-white overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[16/9] overflow-hidden bg-[#EAF1FB]">
                      <ImageWithFallback
                        src={fam.banner_image}
                        alt={fam.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-7 flex-1 flex flex-col justify-between space-y-5">
                      <div>
                        <div className="flex items-center gap-2.5 text-xs font-semibold text-[#526075]">
                          <span
                            className="inline-block h-3 w-3 rounded-full"
                            style={{ backgroundColor: fam.color_hex }}
                            aria-hidden="true"
                          />
                          <span>{fam.color_name} Family</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{fam.member_count} members</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{fam.total_points} pts</span>
                        </div>
                        <h2 className="font-display text-2xl font-bold text-[#17243A] mt-2">{fam.name}</h2>
                        <p className="text-sm text-[#526075] mt-2 leading-relaxed">{fam.description}</p>
                        {fam.leader_name && (
                          <p className="text-xs text-[#123B78] font-medium mt-3">
                            Family Leader: {fam.leader_name}
                          </p>
                        )}
                      </div>
                      <div className="pt-4 border-t border-[#E3EAF3] flex items-center justify-between">
                        <span className="text-xs italic text-[#526075] line-clamp-1">{fam.motto}</span>
                        <Link
                          to={`/families/${fam.slug}`}
                          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#123B78] hover:text-[#2456A4] whitespace-nowrap ml-3"
                        >
                          Open Family Space
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </div>
                  </InteractiveCard>
                ))}
              </div>

              <div className="rounded-xl border border-[#E3EAF3] bg-[#F5F8FC] p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-6">
                  <Trophy className="h-5 w-5 text-[#123B78]" />
                  <h2 className="font-display text-2xl font-bold text-[#17243A]">Family Standings & Participation</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E3EAF3] text-xs uppercase tracking-wider text-[#526075]">
                        <th className="py-3 pr-4">Rank</th>
                        <th className="py-3 pr-4">Family</th>
                        <th className="py-3 pr-4 text-right">Members</th>
                        <th className="py-3 text-right">Total Points</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3EAF3]">
                      {leaderboard.map((row, idx) => (
                        <tr key={row.id}>
                          <td className="py-3.5 pr-4 font-mono tabular-nums font-semibold text-[#123B78]">#{idx + 1}</td>
                          <td className="py-3.5 pr-4 font-semibold text-[#17243A]">
                            <Link to={`/families/${row.slug}`} className="inline-flex items-center gap-2.5 hover:text-[#123B78]">
                              <span
                                className="inline-block h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: row.color_hex }}
                                aria-hidden="true"
                              />
                              <span>{row.name}</span>
                            </Link>
                          </td>
                          <td className="py-3.5 pr-4 text-right font-mono tabular-nums text-[#526075]">{row.member_count}</td>
                          <td className="py-3.5 text-right font-mono tabular-nums font-bold text-[#17243A]">{row.total_points}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </PageTransition>
  );
}
