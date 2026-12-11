import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  QrCode,
  BookOpen,
  Gamepad2,
  HeartHandshake,
  Bell,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Home,
  UserCircle,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFamilyTheme } from '../context/FamilyThemeContext';

export function DashboardLayout() {
  const { user, isAdmin, isPastoral, logout } = useAuth();
  const { theme, cssVars, hasFamily } = useFamilyTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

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

  const navContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-[#E3EAF3]">
        <Link to="/" className="font-display text-xl font-extrabold text-[#123B78] tracking-tight block">
          CYF AVMCC
        </Link>
        <p className="text-xs text-[#526075] mt-1.5 truncate">
          {user?.first_name} {user?.last_name}
        </p>
        {user?.family_name ? (
          <span
            className="mt-2 inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-[11px] font-semibold border"
            style={{ backgroundColor: theme.soft, color: theme.mutedText, borderColor: theme.border }}
          >
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: theme.color }} aria-hidden="true" />
            <span className="truncate">{user.family_name}</span>
          </span>
        ) : (
          <p className="text-[11px] text-[#7A8798] mt-2">Fellowship Member</p>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Member portal navigation">
        {memberLinks.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap border-l-2 ${
                  isActive
                    ? 'text-[#0F2F63]'
                    : 'text-[#526075] hover:bg-[#F5F8FC] hover:text-[#123B78] border-l-transparent'
                }`
              }
              style={({ isActive }) =>
                isActive
                  ? { backgroundColor: theme.soft, borderLeftColor: theme.color, color: theme.mutedText }
                  : undefined
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className="h-4 w-4 shrink-0" style={isActive ? { color: theme.color } : undefined} />
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}

        {isPastoral && (
          <NavLink
            to="/dashboard/pastoral"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap border-l-2 ${
                isActive ? '' : 'text-[#526075] hover:bg-[#F5F8FC] hover:text-[#123B78] border-l-transparent'
              }`
            }
            style={({ isActive }) =>
              isActive ? { backgroundColor: theme.soft, borderLeftColor: theme.color, color: theme.mutedText } : undefined
            }
          >
            <HeartHandshake className="h-4 w-4 shrink-0" />
            <span className="truncate">Pastoral Follow-Up</span>
          </NavLink>
        )}

        {isAdmin && (
          <NavLink
            to="/admin"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap mt-2 ${
                isActive ? 'bg-[#123B78] text-white' : 'text-[#123B78] bg-[#EAF1FB]/70 hover:bg-[#EAF1FB]'
              }`
            }
          >
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span className="truncate">Admin Console</span>
          </NavLink>
        )}
      </nav>

      <div className="p-3 border-t border-[#E3EAF3] space-y-1">
        <Link
          to="/"
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-[#526075] hover:bg-[#F5F8FC] hover:text-[#17243A]"
        >
          <Home className="h-4 w-4 shrink-0" />
          <span>Public Website</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-red-700 hover:bg-red-50 transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-[#17243A] flex" style={cssVars}>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-[#E3EAF3] sticky top-0 h-screen">
        {navContent}
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#081D3A]/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-72 bg-white h-full border-r border-[#E3EAF3]">
            <button
              type="button"
              aria-label="Close sidebar"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-lg text-[#526075]"
            >
              <X className="h-5 w-5" />
            </button>
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden bg-white/95 backdrop-blur border-b border-[#E3EAF3] px-4 h-14 flex items-center justify-between sticky top-0 z-30">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            className="p-2 -ml-2 rounded-lg text-[#123B78]"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-display font-bold text-[#123B78]">CYF Portal</span>
          <Link
            to="/dashboard/attendance"
            className="text-xs font-semibold px-2.5 py-1.5 rounded-md"
            style={{ color: theme.mutedText, backgroundColor: theme.soft }}
          >
            QR Check-In
          </Link>
        </header>
        {/* subtle family accent bar */}
        <div className="h-1 w-full" style={{ background: `linear-gradient(90deg, ${theme.color} 0%, ${theme.color} 28%, #123B78 28%, #123B78 100%)` }} aria-hidden="true" />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
