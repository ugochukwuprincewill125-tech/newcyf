import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Award, Calendar, Users } from 'lucide-react';
import { AnimatedCounter, EditorialReveal } from '../../components/common/MotionPrimitives';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { familySlotKey, resolveFamilyImage } from '../../utils/media';
import { useSiteImages } from '../../context/SiteImagesContext';
import { getFamilyPresetBySlug } from '../../theme/familyTheme';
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

  const preset = getFamilyPresetBySlug(data?.slug || slug);
  const accent = preset.key !== 'default' ? preset.color : data?.color_hex || '#0012D8';
  const accentSoft = preset.key !== 'default' ? preset.soft : '#ECEEFF';
  const accentText = preset.key !== 'default' ? preset.mutedText : '#0012D8';

  return (
    <div className="bg-white text-[var(--color-ink)]">
      <section
        className="py-12 sm:py-16 border-b border-[var(--color-line)]"
        style={{ background: `linear-gradient(180deg, ${accentSoft} 0%, #FFFFFF 100%)` }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            to="/families"
            className="inline-flex items-center gap-2 text-xs font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] mb-5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Families
          </Link>
          {loading ? (
            <LoadingSkeleton rows={2} />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : data ? (
            <EditorialReveal className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold text-[var(--color-ink-muted)]">
                  <span
                    className="inline-block h-3 w-3 rounded-full"
                    style={{ backgroundColor: accent }}
                    aria-hidden="true"
                  />
                  <span style={{ color: accentText }}>{data.color_name}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{data.member_count} members</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{data.total_points} points</span>
                </div>
                <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[var(--color-ink)]">
                  {data.name}
                </h1>
                <p className="text-base text-[var(--color-ink-muted)] leading-relaxed">{data.description}</p>
                {data.motto && (
                  <p className="text-sm italic font-semibold" style={{ color: accentText }}>
                    &ldquo;{data.motto}&rdquo;
                  </p>
                )}
                {data.leader_name && (
                  <p className="text-sm text-[var(--color-ink)]">
                    <span className="text-[var(--color-ink-muted)]">Family Leader:</span>{' '}
                    <span className="font-bold">{data.leader_name}</span>
                  </p>
                )}
              </div>
              <div className="lg:col-span-5">
                <div className="aspect-[4/3] rounded-3xl overflow-hidden border border-[var(--color-line)] bg-white shadow-[0_20px_50px_-24px_rgba(11,16,46,0.2)]">
                  <ImageWithFallback
                    src={imageFor(familySlotKey(data.slug)) || resolveFamilyImage(data.banner_image)}
                    alt={data.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </div>
            </EditorialReveal>
          ) : null}
        </div>
      </section>

      {data && (
        <section className="py-14 sm:py-18 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
            {/* Key Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="surface-card p-6">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-ink-muted)]">
                  <Users className="h-4 w-4" style={{ color: accentText }} />
                  <span>Registered Members</span>
                </div>
                <p className="font-display text-3xl font-extrabold text-[var(--color-ink)] mt-2">
                  <AnimatedCounter value={data.member_count} />
                </p>
              </div>
              <div className="surface-card p-6">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-ink-muted)]">
                  <Calendar className="h-4 w-4" style={{ color: accentText }} />
                  <span>Recorded Attendances</span>
                </div>
                <p className="font-display text-3xl font-extrabold text-[var(--color-ink)] mt-2">
                  <AnimatedCounter value={data.attendance_total} />
                </p>
              </div>
              <div className="surface-card p-6">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-ink-muted)]">
                  <Award className="h-4 w-4" style={{ color: accentText }} />
                  <span>Family Points</span>
                </div>
                <p className="font-display text-3xl font-extrabold text-[var(--color-ink)] mt-2">
                  <AnimatedCounter value={data.total_points} />
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-4">
                <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
                  Family Events
                </h2>
                {data.events.length === 0 ? (
                  <EmptyState
                    title="No Family-Specific Events"
                    description="Check the main CYF Events calendar for fellowship-wide gatherings."
                    action={
                      <Link to="/events" className="btn-outline px-4 py-2 text-xs">
                        View Events Calendar
                      </Link>
                    }
                  />
                ) : (
                  <div className="space-y-3">
                    {data.events.map((ev) => (
                      <Link
                        key={ev.id}
                        to={`/events/${ev.slug}`}
                        className="surface-card-interactive p-5 flex items-center justify-between gap-4"
                      >
                        <div>
                          <p className="font-bold text-[var(--color-ink)]">{ev.title}</p>
                          <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                            {new Date(ev.start_at).toLocaleDateString()} · {ev.venue}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-[var(--color-primary)] shrink-0">View</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
                  Family Announcements
                </h2>
                {data.announcements.length === 0 ? (
                  <EmptyState
                    title="No Family Notices"
                    description="General announcements appear on the main Announcements board."
                  />
                ) : (
                  <div className="space-y-3">
                    {data.announcements.map((a) => (
                      <div key={a.id} className="surface-card p-5">
                        <p className="font-bold text-[var(--color-ink)]">{a.title}</p>
                        <p className="text-sm text-[var(--color-ink-muted)] mt-1 leading-relaxed">
                          {a.summary}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Family Member Roster (Protected: Only visible to signed-in members) */}
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
                Family Member Roster
              </h2>
              {!user ? (
                <div className="surface-card-soft p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-[var(--color-ink)]">Member Privacy Protected</p>
                    <p className="text-sm text-[var(--color-ink-muted)] mt-0.5">
                      Sign in as an approved CYF member to view the family member roster.
                    </p>
                  </div>
                  <Link to="/login" className="btn-primary px-5 py-2.5 text-sm">
                    Sign In
                  </Link>
                </div>
              ) : data.members.length === 0 ? (
                <EmptyState
                  title="No Assigned Members Yet"
                  description="Members who select this family during registration will appear here."
                />
              ) : (
                <div className="surface-card overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[var(--color-primary-tint)]/70 border-b border-[var(--color-line)] text-xs uppercase tracking-wider text-[var(--color-ink-subtle)]">
                      <tr>
                        <th className="px-5 py-3.5 font-bold">Member</th>
                        <th className="px-5 py-3.5 font-bold">Status</th>
                        <th className="px-5 py-3.5 font-bold">Department</th>
                        <th className="px-5 py-3.5 text-right font-bold">Points</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-line)]">
                      {data.members.map((m) => (
                        <tr key={m.id} className="hover:bg-[var(--color-primary-tint)]/35 transition-colors">
                          <td className="px-5 py-3.5 font-semibold text-[var(--color-ink)]">{m.full_name}</td>
                          <td className="px-5 py-3.5 text-[var(--color-ink-muted)] capitalize">
                            {m.membership_status.replace('_', ' ')}
                          </td>
                          <td className="px-5 py-3.5 text-[var(--color-ink-muted)]">
                            {m.department || 'General'}
                          </td>
                          <td className="px-5 py-3.5 text-right font-mono tabular-nums font-bold text-[var(--color-primary)]">
                            {m.points}
                          </td>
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
    </div>
  );
}
