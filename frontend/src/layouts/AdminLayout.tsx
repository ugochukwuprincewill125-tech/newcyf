import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  FileText,
  HandHeart,
  HeartHandshake,
  HeartPulse,
  Home,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { contentService } from '../services/content.service';

const ADMIN_LINKS = [
  { to: '/dashboard/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/admin/members', label: 'Members', icon: Users, end: false },
  { to: '/dashboard/admin/families', label: 'Families', icon: HeartHandshake, end: false },
  { to: '/dashboard/admin/audit-logs', label: 'Audit Log', icon: FileText, end: false },
  { to: '/dashboard/admin/attendance', label: 'Attendance & QR', icon: QrCode, end: false },
  { to: '/dashboard/admin/prayers', label: 'Prayers', icon: HandHeart, end: false },
  { to: '/dashboard/admin/testimonies', label: 'Testimonies', icon: Sparkles, end: false },
  { to: '/dashboard/admin/pastoral-follow-up', label: 'Pastoral Follow-Up', icon: HeartPulse, end: false },
  { to: '/dashboard/admin/images', label: 'Images', icon: ImageIcon, end: false },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [attention, setAttention] = useState({ pending_prayers: 0, pending_testimonies: 0 });

  useEffect(() => {
    let active = true;
    const loadAttention = async () => {
      try {
        const counts = await contentService.getAdminAttention();
        if (active) setAttention(counts);
      } catch {
        // A badge is not worth an error message.
      }
    };
    void loadAttention();
    const timer = window.setInterval(() => void loadAttention(), 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  // Tapping a tab marks its items as read. Refresh the badge soon after the
  // page sends its own request.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      contentService.getAdminAttention().then(setAttention).catch(() => undefined);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);

  const badgeFor = (to: string) => {
    if (to === '/dashboard/admin/prayers') return attention.pending_prayers;
    if (to === '/dashboard/admin/testimonies') return attention.pending_testimonies;
    return 0;
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navContent = (
    <div className="flex flex-col h-full bg-[#0B1F3A] text-white">
      <div className="px-5 py-5 border-b border-white/10">
        <Link to="/dashboard/admin" className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#8FB7EA]" />
          <span className="font-display text-lg font-extrabold tracking-tight">CYF Admin</span>
        </Link>
        <p className="text-xs mt-2 text-white/60 truncate">
          {user?.first_name} {user?.last_name}
        </p>
        <p className="text-[11px] text-white/40 truncate">{user?.email}</p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Admin navigation">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
          Manage
        </p>
        {ADMIN_LINKS.map((item) => {
          const Icon = item.icon;
          const badge = badgeFor(item.to);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-white/15 text-white border-l-2 border-[#8FB7EA]'
                    : 'text-white/70 hover:bg-white/10 hover:text-white border-l-2 border-transparent'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
              {badge > 0 && (
                <span
                  className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-[#E4572E] px-1.5 py-0.5 text-[11px] font-bold leading-none text-white"
                  aria-label={`${badge} new`}
                >
                  {badge > 99 ? '99+' : badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1">
        <Link
          to="/dashboard"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white"
        >
          <Home className="h-4 w-4 shrink-0" />
          <span>Member portal</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-[#17243A] flex">
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen" style={{ width: '15.5rem' }}>
        {navContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#081D3A]/60" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-72 h-full">
            <button
              type="button"
              aria-label="Close sidebar"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-lg text-white hover:bg-white/15 z-10"
            >
              <X className="h-5 w-5" />
            </button>
            {navContent}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden bg-[#0B1F3A] px-4 h-14 flex items-center gap-3 sticky top-0 z-30 shadow-sm">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            className="p-2 -ml-2 rounded-lg text-white hover:bg-white/15"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-display font-bold text-white truncate">CYF Admin</span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
