import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, FileText, HandHeart, HeartHandshake, HeartPulse, QrCode, Sparkles, Users } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';

type Overview = {
  total_members?: number;
  total_attendance_records?: number;
  upcoming_events?: number;
  open_followups?: number;
  pending_prayers?: number;
  total_prayers?: number;
  pending_testimonies?: number;
  total_announcements?: number;
  total_game_plays?: number;
};

const QUICK_LINKS = [
  {
    to: '/dashboard/admin/members',
    label: 'Members',
    description: 'Approve accounts and manage roles.',
    icon: Users,
  },
  {
    to: '/dashboard/admin/families',
    label: 'Families',
    description: 'See every family and its members.',
    icon: HeartHandshake,
  },
  {
    to: '/dashboard/admin/audit-logs',
    label: 'Audit Log',
    description: 'Review important actions.',
    icon: FileText,
  },
  {
    to: '/dashboard/admin/attendance',
    label: 'Attendance',
    description: 'Create sessions and open QR check-in.',
    icon: QrCode,
  },
  {
    to: '/dashboard/admin/prayers',
    label: 'Prayers',
    description: 'Read the prayer requests members post.',
    icon: HandHeart,
  },
  {
    to: '/dashboard/admin/testimonies',
    label: 'Testimonies',
    description: 'Review testimonies before publication.',
    icon: Sparkles,
  },
  {
    to: '/dashboard/admin/pastoral-follow-up',
    label: 'Pastoral Follow-Up',
    description: 'Confidential care notes and follow-up schedules.',
    icon: HeartPulse,
  },
];

export function AdminDashboardPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/dashboard/admin-overview/');
      setOverview(data);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load the admin overview.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const stats = [
    ['Members', overview?.total_members ?? 0],
    ['Attendance records', overview?.total_attendance_records ?? 0],
    ['Upcoming events', overview?.upcoming_events ?? 0],
    ['Open follow-ups', overview?.open_followups ?? 0],
  ] as const;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#2456A4]">Admin Console</p>
        <h1 className="font-display text-3xl font-extrabold text-[#17243A]">Overview</h1>
        <p className="text-sm text-[#526075] mt-1">A quick look at the fellowship and the tools you manage.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-[#E3EAF3] bg-white p-4">
            <p className="text-xs font-semibold text-[#526075]">{label}</p>
            <p className="font-display text-2xl font-extrabold text-[#17243A] mt-2 tabular-nums">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {QUICK_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="group rounded-xl border border-[#E3EAF3] bg-white p-5 hover:border-[#123B78] transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF1FB] text-[#123B78]">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold text-[#17243A]">{item.label}</p>
                  <p className="text-xs text-[#526075]">{item.description}</p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="rounded-xl border border-[#E3EAF3] bg-white p-5">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-[#2456A4]" />
          <h2 className="font-display text-lg font-bold text-[#17243A]">Other activity</h2>
        </div>
        <ul className="mt-3 space-y-2 text-sm text-[#526075]">
          <li className="flex justify-between border-b border-[#EEF3F8] py-2">
            <span>Announcements</span>
            <span className="tabular-nums">{overview?.total_announcements ?? 0}</span>
          </li>
          <li className="flex justify-between border-b border-[#EEF3F8] py-2">
            <span>Prayer requests awaiting prayer</span>
            <span className="tabular-nums">{overview?.pending_prayers ?? 0}</span>
          </li>
          <li className="flex justify-between border-b border-[#EEF3F8] py-2">
            <span>Pending testimonies</span>
            <span className="tabular-nums">{overview?.pending_testimonies ?? 0}</span>
          </li>
          <li className="flex justify-between py-2">
            <span>Game plays</span>
            <span className="tabular-nums">{overview?.total_game_plays ?? 0}</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
