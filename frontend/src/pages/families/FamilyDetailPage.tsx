import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Users, Award } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { resolveFamilyImage, familySlotKey } from '../../utils/media';
import { useSiteImages } from '../../context/SiteImagesContext';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { familyService } from '../../services/family.service';
import { useAuth } from '../../context/AuthContext';
import type { AnnouncementItem, EventItem, Family } from '../../types';

interface FamilyDetailResponse extends Family {
  events: EventItem[];
  announcements: AnnouncementItem[];
  attendance_total: number;
  members: Array<{
    id: number;
    user_id: number;
    full_name: string;
    role: string;
    membership_status: string;
    department: string;
    points: number;
  }>;
}

export function FamilyDetailPage() {
  const { imageFor } = useSiteImages();
  const { slug } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState<FamilyDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    try {
      setData(await familyService.detail(slug));
    } catch {
      setError('Unable to load this family space.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [slug, user?.id]);

  return (
    <PageTransition>
      <section className="pt-28 pb-12 bg-[#F5F8FC] border-b border-[#E3EAF3]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link to="/families" className="inline-flex items-center gap-2 text-xs font-semibold text-[#123B78] hover:underline mb-4">
            <ArrowLeft className="h-3.5 w-3.5" />
            All Families
          </Link>
          {loading ? (
            <LoadingSkeleton rows={2} />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : data ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center gap-2.5 text-xs font-semibold text-[#526075]">
                  <span
                    className="inline-block h-3 w-3 rounded-full"
                    style={{ backgroundColor: data.color_hex }}
                    aria-hidden="true"
                  />
                  <span>{data.color_name} Family</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{data.member_count} members</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{data.total_points} points</span>
                </div>
                <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[#17243A]">{data.name}</h1>
                <p className="text-base text-[#526075] leading-relaxed">{data.description}</p>
                <p className="text-sm italic text-[#123B78] font-medium">“{data.motto}”</p>
                {data.leader_name && (
                  <p className="text-sm text-[#17243A]">
                    <span className="text-[#526075]">Family Leader:</span> <span className="font-semibold">{data.leader_name}</span>
                  </p>
                )}
              </div>
              <div className="lg:col-span-5">
                <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E3EAF3]">
                  <ImageWithFallback
                    src={resolveFamilyImage(data.banner_image) || imageFor(familySlotKey(data.slug))}
                    alt={data.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {data && (
        <section className="py-16 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
            {/* Key Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="rounded-xl border border-[#E3EAF3] p-6 bg-[#F5F8FC]">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#526075]">
                  <Users className="h-4 w-4 text-[#123B78]" />
                  <span>Registered Members</span>
                </div>
                <p className="font-display text-3xl font-extrabold text-[#17243A] mt-2 tabular-nums">{data.member_count}</p>
              </div>
              <div className="rounded-xl border border-[#E3EAF3] p-6 bg-[#F5F8FC]">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#526075]">
                  <Calendar className="h-4 w-4 text-[#123B78]" />
                  <span>Recorded Attendances</span>
                </div>
                <p className="font-display text-3xl font-extrabold text-[#17243A] mt-2 tabular-nums">{data.attendance_total}</p>
              </div>
              <div className="rounded-xl border border-[#E3EAF3] p-6 bg-[#F5F8FC]">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#526075]">
                  <Award className="h-4 w-4 text-[#123B78]" />
                  <span>Family Points</span>
                </div>
                <p className="font-display text-3xl font-extrabold text-[#17243A] mt-2 tabular-nums">{data.total_points}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
              {/* Family Events */}
              <div className="space-y-4">
                <h2 className="font-display text-2xl font-bold text-[#17243A]">Family Events</h2>
                {data.events.length === 0 ? (
                  <EmptyState
                    title="No Family-Specific Events"
                    description="Check the main CYF Events calendar for fellowship-wide gatherings."
                  />
                ) : (
                  <div className="divide-y divide-[#E3EAF3] border-y border-[#E3EAF3]">
                    {data.events.map((ev) => (
                      <div key={ev.id} className="py-4 flex items-center justify-between gap-4">
                        <div>
                          <p className="font-semibold text-[#17243A]">{ev.title}</p>
                          <p className="text-xs text-[#526075] mt-0.5">
                            {new Date(ev.start_at).toLocaleDateString()} · {ev.venue}
                          </p>
                        </div>
                        <Link to={`/events/${ev.slug}`} className="text-xs font-bold text-[#123B78]">
                          View
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Family Announcements */}
              <div className="space-y-4">
                <h2 className="font-display text-2xl font-bold text-[#17243A]">Family Announcements</h2>
                {data.announcements.length === 0 ? (
                  <EmptyState
                    title="No Family Notices"
                    description="General announcements appear on the main Announcements board."
                  />
                ) : (
                  <div className="divide-y divide-[#E3EAF3] border-y border-[#E3EAF3]">
                    {data.announcements.map((a) => (
                      <div key={a.id} className="py-4">
                        <p className="font-semibold text-[#17243A]">{a.title}</p>
                        <p className="text-sm text-[#526075] mt-1">{a.summary}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Family Member Roster (Protected: Only visible to signed-in members) */}
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#17243A]">Family Member Roster</h2>
              {!user ? (
                <div className="rounded-xl border border-[#E3EAF3] bg-[#F5F8FC] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-[#17243A]">Member Privacy Protected</p>
                    <p className="text-sm text-[#526075]">Sign in as an approved CYF member to view the family member roster.</p>
                  </div>
                  <Link to="/login" className="px-4 py-2 rounded-lg bg-[#123B78] text-white text-sm font-semibold whitespace-nowrap">
                    Sign In
                  </Link>
                </div>
              ) : data.members.length === 0 ? (
                <EmptyState title="No Assigned Members Yet" description="Members who select this family during registration will appear here." />
              ) : (
                <div className="rounded-xl border border-[#E3EAF3] overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F5F8FC] border-b border-[#E3EAF3] text-xs uppercase text-[#526075]">
                      <tr>
                        <th className="px-4 py-3">Member</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Department</th>
                        <th className="px-4 py-3 text-right">Points</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3EAF3]">
                      {data.members.map((m) => (
                        <tr key={m.id}>
                          <td className="px-4 py-3 font-medium text-[#17243A]">{m.full_name}</td>
                          <td className="px-4 py-3 text-[#526075] capitalize">{m.membership_status.replace('_', ' ')}</td>
                          <td className="px-4 py-3 text-[#526075]">{m.department || 'General'}</td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#123B78]">{m.points}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </PageTransition>
  );
}
