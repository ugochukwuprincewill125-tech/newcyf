import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  BookOpen,
  CalendarDays,
  ClipboardList,
  FileText,
  Gamepad2,
  HandHeart,
  HeartHandshake,
  HeartPulse,
  Home,
  Image as ImageIcon,
  LayoutDashboard,
  Bell,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  Mic,
  QrCode,
  Settings,
  Sparkles,
  Sunrise,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { contentService } from '../services/content.service';
import { CyfLogo } from '../components/common/CyfLogo';

const ADMIN_LINKS = [
  { to: '/dashboard/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/admin/members', label: 'Members', icon: Users, end: false },
  { to: '/dashboard/admin/families', label: 'Families', icon: HeartHandshake, end: false },
  { to: '/dashboard/admin/events', label: 'Events', icon: CalendarDays, end: false },
  { to: '/dashboard/admin/announcements', label: 'Announcements', icon: Megaphone, end: false },
  { to: '/dashboard/admin/notifications', label: 'Notifications', icon: Bell, end: false },
  { to: '/dashboard/admin/sermons', label: 'Sermons', icon: Mic, end: false },
  { to: '/dashboard/admin/resources', label: 'Resources', icon: BookOpen, end: false },
  { to: '/dashboard/admin/daily-manna', label: 'Daily Manna', icon: Sunrise, end: false },
  { to: '/dashboard/admin/bible-plans', label: 'Bible Plans', icon: ClipboardList, end: false },
  { to: '/dashboard/admin/leadership', label: 'Leadership', icon: Users, end: false },
  { to: '/dashboard/admin/gallery', label: 'Gallery', icon: ImageIcon, end: false },
  { to: '/dashboard/admin/contact-messages', label: 'Contact Inbox', icon: Mail, end: false },
  { to: '/dashboard/admin/games', label: 'Games', icon: Gamepad2, end: false },
  { to: '/dashboard/admin/achievements', label: 'Achievements', icon: Sparkles, end: false },
  { to: '/dashboard/admin/prayer-points', label: 'Prayer Points', icon: HandHeart, end: false },
  { to: '/dashboard/admin/site-settings', label: 'Site Settings', icon: Settings, end: false },
  { to: '/dashboard/admin/audit-logs', label: 'Audit Log', icon: FileText, end: false },
  { to: '/dashboard/admin/attendance', label: 'Attendance & QR', icon: QrCode, end: false },
  { to: '/dashboard/admin/prayers', label: 'Prayers', icon: HandHeart, end: false },
  { to: '/dashboard/admin/testimonies', label: 'Testimonies', icon: Sparkles, end: false },
  { to: '/dashboard/admin/pastoral-follow-up', label: 'Pastoral Follow-Up', icon: HeartPulse, end: false },
  { to: '/dashboard/admin/images', label: 'Images', icon: ImageIcon, end: false },
];

// Pages a content manager may open; everything else needs a full administrator.
const CONTENT_EDITOR_PATHS = new Set([
  '/dashboard/admin/events',
  '/dashboard/admin/announcements',
  '/dashboard/admin/sermons',
  '/dashboard/admin/resources',
  '/dashboard/admin/daily-manna',
  '/dashboard/admin/bible-plans',
  '/dashboard/admin/leadership',
  '/dashboard/admin/gallery',
  '/dashboard/admin/games',
  '/dashboard/admin/achievements',
  '/dashboard/admin/prayer-points',
]);

export function AdminLayout() {
  const { user, logout, isAdmin } = useAuth();
  const visibleLinks = ADMIN_LINKS.filter((item) => isAdmin || CONTENT_EDITOR_PATHS.has(item.to));
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [attention, setAttention] = useState({ pending_prayers: 0, pending_testimonies: 0, unread_contact_messages: 0 });

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!isAdmin) return;
      try {
        const counts = await contentService.getAdminAttention();
        if (active) {
          setAttention({
            pending_prayers: counts.pending_prayers,
            pending_testimonies: counts.pending_testimonies,
            unread_contact_messages: counts.unread_contact_messages ?? 0,
          });
        }
      } catch {
        setAttention({ pending_prayers: 0, pending_testimonies: 0, unread_contact_messages: 0 });
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) return undefined;
    const timer = window.setTimeout(() => {
      contentService
        .getAdminAttention()
        .then((counts) =>
          setAttention({
            pending_prayers: counts.pending_prayers,
            pending_testimonies: counts.pending_testimonies,
            unread_contact_messages: counts.unread_contact_messages ?? 0,
          })
        )
        .catch(() => undefined);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [location.pathname, isAdmin]);

  const badgeFor = (to: string) => {
    if (to === '/dashboard/admin/prayers') return attention.pending_prayers;
    if (to === '/dashboard/admin/testimonies') return attention.pending_testimonies;
    if (to === '/dashboard/admin/contact-messages') return attention.unread_contact_messages || 0;
    return 0;
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = (isActive: boolean) =>
    `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-[#ECEEFF] text-[#0012D8]'
        : 'text-slate-600 hover:bg-slate-50 hover:text-[#0B102E]'
    }`;

  const navContent = (
    <div className="flex h-full flex-col bg-white border-r border-[#E2E5F2] text-[#0B102E]">
      <div className="border-b border-[#E2E5F2] px-5 py-5">
        <Link to="/" className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight text-[var(--color-primary)]">
          <CyfLogo size={34} />
          <span>CYF AVMCC</span>
        </Link>
        <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Admin Console</p>
        <p className="mt-2 truncate text-xs font-medium text-slate-600">
          {user?.first_name} {user?.last_name}
        </p>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
        {visibleLinks.map((item) => {
          const Icon = item.icon;
          const badge = badgeFor(item.to);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => navLinkClass(isActive)}
            >
              {({ isActive }) => (
                <>
                  <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#0012D8]' : 'text-slate-400'}`} />
                  <span className="flex-1 truncate">{item.label}</span>
                  {badge > 0 && (
                    <span className="rounded-full bg-[#0012D8] px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
                      {badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-[#E2E5F2] p-3">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-[#0B102E] transition-colors"
        >
          <Home className="h-4 w-4 shrink-0 text-slate-400" />
          <span>Public Website</span>
        </Link>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-700 transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F6F7FF] text-[#0B102E]">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">{navContent}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#0B102E]/45 backdrop-blur-[2px]" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 h-full w-72 shadow-2xl">
            <button
              type="button"
              aria-label="Close sidebar"
              onClick={() => setSidebarOpen(false)}
              className="absolute right-4 top-4 z-10 rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-[#0B102E]"
            >
              <X className="h-5 w-5" />
            </button>
            {navContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E2E5F2] bg-white px-4 text-[#0B102E] lg:hidden">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setSidebarOpen(true)}
            className="-ml-2 rounded-xl p-2 text-slate-600 hover:bg-[#ECEEFF] hover:text-[#0012D8]"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="inline-flex items-center gap-2 font-display text-sm font-extrabold text-[var(--color-primary)]">
            <CyfLogo size={26} />
            <span>CYF Admin</span>
          </span>
          <span className="rounded-lg bg-[#ECEEFF] px-2 py-1 text-[11px] font-semibold capitalize text-[#0012D8]">
            {(user?.role || 'admin').replace('_', ' ')}
          </span>
        </header>
        <div className="hidden h-1 w-full bg-[#0012D8] lg:block" aria-hidden="true" />
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
