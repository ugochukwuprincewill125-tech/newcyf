import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, BookOpen, Calendar, Gamepad2, QrCode, Trophy } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { useAuth } from '../../context/AuthContext';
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

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error || !data) return <ErrorState message={error || 'Dashboard unavailable.'} onRetry={load} />;

  const readingPct =
    data.reading_progress.total > 0
      ? Math.round((data.reading_progress.completed / data.reading_progress.total) * 100)
      : 0;

  return (
    <PageTransition>
      <div className="space-y-8">
        {/* Welcome Header */}
        <div className="rounded-xl border border-[#E3EAF3] bg-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#2456A4]">
              God is working. In us, with us and through us.
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#17243A] mt-1">
              Welcome, {user?.first_name || user?.username}
            </h1>
            <p className="text-sm text-[#526075] mt-1">
              {data.profile?.family_name ? `${data.profile.family_name} · ` : ''}
              <span className="capitalize">{data.profile?.membership_status?.replace('_', ' ') || 'Active'} Member</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/dashboard/notifications"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E3EAF3] text-xs font-semibold text-[#17243A] hover:bg-[#F5F8FC]"
            >
              <Bell className="h-4 w-4 text-[#123B78]" />
              <span className="tabular-nums">{data.unread_notifications} unread</span>
            </Link>
            <Link
              to="/dashboard/attendance"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#123B78] text-white text-xs font-semibold hover:bg-[#081D3A]"
            >
              <QrCode className="h-4 w-4" />
              Check In Attendance
            </Link>
          </div>
        </div>

        {/* Summary Metrics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="rounded-xl border border-[#E3EAF3] bg-white p-5">
            <p className="text-xs font-semibold text-[#526075]">Attendance Check-Ins</p>
            <p className="font-display text-3xl font-extrabold text-[#17243A] mt-2 tabular-nums">{data.attendance_count}</p>
            <Link to="/dashboard/attendance" className="text-xs font-semibold text-[#123B78] mt-3 inline-block hover:underline">
              View history
            </Link>
          </div>

          <div className="rounded-xl border border-[#E3EAF3] bg-white p-5">
            <p className="text-xs font-semibold text-[#526075]">Bible Reading Plan</p>
            <p className="font-display text-3xl font-extrabold text-[#17243A] mt-2 tabular-nums">{readingPct}%</p>
            <div className="w-full h-1.5 rounded-full bg-[#EAF1FB] mt-3 overflow-hidden">
              <div className="h-full bg-[#123B78]" style={{ width: `${readingPct}%` }} />
            </div>
          </div>

          <div className="rounded-xl border border-[#E3EAF3] bg-white p-5">
            <p className="text-xs font-semibold text-[#526075]">Fellowship Points</p>
            <p className="font-display text-3xl font-extrabold text-[#123B78] mt-2 tabular-nums">{data.profile?.points || 0}</p>
            <Link to="/dashboard/games" className="text-xs font-semibold text-[#123B78] mt-3 inline-block hover:underline">
              Play Bible games
            </Link>
          </div>

          <div className="rounded-xl border border-[#E3EAF3] bg-white p-5">
            <p className="text-xs font-semibold text-[#526075]">Family Space</p>
            <div className="flex items-center gap-2 mt-2">
              {data.profile?.family_color && (
                <span
                  className="inline-block h-3 w-3 rounded-full shrink-0"
                  style={{ backgroundColor: data.profile.family_color }}
                  aria-hidden="true"
                />
              )}
              <p className="font-display text-lg font-bold text-[#17243A] truncate">
                {data.profile?.family_name || 'Unassigned'}
              </p>
            </div>
            {data.profile?.family_slug && (
              <Link
                to={`/families/${data.profile.family_slug}`}
                className="text-xs font-semibold text-[#123B78] mt-3 inline-block hover:underline"
              >
                Open family hub
              </Link>
            )}
          </div>
        </div>

        {/* Main 2-column grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Daily Manna + Recent Activity */}
          <div className="lg:col-span-7 space-y-6">
            {manna && (
              <div className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#2456A4]">
                    <BookOpen className="h-4 w-4" />
                    Daily Manna · {manna.scripture_reference}
                  </span>
                  <Link to="/dashboard/spiritual" className="text-xs font-semibold text-[#123B78] hover:underline">
                    Read & Track Plan
                  </Link>
                </div>
                <h2 className="font-display text-xl font-bold text-[#17243A]">{manna.title}</h2>
                <p className="text-sm italic text-[#123B78] bg-[#F5F8FC] rounded-lg p-3.5 border border-[#E3EAF3]">
                  “{manna.scripture_text}”
                </p>
                <p className="text-sm text-[#526075] leading-relaxed">{manna.reflection}</p>
              </div>
            )}

            <div className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#17243A]">Recent Activity</h2>
                <Link to="/dashboard/games" className="inline-flex items-center gap-1 text-xs font-semibold text-[#123B78]">
                  <Gamepad2 className="h-3.5 w-3.5" />
                  Games & Leaderboard
                </Link>
              </div>
              {data.recent_attendance.length === 0 && data.recent_games.length === 0 ? (
                <p className="text-sm text-[#526075]">
                  Scan a Sunday service QR code or complete a Scripture puzzle to see your recent activity here.
                </p>
              ) : (
                <div className="divide-y divide-[#E3EAF3]">
                  {data.recent_attendance.map((a, idx) => (
                    <div key={`att-${idx}`} className="py-3 flex items-center justify-between text-sm">
                      <span className="font-medium text-[#17243A]">Attended {a.session_title}</span>
                      <span className="text-xs text-[#526075] font-mono tabular-nums">{a.session_date}</span>
                    </div>
                  ))}
                  {data.recent_games.map((g) => (
                    <div key={`game-${g.id}`} className="py-3 flex items-center justify-between text-sm">
                      <span className="font-medium text-[#17243A] inline-flex items-center gap-2">
                        <Trophy className="h-3.5 w-3.5 text-[#123B78]" />
                        {g.game_title}
                      </span>
                      <span className="text-xs font-bold text-[#123B78] font-mono tabular-nums">+{g.calculated_score} pts</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Upcoming Events + Announcements */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#17243A]">Upcoming Events</h2>
                <Link to="/events" className="text-xs font-semibold text-[#123B78] hover:underline">
                  All events
                </Link>
              </div>
              <div className="space-y-3">
                {events.map((ev) => (
                  <Link
                    key={ev.id}
                    to={`/events/${ev.slug}`}
                    className="block rounded-lg border border-[#E3EAF3] p-3.5 hover:bg-[#F5F8FC] transition-colors"
                  >
                    <p className="text-sm font-bold text-[#17243A]">{ev.title}</p>
                    <p className="text-xs text-[#526075] mt-1 flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-[#123B78]" />
                      <span>{new Date(ev.start_at).toLocaleDateString()} · {ev.venue}</span>
                    </p>
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#17243A]">Latest Announcements</h2>
                <Link to="/announcements" className="text-xs font-semibold text-[#123B78] hover:underline">
                  View all
                </Link>
              </div>
              <div className="divide-y divide-[#E3EAF3]">
                {announcements.map((a) => (
                  <div key={a.id} className="py-3">
                    <p className="text-sm font-semibold text-[#17243A]">{a.title}</p>
                    <p className="text-xs text-[#526075] mt-1 line-clamp-2">{a.summary}</p>
                  </div>
                ))}
              </div>
              <Link
                to="/dashboard/prayers-testimonies"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123B78] hover:underline"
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
