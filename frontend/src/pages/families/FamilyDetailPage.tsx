import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Award, Calendar, Megaphone, Users } from 'lucide-react';
import { AnimatedCounter, EditorialReveal } from '../../components/common/MotionPrimitives';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { Modal } from '../../components/ui/Modal';
import { familySlotKey } from '../../utils/media';
import { useSiteImages } from '../../context/SiteImagesContext';
import { getFamilyPresetBySlug } from '../../theme/familyTheme';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { familyService } from '../../services/family.service';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import type { AnnouncementItem, EventItem, Family } from '../../types';

interface FamilyDetailResponse extends Family {
  events?: EventItem[];
  announcements?: AnnouncementItem[];
  attendance_total?: number;
  members?: Array<{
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
  const { rawImageFor } = useSiteImages();
  const { slug } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState<FamilyDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<AnnouncementItem | null>(null);

  const load = async () => {
    if (!slug) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    setNotFound(false);
    setError(null);
    setSelectedAnnouncement(null);
    try {
      const response = (await familyService.detail(slug)) as FamilyDetailResponse;
      setData({
        ...response,
        member_count: Number(response.member_count) || 0,
        total_points: Number(response.total_points) || 0,
        attendance_total: Number(response.attendance_total) || 0,
        events: Array.isArray(response.events) ? response.events : [],
        announcements: Array.isArray(response.announcements) ? response.announcements : [],
        members: Array.isArray(response.members) ? response.members : [],
      });
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        setNotFound(true);
      } else {
        setError('Unable to load this family space. Please try again.');
      }
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [slug, user?.id]);

  const preset = getFamilyPresetBySlug(data?.slug || slug);
  const accent = preset.key !== 'default' ? preset.color : data?.color_hex || '#0012D8';
  const accentSoft = preset.key !== 'default' ? preset.soft : '#ECEEFF';
  const accentText = preset.key !== 'default' ? preset.mutedText : '#0012D8';

  const familyEvents = data?.events || [];
  const familyAnnouncements = data?.announcements || [];
  const familyMembers = data?.members || [];
  const attendanceTotal = Number(data?.attendance_total) || 0;
  const familyMonths = data?.months || preset.months;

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
          ) : notFound ? (
            <EmptyState
              title="Family Not Found"
              description="We could not find a fellowship family matching this address. Explore all four CYF families below."
              action={
                <Link to="/families" className="btn-primary px-5 py-2.5 text-sm">
                  View All Families
                </Link>
              }
            />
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
                  {familyMonths && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{familyMonths}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{data.member_count} members</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{data.total_points} points</span>
                </div>
                <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-[var(--color-ink)]">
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
                <div
                  className="aspect-[4/3] rounded-3xl overflow-hidden border border-[var(--color-line)] bg-white shadow-[0_20px_50px_-24px_rgba(11,16,46,0.2)] relative"
                  style={{ borderTopWidth: '4px', borderTopColor: accent }}
                >
                  <ImageWithFallback
                    src={rawImageFor(familySlotKey(data.slug)) || data.banner_image}
                    alt={data.name}
                    widths={[480, 768, 1024]}
                    sizes="(max-width: 1023px) 100vw, 42vw"
                    defaultWidth={768}
                    loading="eager"
                    fetchPriority="high"
                    fallbackLabel={data.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </div>
            </EditorialReveal>
          ) : null}
        </div>
      </section>

      {data && (
        <section className="py-12 sm:py-16 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
            {/* Key Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
              <div className="surface-card p-5 sm:p-6">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-ink-muted)]">
                  <Users className="h-4 w-4" style={{ color: accentText }} />
                  <span>Registered Members</span>
                </div>
                <p className="font-display text-3xl font-extrabold text-[var(--color-ink)] mt-2">
                  <AnimatedCounter value={data.member_count} />
                </p>
              </div>
              <div className="surface-card p-5 sm:p-6">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-ink-muted)]">
                  <Calendar className="h-4 w-4" style={{ color: accentText }} />
                  <span>Recorded Attendances</span>
                </div>
                <p className="font-display text-3xl font-extrabold text-[var(--color-ink)] mt-2">
                  <AnimatedCounter value={attendanceTotal} />
                </p>
              </div>
              <div className="surface-card p-5 sm:p-6">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-ink-muted)]">
                  <Award className="h-4 w-4" style={{ color: accentText }} />
                  <span>Family Points</span>
                </div>
                <p className="font-display text-3xl font-extrabold text-[var(--color-ink)] mt-2">
                  <AnimatedCounter value={data.total_points} />
                </p>
              </div>
            </div>

            {/* Family Announcements & Updates (Strictly scoped to this family) */}
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[var(--color-line)] pb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: accentText }}>
                    <Megaphone className="h-3.5 w-3.5" />
                    <span>{data.name} Updates</span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--color-ink)] mt-1">
                    Family Announcements
                  </h2>
                </div>
                {familyAnnouncements.length > 0 && (
                  <span className="text-xs font-semibold text-[var(--color-ink-subtle)] tabular-nums">
                    {familyAnnouncements.length}{' '}
                    {familyAnnouncements.length === 1 ? 'announcement' : 'announcements'}
                  </span>
                )}
              </div>

              {familyAnnouncements.length === 0 ? (
                <EmptyState
                  title="No announcements yet"
                  description="No announcements available for this family yet. Please check back later."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {familyAnnouncements.map((item) => (
                    <article
                      key={item.id}
                      className="surface-card-interactive overflow-hidden flex flex-col"
                    >
                      <div className="h-1 w-full" style={{ backgroundColor: accent }} aria-hidden="true" />
                      {item.image_url && (
                        <div className="aspect-[16/9] bg-[var(--color-primary-tint)] overflow-hidden">
                          <ImageWithFallback
                            src={item.image_url}
                            alt={item.title}
                            widths={[400, 640, 960]}
                            sizes="(max-width: 767px) 100vw, 50vw"
                            defaultWidth={640}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-3">
                        <div className="space-y-2">
                          <div className="text-xs font-medium text-[var(--color-ink-muted)] flex flex-wrap items-center gap-2">
                            <span className="font-bold" style={{ color: accentText }}>
                              {item.category}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {new Date(item.publish_at).toLocaleDateString(undefined, {
                                dateStyle: 'medium',
                              })}
                            </span>
                          </div>
                          <h3 className="font-display text-lg sm:text-xl font-bold text-[var(--color-ink)]">
                            {item.title}
                          </h3>
                          <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed line-clamp-3">
                            {item.summary || item.body}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedAnnouncement(item)}
                          className="inline-flex items-center gap-1.5 text-sm font-bold pt-1 self-start hover:opacity-80 transition-opacity"
                          style={{ color: accentText }}
                        >
                          Read full notice
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            {/* Family Events */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <h2 className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
                  Family Events
                </h2>
                <Link
                  to="/events"
                  className="text-xs font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)]"
                >
                  Open full Events Calendar
                </Link>
              </div>
              {familyEvents.length === 0 ? (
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
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {familyEvents.map((ev) => (
                    <Link
                      key={ev.id}
                      to={`/events/${ev.slug}`}
                      className="surface-card-interactive p-5 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[var(--color-ink)] truncate">{ev.title}</p>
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
              ) : familyMembers.length === 0 ? (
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
                      {familyMembers.map((m) => (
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

      <Modal
        open={Boolean(selectedAnnouncement)}
        onClose={() => setSelectedAnnouncement(null)}
        title={selectedAnnouncement?.title || 'Family Announcement'}
        maxWidth="max-w-2xl"
      >
        {selectedAnnouncement && (
          <div className="space-y-4">
            <div className="text-xs font-medium text-[var(--color-ink-muted)] flex flex-wrap items-center gap-2">
              <span className="font-bold" style={{ color: accentText }}>
                {data?.name || 'Family'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-bold text-[var(--color-primary)]">{selectedAnnouncement.category}</span>
              <span aria-hidden="true">·</span>
              <span>
                {new Date(selectedAnnouncement.publish_at).toLocaleDateString(undefined, {
                  dateStyle: 'long',
                })}
              </span>
            </div>
            {selectedAnnouncement.image_url && (
              <ImageWithFallback
                src={selectedAnnouncement.image_url}
                alt={selectedAnnouncement.title}
                widths={[480, 768, 1024]}
                sizes="(max-width: 767px) 100vw, 640px"
                defaultWidth={768}
                className="w-full max-h-80 rounded-2xl object-cover"
              />
            )}
            {selectedAnnouncement.summary && (
              <p className="text-sm font-semibold text-[var(--color-ink)] leading-relaxed">
                {selectedAnnouncement.summary}
              </p>
            )}
            <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed whitespace-pre-line">
              {selectedAnnouncement.body}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
