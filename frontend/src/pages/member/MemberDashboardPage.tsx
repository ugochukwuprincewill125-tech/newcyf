import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, BookOpen, Calendar, Gamepad2, QrCode, Trophy } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { useAuth } from '../../context/AuthContext';
import { useFamilyTheme } from '../../context/FamilyThemeContext';
import { contentService } from '../../services/content.service';
import { eventService } from '../../services/event.service';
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
  const { theme } = useFamilyTheme();
  const [data, setData] = useState<MemberDashboardData | null>(null);
  const [manna, setManna] = useState<DailyMannaItem | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [dash, mannaList, evList, annList] = await Promise.all([
        contentService.getMemberDashboard(),
        contentService.listDailyManna(),
        eventService.list('upcoming'),
        eventService.listAnnouncements(),
      ]);
      setData(dash);
      setManna(mannaList[0] || null);
      setEvents(evList.slice(0, 3));
      setAnnouncements(annList.slice(0, 3));
    } catch {
      setError('Unable to load your dashboard right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error || !data) return <ErrorState message={error || 'Dashboard unavailable.'} onRetry={load} />;

  const readingPct = data.reading_progress.total > 0 ? Math.round((data.reading_progress.completed / data.reading_progress.total) * 100) : 0;
  const familyName = data.profile?.family_name || user?.family_name || null;

  return (
    <PageTransition>
      <div className="space-y-8">
        {/* Welcome Header */}
        <div className="rounded-2xl border bg-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-[0_1px_2px_rgba(8,29,58,0.04)]" style={{ borderColor: '#E3EAF3' }}>
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#2456A4]">
                God is working. In us, with us and through us.
              </p>
              {familyName && (
                <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold border" style={{ backgroundColor: theme.soft, color: theme.mutedText, borderColor: theme.border }}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: theme.color }} />
                  {familyName}
                </span>
              )}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-normal text-[#17243A] mt-1">
              Welcome, {user?.first_name || user?.username}
            </h1>
            <p className="text-sm text-[#526075] mt-2">
              <span className="capitalize">{data.profile?.membership_status?.replace('_', ' ') || 'Active'} Member</span>
              {familyName ? <span> · {familyName}</span> : null}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/dashboard/notifications"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-colors hover:bg-[#F8FAFD]"
              style={{ borderColor: '#E3EAF3', color: '#17243A' }}
            >
              <Bell className="h-4 w-4" style={{ color: theme.color }} />
              <span className="tabular-nums">{data.unread_notifications} unread</span>
            </Link>
            <Link
              to="/dashboard/attendance"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-semibold transition-all shadow-sm hover:brightness-95"
              style={{ backgroundColor: theme.color, color: theme.contrastText }}
            >
              <QrCode className="h-4 w-4" />
              Check In Attendance
            </Link>
          </div>
        </div>

        {/* Summary Metrics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="rounded-2xl border border-[#E3EAF3] bg-white p-5 shadow-[0_1px_2px_rgba(8,29,58,0.03)]">
            <p className="text-xs font-semibold text-[#526075]">Attendance Check-Ins</p>
            <p className="font-display text-3xl font-normal text-[#17243A] mt-2 tabular-nums">{data.attendance_count}</p>
            <Link to="/dashboard/attendance" className="text-xs font-semibold mt-3 inline-block hover:underline" style={{ color: theme.mutedText }}>
              View history
            </Link>
          </div>

          <div className="rounded-2xl border border-[#E3EAF3] bg-white p-5 shadow-[0_1px_2px_rgba(8,29,58,0.03)]">
            <p className="text-xs font-semibold text-[#526075]">Bible Reading Plan</p>
            <p className="font-display text-3xl font-normal text-[#17243A] mt-2 tabular-nums">{readingPct}%</p>
            <div className="w-full h-2 rounded-full mt-3 overflow-hidden" style={{ backgroundColor: theme.softAlt }}>
              <div className="h-full rounded-full transition-all" style={{ width: `${readingPct}%`, backgroundColor: theme.color }} />
            </div>
          </div>

          <div className="rounded-2xl border border-[#E3EAF3] bg-white p-5 shadow-[0_1px_2px_rgba(8,29,58,0.03)]">
            <p className="text-xs font-semibold text-[#526075]">Fellowship Points</p>
            <p className="font-display text-3xl font-normal mt-2 tabular-nums" style={{ color: theme.mutedText }}>{data.profile?.points || 0}</p>
            <Link to="/dashboard/games" className="text-xs font-semibold mt-3 inline-block hover:underline" style={{ color: theme.mutedText }}>
              Play Bible games
            </Link>
          </div>

          <div className="rounded-2xl border bg-white p-5 shadow-[0_1px_2px_rgba(8,29,58,0.03)]" style={{ borderColor: theme.border, background: `linear-gradient(180deg, ${theme.soft} 0%, #FFFFFF 45%)` }}>
            <p className="text-xs font-semibold text-[#526075]">My Family</p>
            <div className="flex items-center gap-2 mt-2">
              <span className="inline-block h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: data.profile?.family_color || theme.color }} aria-hidden="true" />
              <p className="font-display text-xl font-normal text-[#17243A] truncate">{familyName || 'Unassigned'}</p>
            </div>
            {data.profile?.family_motto && <p className="text-[11px] text-[#6A7688] mt-2 line-clamp-2 italic">{data.profile.family_motto}</p>}
            {data.profile?.family_slug && (
              <Link to={`/families/${data.profile.family_slug}`} className="text-xs font-semibold mt-3 inline-block hover:underline" style={{ color: theme.mutedText }}>
                Open family hub
              </Link>
            )}
          </div>
        </div>

        {/* Main 2-column grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            {manna && (
              <div className="rounded-2xl border border-[#E3EAF3] bg-white p-6 space-y-3 shadow-[0_1px_2px_rgba(8,29,58,0.03)]">
                <div className="flex items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold" style={{ color: theme.mutedText }}>
                    <BookOpen className="h-4 w-4" />
                    Daily Manna · {manna.scripture_reference}
                  </span>
                  <Link to="/dashboard/spiritual" className="text-xs font-semibold hover:underline whitespace-nowrap" style={{ color: theme.mutedText }}>
                    Read & Track Plan
                  </Link>
                </div>
                <h2 className="font-display text-2xl font-normal text-[#17243A]">{manna.title}</h2>
                <p className="text-sm italic rounded-xl p-4 border" style={{ color: '#1F3A5F', backgroundColor: theme.soft, borderColor: theme.border }}>
                  “{manna.scripture_text}”
                </p>
                <p className="text-sm text-[#526075] leading-relaxed">{manna.reflection}</p>
              </div>
            )}

            <div className="rounded-2xl border border-[#E3EAF3] bg-white p-6 space-y-4 shadow-[0_1px_2px_rgba(8,29,58,0.03)]">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-normal text-[#17243A]">Recent Activity</h2>
                <Link to="/dashboard/games" className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline" style={{ color: theme.mutedText }}>
                  <Gamepad2 className="h-3.5 w-3.5" />
                  Games & Leaderboard
                </Link>
              </div>
              {data.recent_attendance.length === 0 && data.recent_games.length === 0 ? (
                <p className="text-sm text-[#526075]">
                  Scan a Sunday service QR code or complete a Scripture puzzle to see your recent activity here.
                </p>
              ) : (
                <div className="divide-y divide-[#EDF1F6]">
                  {data.recent_attendance.map((a, idx) => (
                    <div key={`att-${idx}`} className="py-3 flex items-center justify-between text-sm gap-4">
                      <span className="font-medium text-[#17243A]">Attended {a.session_title}</span>
                      <span className="text-xs text-[#526075] font-mono tabular-nums shrink-0">{a.session_date}</span>
                    </div>
                  ))}
                  {data.recent_games.map((g) => (
                    <div key={`game-${g.id}`} className="py-3 flex items-center justify-between text-sm gap-4">
                      <span className="font-medium text-[#17243A] inline-flex items-center gap-2">
                        <Trophy className="h-3.5 w-3.5" style={{ color: theme.color }} />
                        {g.game_title}
                      </span>
                      <span className="text-xs font-bold font-mono tabular-nums shrink-0" style={{ color: theme.mutedText }}>+{g.calculated_score} pts</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-[#E3EAF3] bg-white p-6 space-y-4 shadow-[0_1px_2px_rgba(8,29,58,0.03)]">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-normal text-[#17243A]">Upcoming Events</h2>
                <Link to="/events" className="text-xs font-semibold hover:underline" style={{ color: theme.mutedText }}>All events</Link>
              </div>
              <div className="space-y-3">
                {events.map((ev) => (
                  <Link
                    key={ev.id}
                    to={`/events/${ev.slug}`}
                    className="block rounded-xl border border-[#E7ECF2] p-3.5 hover:border-[#C9D8EC] hover:bg-[#FAFCFF] transition-all"
                  >
                    <p className="text-sm font-semibold text-[#17243A]">{ev.title}</p>
                    <p className="text-xs text-[#526075] mt-1.5 flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5" style={{ color: theme.color }} />
                      <span>{new Date(ev.start_at).toLocaleDateString()} · {ev.venue}</span>
                    </p>
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#E3EAF3] bg-white p-6 space-y-4 shadow-[0_1px_2px_rgba(8,29,58,0.03)]">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-normal text-[#17243A]">Latest Announcements</h2>
                <Link to="/announcements" className="text-xs font-semibold hover:underline" style={{ color: theme.mutedText }}>View all</Link>
              </div>
              <div className="divide-y divide-[#EDF1F6]">
                {announcements.map((a) => (
                  <div key={a.id} className="py-3">
                    <p className="text-sm font-semibold text-[#17243A]">{a.title}</p>
                    <p className="text-xs text-[#526075] mt-1 line-clamp-2">{a.summary}</p>
                  </div>
                ))}
              </div>
              <Link to="/dashboard/prayers-testimonies" className="inline-flex items-center gap-1.5 text-xs font-bold hover:underline" style={{ color: theme.mutedText }}>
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

