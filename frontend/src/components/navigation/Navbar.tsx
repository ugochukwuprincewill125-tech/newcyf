import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function Navbar() {
  const { user } = useAuth();
  const location = useLocation();
  const isHome = location.pathname === '/';
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const transparent = isHome && !scrolled && !mobileOpen;

  const navLinks = [
    { to: '/about', label: 'About' },
    { to: '/families', label: 'Families' },
    { to: '/events', label: 'Events' },
    { to: '/memories', label: 'Memories' },
    { to: '/resources', label: 'Resources' },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        transparent
          ? 'bg-transparent text-white border-b border-white/10'
          : 'bg-white/96 backdrop-blur-md text-[#17243A] border-b border-[#E3EAF3] shadow-[0_1px_0_rgba(18,59,120,0.04)]'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-8">
        {/* Brand */}
        <Link
          to="/"
          className={`group flex flex-col leading-none shrink-0 transition-colors ${
            transparent ? 'text-white' : 'text-[#123B78]'
          }`}
        >
          <span className="font-display text-[1.6rem] font-normal tracking-tight">CYF AVMCC</span>
          <span className={`text-[9px] font-semibold tracking-[0.22em] uppercase mt-1 ${transparent ? 'text-white/70' : 'text-[#6B7C93]'}`}>
            Christian Youth Fellowship
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-8" aria-label="Primary navigation">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `relative py-1 text-[13px] font-semibold tracking-wide whitespace-nowrap shrink-0 transition-colors ${
                  transparent
                    ? isActive
                      ? 'text-white'
                      : 'text-white/80 hover:text-white'
                    : isActive
                    ? 'text-[#123B78]'
                    : 'text-[#526075] hover:text-[#123B78]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {item.label}
                  <span
                    className={`absolute -bottom-1 left-0 h-[2px] rounded-full bg-current transition-all duration-200 ${
                      isActive ? 'w-full opacity-100' : 'w-0 opacity-0'
                    }`}
                  />
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Actions */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          {user ? (
            <Link
              to="/dashboard"
              className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#123B78] text-white hover:bg-[#081D3A] transition-colors shadow-sm whitespace-nowrap shrink-0"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className={`text-sm font-semibold whitespace-nowrap shrink-0 transition-colors px-2 py-2 ${
                  transparent ? 'text-white/90 hover:text-white' : 'text-[#17243A] hover:text-[#123B78]'
                }`}
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className={`px-5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-all duration-200 shadow-sm ${
                  transparent
                    ? 'bg-white text-[#123B78] hover:bg-[#F0F5FC]'
                    : 'bg-[#123B78] text-white hover:bg-[#081D3A]'
                }`}
              >
                Join CYF
              </Link>
            </>
          )}
        </div>

        {/* Mobile trigger */}
        <button
          type="button"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMobileOpen((o) => !o)}
          className={`md:hidden p-2 rounded-lg min-h-[44px] min-w-[44px] inline-flex items-center justify-center transition-colors ${
            transparent ? 'text-white hover:bg-white/10' : 'text-[#17243A] hover:bg-[#F5F8FC]'
          }`}
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="md:hidden bg-white border-b border-[#E3EAF3] px-4 py-5 space-y-1 text-[#17243A] shadow-lg"
          >
            <Link to="/" className="block px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#F5F8FC]">
              Home
            </Link>
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="block px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#F5F8FC]"
              >
                {item.label}
              </Link>
            ))}
            <Link to="/chaplain" className="block px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#F5F8FC]">
              Chaplaincy & Leadership
            </Link>
            <Link to="/sermons" className="block px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#F5F8FC]">
              Sermon Library
            </Link>
            <Link to="/contact" className="block px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#F5F8FC]">
              Contact
            </Link>
            <div className="pt-4 border-t border-[#E3EAF3] flex items-center gap-3">
              {user ? (
                <Link
                  to="/dashboard"
                  className="w-full text-center px-4 py-3 rounded-xl text-sm font-semibold bg-[#123B78] text-white"
                >
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="flex-1 text-center px-4 py-3 rounded-xl text-sm font-semibold border border-[#D5E2F2] text-[#123B78]"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="flex-1 text-center px-4 py-3 rounded-xl text-sm font-semibold bg-[#123B78] text-white"
                  >
                    Join CYF
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
