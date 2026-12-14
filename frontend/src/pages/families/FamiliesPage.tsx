import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Trophy, Users } from 'lucide-react';
import { InteractiveCard, PageTransition } from '../../components/common/MotionPrimitives';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { resolveFamilyImage, familySlotKey } from '../../utils/media';
import { useSiteImages } from '../../context/SiteImagesContext';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { familyService } from '../../services/family.service';
import type { Family } from '../../types';

export function FamiliesPage() {
  const { imageFor } = useSiteImages();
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

  useEffect(() => { load(); }, []);

  return (
    <PageTransition>
      <section className="pt-32 pb-16 bg-[#081D3A] text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, #3976D5 0, transparent 35%), radial-gradient(circle at 80% 30%, #FFFFFF 0, transparent 25%)' }} />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative">
          <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#CFE0F8]">Fellowship Structure</p>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-normal text-white mt-3 max-w-3xl leading-tight">
            Four families. One fellowship in Christ.
          </h1>
          <p className="text-base sm:text-lg text-[#D8E6FA] mt-5 max-w-2xl leading-relaxed">
            Every member of CYF AVMCC belongs to one of four vibrant families—Agape, God’s Favor, Faith, or Jesus—where discipleship, care, and friendly fellowship flourish.
          </p>
        </div>
      </section>

      <section className="py-16 sm:py-20 bg-[#F7F9FC]">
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
                    className="group rounded-2xl border bg-white overflow-hidden flex flex-col shadow-[0_1px_2px_rgba(8,29,58,0.04)] hover:shadow-[0_12px_28px_rgba(8,29,58,0.10)] transition-shadow"
                    style={{ borderColor: `${fam.color_hex}33` }}
                  >
                    <div className="aspect-[16/9] overflow-hidden bg-[#EAF1FB] relative">
                      <ImageWithFallback
                        src={resolveFamilyImage(fam.banner_image) || imageFor(familySlotKey(fam.slug))}
                        alt={fam.name}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#081D3A]/55 via-transparent to-transparent" />
                      <div className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-semibold bg-white/95 text-[#17243A] shadow-sm">
                        <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: fam.color_hex }} aria-hidden="true" />
                        <span>{fam.color_name} Family</span>
                      </div>
                    </div>
                    <div className="p-7 flex-1 flex flex-col justify-between space-y-5">
                      <div>
                        <div className="flex items-center gap-4 text-xs font-semibold text-[#526075]">
                          <span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5" style={{ color: fam.color_hex }} /> <span className="tabular-nums">{fam.member_count}</span> members</span>
                          <span className="inline-flex items-center gap-1.5"><Trophy className="h-3.5 w-3.5" style={{ color: fam.color_hex }} /> <span className="tabular-nums">{fam.total_points}</span> pts</span>
                        </div>
                        <h2 className="font-display text-3xl font-normal text-[#17243A] mt-3">{fam.name}</h2>
                        <p className="text-sm text-[#526075] mt-3 leading-relaxed">{fam.description}</p>
                        {fam.leader_name && (
                          <p className="text-xs font-medium mt-4" style={{ color: fam.color_hex }}>
                            Family Leader: <span className="text-[#17243A]">{fam.leader_name}</span>
                          </p>
                        )}
                      </div>
                      <div className="pt-5 border-t border-[#EDF1F6] flex items-center justify-between gap-4">
                        <span className="text-sm italic text-[#526075] line-clamp-1">“{fam.motto}”</span>
                        <Link
                          to={`/families/${fam.slug}`}
                          className="inline-flex items-center gap-2 text-sm font-bold whitespace-nowrap ml-3 group/link"
                          style={{ color: fam.color_hex }}
                        >
                          Open Family Space
                          <ArrowRight className="h-4 w-4 transition-transform group-hover/link:translate-x-0.5" />
                        </Link>
                      </div>
                    </div>
                    <div className="h-1.5 w-full" style={{ backgroundColor: fam.color_hex }} aria-hidden="true" />
                  </InteractiveCard>
                ))}
              </div>

              <div className="rounded-2xl border border-[#E3EAF3] bg-white p-6 sm:p-8 shadow-[0_1px_2px_rgba(8,29,58,0.04)]">
                <div className="flex items-center gap-3 mb-6">
                  <div className="h-10 w-10 rounded-xl bg-[#EAF1FB] flex items-center justify-center">
                    <Trophy className="h-5 w-5 text-[#123B78]" />
                  </div>
                  <div>
                    <h2 className="font-display text-2xl font-normal text-[#17243A]">Family Standings & Participation</h2>
                    <p className="text-sm text-[#526075]">A friendly snapshot of participation across our four families.</p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E3EAF3] text-xs uppercase tracking-wider text-[#526075]">
                        <th className="py-3 pr-4 font-semibold">Rank</th>
                        <th className="py-3 pr-4 font-semibold">Family</th>
                        <th className="py-3 pr-4 text-right font-semibold">Members</th>
                        <th className="py-3 text-right font-semibold">Total Points</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDF1F6]">
                      {leaderboard.map((row, idx) => (
                        <tr key={row.id} className="hover:bg-[#FAFCFF]">
                          <td className="py-4 pr-4 font-mono tabular-nums font-semibold text-[#123B78]">#{idx + 1}</td>
                          <td className="py-4 pr-4 font-semibold text-[#17243A]">
                            <Link to={`/families/${row.slug}`} className="inline-flex items-center gap-3 hover:text-[#123B78]">
                              <span className="inline-block h-3 w-3 rounded-full ring-2 ring-white shadow-sm" style={{ backgroundColor: row.color_hex }} aria-hidden="true" />
                              <span>{row.name}</span>
                              <span className="text-xs font-medium text-[#7A8798]">({row.color_name})</span>
                            </Link>
                          </td>
                          <td className="py-4 pr-4 text-right font-mono tabular-nums text-[#526075]">{row.member_count}</td>
                          <td className="py-4 text-right font-mono tabular-nums font-bold text-[#17243A]">{row.total_points}</td>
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
