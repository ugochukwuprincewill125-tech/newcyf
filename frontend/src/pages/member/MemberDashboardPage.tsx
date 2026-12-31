import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, BookOpen, Calendar, Gamepad2, QrCode, Trophy, Users } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { useAuth } from '../../context/AuthContext';
import { useFamilyTheme } from '../../context/FamilyThemeContext';
import { contentService } from '../../services/content.service';
import { eventService } from '../../services/event.service';
import { extractApiError } from '../../services/api';
import { getFamilyPresetBySlug } from '../../theme/familyTheme';
import type { AnnouncementItem, DailyMannaItem, EventItem } from '../../types';

interface MemberDashboardData {
  profile: {
    family_name: string | null;
    family_slug: string | null;
    family_color: string | null;
    family_motto: string | null;
    points: number;
    membership_status: string;
  };
  attendance_count: number;
  recent_attendance: Array<{ checked_in_at: string; method: string; session_title: string; session_date: string }>;
  reading_progress: { completed: number; total: number };
  recent_games: Array<{ id: number; game_title: string; calculated_score: number; created_at: string }>;
  unread_notifications: number;
}

export function MemberDashboardPage() {
  const { user } = useAuth();
  const { theme, familyLabel } = useFamilyTheme();
  const [data, setData] = useState<MemberDashboardData | null>(null);
  const [manna, setManna] = useState<DailyMannaItem | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [partialError, setPartialError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    setPartialError(null);
    try {
      // The core dashboard is required; the other sections load on their own and fail softly.
      const [dashRes, mannaRes, evRes, annRes] = await Promise.allSettled([
        contentService.getMemberDashboard(),
        contentService.listDailyManna(),
        eventService.list('upcoming'),
        eventService.listAnnouncements(),
      ]);
      if (dashRes.status === 'rejected') {
        setError(extractApiError(dashRes.reason, 'Unable to load your dashboard right now.'));
        return;
      }
      setData(dashRes.value);
      const failed: string[] = [];
      if (mannaRes.status === 'fulfilled') setManna(mannaRes.value[0] || null); else failed.push('Daily Manna');
      if (evRes.status === 'fulfilled') setEvents(evRes.value.slice(0, 3)); else failed.push('events');
      if (annRes.status === 'fulfilled') setAnnouncements(annRes.value.slice(0, 3)); else failed.push('announcements');
      if (failed.length) setPartialError(`Could not load ${failed.join(', ')}. Everything else is up to date.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error || !data) return <ErrorState message={error || 'Dashboard unavailable.'} onRetry={load} />;

  const readingPct = data.reading_progress.total > 0 ? Math.round((data.reading_progress.completed / data.reading_progress.total) * 100) : 0;
  const familyName = data.profile?.family_name || user?.family_name || null;
  const displayFamily = familyLabel || familyName || 'Unassigned';
  const familySlug = data.profile?.family_slug || user?.family_slug || null;

  return (
    <PageTransition>
      <div className="space-y-8">
        {partialError && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <span>{partialError}</span>
            <button type="button" onClick={load} className="shrink-0 font-semibold underline">Retry</button>
          </div>
        )}
        {/* Welcome Header */}
        <div className="family-hero relative overflow-hidden rounded-3xl p-6 sm:p-8 shadow-[0_30px_70px_-40px_var(--family-glow)]">
          <div
            className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full"
            style={{ backgroundColor: theme.onHeroSoft }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 right-24 h-44 w-44 rounded-full opacity-70"
            style={{ backgroundColor: theme.onHeroSoft }}
            aria-hidden="true"
          />
          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <p className="text-xs font-semibold tracking-[0.14em] uppercase" style={{ color: theme.onHeroMuted }}>
                  God is working. In us, with us and through us.
                </p>
                {familyName && (
                  <span className="family-chip-on-hero inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: theme.onHero }} />
                    {displayFamily}
                  </span>
                )}
                {theme.months && (
                  <span className="family-chip-on-hero inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold">
                    <Calendar className="h-3 w-3" aria-hidden="true" />
                    {theme.months}
                  </span>
                )}
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight mt-1" style={{ color: theme.onHero }}>
                Welcome, {user?.first_name || user?.username}
              </h1>
              <p className="text-sm mt-2" style={{ color: theme.onHeroMuted }}>
                <span className="capitalize">{data.profile?.membership_status?.replace('_', ' ') || 'Active'} Member</span>
                {familyName ? <span> · {displayFamily}</span> : null}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/dashboard/notifications"
                className="family-chip-on-hero inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors"
              >
                <Bell className="h-4 w-4" />
                <span className="tabular-nums">{data.unread_notifications} unread</span>
              </Link>
              <Link
                to="/dashboard/attendance"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold transition-all shadow-lg hover:brightness-105"
                style={{ backgroundColor: '#FFFFFF', color: theme.mutedText }}
              >
                <QrCode className="h-4 w-4" />
                Check In Attendance
              </Link>
            </div>
          </div>
        </div>

        {/* Summary Metrics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="family-panel rounded-2xl p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-semibold" style={{ color: theme.mutedText }}>Attendance Check-Ins</p>
              <span className="family-icon h-9 w-9 rounded-xl grid place-items-center shrink-0">
                <QrCode className="h-4 w-4" />
              </span>
            </div>
            <p className="font-display text-3xl font-extrabold mt-2 tabular-nums" style={{ color: theme.ink }}>{data.attendance_count}</p>
            <Link to="/dashboard/attendance" className="family-link text-xs font-semibold mt-3 inline-block">
              View history
            </Link>
          </div>

          <div className="family-panel rounded-2xl p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-semibold" style={{ color: theme.mutedText }}>Bible Reading Plan</p>
              <span className="family-icon h-9 w-9 rounded-xl grid place-items-center shrink-0">
                <BookOpen className="h-4 w-4" />
              </span>
            </div>
            <p className="font-display text-3xl font-extrabold mt-2 tabular-nums" style={{ color: theme.ink }}>{readingPct}%</p>
            <div className="family-progress w-full h-2 rounded-full mt-3 overflow-hidden">
              <div className="family-progress-bar h-full rounded-full transition-all" style={{ width: `${readingPct}%` }} />
            </div>
          </div>

          <div className="family-panel rounded-2xl p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-semibold" style={{ color: theme.mutedText }}>Fellowship Points</p>
              <span className="family-icon h-9 w-9 rounded-xl grid place-items-center shrink-0">
                <Trophy className="h-4 w-4" />
              </span>
            </div>
            <p className="font-display text-3xl font-extrabold mt-2 tabular-nums" style={{ color: theme.ink }}>{data.profile?.points || 0}</p>
            <Link to="/dashboard/games" className="family-link text-xs font-semibold mt-3 inline-block">
              Play Bible games
            </Link>
          </div>

          <div className="family-hero relative overflow-hidden rounded-2xl p-5">
            <div
              className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full"
              style={{ backgroundColor: theme.onHeroSoft }}
              aria-hidden="true"
            />
            <div className="relative">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-semibold" style={{ color: theme.onHeroMuted }}>My Family</p>
                <span
                  className="h-9 w-9 rounded-xl grid place-items-center shrink-0"
                  style={{ backgroundColor: theme.onHeroSoft, color: theme.onHero }}
                >
                  <Users className="h-4 w-4" />
                </span>
              </div>
              <p className="font-display text-xl sm:text-2xl mt-2 truncate" style={{ color: theme.onHero }}>{displayFamily}</p>
              {theme.months && (
                <p className="text-[11px] font-semibold mt-1" style={{ color: theme.onHeroMuted }}>{theme.months}</p>
              )}
              {data.profile?.family_motto && (
                <p className="text-[11px] mt-2 line-clamp-2 italic" style={{ color: theme.onHeroMuted }}>{data.profile.family_motto}</p>
              )}
              {familySlug && (
                <Link
                  to={`/families/${familySlug}`}
                  className="text-xs font-bold mt-3 inline-flex items-center gap-1 hover:underline"
                  style={{ color: theme.onHero }}
                >
                  Open family hub
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Main 2-column grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            {manna && (
              <div className="family-panel-tint rounded-2xl p-6 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold family-text">
                    <BookOpen className="h-4 w-4" />
                    Daily Manna · {manna.scripture_reference}
                  </span>
                  <Link to="/dashboard/spiritual" className="family-link text-xs font-semibold whitespace-nowrap">
                    Read & Track Plan
                  </Link>
                </div>
                <h2 className="font-display text-xl font-bold family-title">{manna.title}</h2>
                <p
                  className="text-sm italic rounded-xl p-4 border"
                  style={{ color: theme.ink, backgroundColor: theme.soft, borderColor: theme.border }}
                >
                  “{manna.scripture_text}”
                </p>
                <p className="text-sm text-slate-600 leading-relaxed">{manna.reflection}</p>
              </div>
            )}

            <div className="family-panel rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold family-title">Recent Activity</h2>
                <Link to="/dashboard/games" className="family-link inline-flex items-center gap-1.5 text-xs font-semibold">
                  <Gamepad2 className="h-3.5 w-3.5" />
                  Games & Leaderboard
                </Link>
              </div>
              {data.recent_attendance.length === 0 && data.recent_games.length === 0 ? (
                <p className="text-sm text-[#46536A]">
                  Scan a Sunday service QR code or complete a Scripture puzzle to see your recent activity here.
                </p>
              ) : (
                <div>
                  {data.recent_attendance.map((a, idx) => (
                    <div
                      key={`att-${idx}`}
                      className="py-3 flex items-center justify-between text-sm gap-4 border-b last:border-b-0"
                      style={{ borderColor: theme.border }}
                    >
                      <span className="font-medium inline-flex items-center gap-2" style={{ color: theme.ink }}>
                        <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: theme.color }} aria-hidden="true" />
                        Attended {a.session_title}
                      </span>
                      <span className="text-xs text-[#5B687C] font-mono tabular-nums shrink-0">{a.session_date}</span>
                    </div>
                  ))}
                  {data.recent_games.map((g) => (
                    <div
                      key={`game-${g.id}`}
                      className="py-3 flex items-center justify-between text-sm gap-4 border-b last:border-b-0"
                      style={{ borderColor: theme.border }}
                    >
                      <span className="font-medium inline-flex items-center gap-2" style={{ color: theme.ink }}>
                        <Trophy className="h-3.5 w-3.5" style={{ color: theme.color }} />
                        {g.game_title}
                      </span>
                      <span className="text-xs font-bold font-mono tabular-nums shrink-0 family-text">+{g.calculated_score} pts</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="family-panel rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold family-title">Upcoming Events</h2>
                <Link to="/events" className="family-link text-xs font-semibold">All events</Link>
              </div>
              <div className="space-y-3">
                {events.map((ev) => (
                  <Link
                    key={ev.id}
                    to={`/events/${ev.slug}`}
                    className="family-tile block rounded-xl p-3.5"
                  >
                    <p className="text-sm font-semibold" style={{ color: theme.ink }}>{ev.title}</p>
                    <p className="text-xs mt-1.5 flex items-center gap-2 text-slate-600">
                      <Calendar className="h-3.5 w-3.5" style={{ color: theme.color }} />
                      <span>{new Date(ev.start_at).toLocaleDateString()} · {ev.venue}</span>
                    </p>
                  </Link>
                ))}
              </div>
            </div>

            <div className="family-panel-tint rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold family-title">Latest Announcements</h2>
                <Link to="/announcements" className="family-link text-xs font-semibold">View all</Link>
              </div>
              <div>
                {announcements.map((a) => {
                  const preset = getFamilyPresetBySlug(a.target_family_slug);
                  const chipLabel = preset.key !== 'default' ? preset.label : a.target_family_name;
                  return (
                    <div
                      key={a.id}
                      className="py-3 border-b last:border-b-0"
                      style={{ borderColor: theme.border }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold" style={{ color: theme.ink }}>{a.title}</p>
                        {chipLabel && (
                          <span className="family-chip shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold">
                            {chipLabel}
                          </span>
                        )}
                      </div>
                      <p className="text-xs mt-1 line-clamp-2 text-[#5B687C]">{a.summary}</p>
                    </div>
                  );
                })}
              </div>
              <Link
                to="/dashboard/prayers-testimonies"
                className="family-link inline-flex items-center gap-1.5 text-xs font-bold"
              >
                Submit a Prayer Request or Testimony
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
