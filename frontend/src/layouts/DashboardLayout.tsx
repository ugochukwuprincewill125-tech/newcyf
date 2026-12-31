import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  QrCode,
  BookOpen,
  Gamepad2,
  HeartHandshake,
  Bell,
  LogOut,
  Menu,
  X,
  Home,
  UserCircle,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFamilyTheme } from '../context/FamilyThemeContext';
import { memberService } from '../services/member.service';
import { CyfLogo } from '../components/common/CyfLogo';

const MISSING_LABELS: Record<string, string> = {
  first_name: 'first name',
  last_name: 'last name',
  bio: 'bio',
  birthday: 'birthday',
};

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const { theme, cssVars, familyLabel } = useFamilyTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showProfileBanner, setShowProfileBanner] = useState(false);
  const [missingFields, setMissingFields] = useState<string[]>([]);

  const familyName = familyLabel || user?.family_name || null;

  useEffect(() => {
    let active = true;
    memberService
      .getMyProfile()
      .then((profile: any) => {
        if (!active || !profile) return;
        if (profile.profile_completed === false) {
          setMissingFields(Array.isArray(profile.profile_missing_fields) ? profile.profile_missing_fields : []);
          setShowProfileBanner(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!showProfileBanner) return;
    const timer = window.setTimeout(() => setShowProfileBanner(false), 60000);
    return () => window.clearTimeout(timer);
  }, [showProfileBanner]);

  useEffect(() => {
    const refreshCompletion = () => {
      memberService
        .getMyProfile()
        .then((profile: any) => {
          if (!profile) return;
          if (profile.profile_completed) {
            setShowProfileBanner(false);
          } else {
            setMissingFields(Array.isArray(profile.profile_missing_fields) ? profile.profile_missing_fields : []);
            setShowProfileBanner(true);
          }
        })
        .catch(() => {});
    };
    window.addEventListener('cyf-profile-updated', refreshCompletion);
    return () => window.removeEventListener('cyf-profile-updated', refreshCompletion);
  }, []);

  const missingText = missingFields.length
    ? `Please add your ${missingFields.map((field) => MISSING_LABELS[field] || field).join(', ')}.`
    : 'Please add your bio and birthday.';

  const memberLinks = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/dashboard/profile', label: 'My Profile', icon: UserCircle },
    { to: '/dashboard/directory', label: 'Member Directory', icon: Users },
    { to: '/dashboard/attendance', label: 'Attendance & QR', icon: QrCode },
    { to: '/dashboard/spiritual', label: 'Daily Manna & Plans', icon: BookOpen },
    { to: '/dashboard/games', label: 'Games & Challenges', icon: Gamepad2 },
    { to: '/dashboard/prayers-testimonies', label: 'Prayers & Testimonies', icon: HeartHandshake },
    { to: '/dashboard/celebrations', label: 'Celebrations', icon: Sparkles },
    { to: '/dashboard/notifications', label: 'Notifications', icon: Bell },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = (isActive: boolean) =>
    `group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
      isActive ? 'family-nav-active' : 'family-nav-item'
    }`;

  const navContent = (
    <div className="flex flex-col h-full family-sidebar" style={{ color: theme.onHero }}>
      <div className="px-5 py-5 border-b" style={{ borderColor: theme.onHeroSoft }}>
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight"
          style={{ color: theme.onHero }}
        >
          <CyfLogo size={34} ringed />
          <span>CYF AVMCC</span>
        </Link>
        <p className="text-xs mt-1.5 truncate" style={{ color: theme.onHeroMuted }}>
          {user?.first_name} {user?.last_name}
        </p>
        {familyName ? (
          <span
            className="mt-2 inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-[11px] font-semibold"
            style={{ backgroundColor: theme.onHeroSoft, color: theme.onHero }}
          >
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: theme.onHero }} aria-hidden="true" />
            <span className="truncate">{familyName}</span>
          </span>
        ) : (
          <p className="text-[11px] mt-2" style={{ color: theme.onHeroMuted }}>
            Fellowship Member
          </p>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Member portal navigation">
        {memberLinks.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setSidebarOpen(false)} className={({ isActive }) => navLinkClass(isActive)}>
              {({ isActive }) => (
                <>
                  <Icon className="h-4 w-4 shrink-0" style={isActive ? { color: theme.color } : undefined} />
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t space-y-1" style={{ borderColor: theme.onHeroSoft }}>
        <Link
          to="/"
          className="family-nav-item flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium"
        >
          <Home className="h-4 w-4 shrink-0" />
          <span>Public Website</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="family-nav-item w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen family-dashboard text-[#0B102E] flex" style={cssVars}>
      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:block w-64 shrink-0 family-sidebar sticky top-0 h-screen"
        style={{ borderRight: `1px solid ${theme.darker}` }}
      >
        {navContent}
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#0B102E]/45 backdrop-blur-[2px]" onClick={() => setSidebarOpen(false)} />
          <aside
            className="relative z-10 w-72 h-full family-sidebar shadow-2xl"
            style={{ borderRight: `1px solid ${theme.darker}` }}
          >
            <button
              type="button"
              aria-label="Close sidebar"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-xl transition-colors hover:bg-white/15"
              style={{ color: theme.onHero }}
            >
              <X className="h-5 w-5" />
            </button>
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden family-hero px-4 h-14 flex items-center justify-between sticky top-0 z-30 shadow-sm">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            className="p-2 -ml-2 rounded-xl transition-colors hover:bg-white/15"
            style={{ color: theme.onHero }}
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="inline-flex items-center gap-2 font-display font-bold truncate" style={{ color: theme.onHero }}>
            <CyfLogo size={26} ringed />
            <span className="truncate">{familyName || 'CYF Portal'}</span>
          </span>
          <Link
            to="/dashboard/attendance"
            className="text-xs font-semibold px-3 py-1.5 rounded-lg family-chip-on-hero whitespace-nowrap"
          >
            QR Check-In
          </Link>
        </header>

        {/* Full-width family accent bar */}
        <div className="h-1.5 w-full" style={{ background: theme.heroGradient }} aria-hidden="true" />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {showProfileBanner && (
            <div
              role="status"
              className="mb-5 flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-[#F3D9A4] bg-[#FFFBEB] px-4 py-3 text-sm text-[#78350F]"
            >
              <UserCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <p className="flex-1">
                <span className="font-semibold">Complete your profile.</span> {missingText} This helps your leaders
                know you better.
              </p>
              <Link
                to="/dashboard/profile"
                className="btn-primary py-2 px-4 text-xs justify-center"
              >
                Complete profile
              </Link>
              <button
                type="button"
                onClick={() => setShowProfileBanner(false)}
                aria-label="Dismiss profile reminder"
                className="p-1.5 rounded-lg hover:bg-amber-100 transition-colors self-start sm:self-auto"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
