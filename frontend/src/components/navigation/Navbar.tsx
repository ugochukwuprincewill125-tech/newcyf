import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { EASE_EDITORIAL } from '../common/MotionPrimitives';
import { CyfLogo } from '../common/CyfLogo';

export function Navbar() {
  const { user } = useAuth();
  const location = useLocation();
  const reduced = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const navLinks = [
    { to: '/about', label: 'About' },
    { to: '/families', label: 'Families' },
    { to: '/events', label: 'Events' },
    { to: '/memories', label: 'Memories' },
    { to: '/resources', label: 'Resources' },
  ];

  const mobileExtraLinks = [
    { to: '/chaplain', label: 'Chaplaincy & Leadership' },
    { to: '/sermons', label: 'Sermon Library' },
    { to: '/announcements', label: 'Announcements' },
    { to: '/contact', label: 'Contact' },
  ];

  return (
    <header
      className={`sticky top-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md text-[var(--color-ink)] transition-all duration-200 ${
        scrolled
          ? 'border-b border-[var(--color-line)] shadow-[0_6px_24px_-16px_rgba(11,16,46,0.16)]'
          : 'border-b border-[var(--color-line)]/70'
      }`}
    >
      <div
        className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8 transition-all duration-200 ${
          scrolled ? 'h-[60px]' : 'h-[72px]'
        }`}
      >
        {/* Zone 1: Brand logo & wordmark */}
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 font-display font-extrabold tracking-tight text-[var(--color-primary)] whitespace-nowrap shrink-0 transition-all duration-200 hover:text-[var(--color-primary-hover)] origin-left"
          style={{ fontSize: scrolled ? '1.15rem' : '1.28rem' }}
        >
          <CyfLogo size={scrolled ? 32 : 38} className="transition-all duration-200" />
          <span>CYF AVMCC</span>
        </Link>

        {/* Zone 2: Desktop primary navigation */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `group relative py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-200 ${
                  isActive
                    ? 'text-[var(--color-primary)]'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {item.label}
                  {isActive ? (
                    <motion.span
                      layoutId="cyf-nav-underline"
                      transition={{ duration: reduced ? 0 : 0.25, ease: EASE_EDITORIAL }}
                      className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[var(--color-primary)]"
                    />
                  ) : (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[var(--color-primary)]/40 origin-left scale-x-0 transition-transform duration-200 ease-out group-hover:scale-x-100" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Auth & primary action */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          {user ? (
            <Link
              to="/dashboard"
              className="btn-primary px-5 py-2.5 text-sm"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="btn-ghost px-3.5 py-2 text-sm text-[var(--color-ink-muted)] hover:text-[var(--color-primary)]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="btn-primary px-5 py-2.5 text-sm"
              >
                Join CYF
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          onClick={() => setMobileOpen((o) => !o)}
          className="md:hidden p-2 rounded-xl min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[var(--color-ink)] hover:bg-[var(--color-primary-tint)] hover:text-[var(--color-primary)] transition-colors"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: reduced ? 0 : 0.22, ease: EASE_EDITORIAL }}
            className="md:hidden bg-white border-b border-[var(--color-line)] px-4 pt-3 pb-5 text-[var(--color-ink)] shadow-[0_18px_40px_-20px_rgba(11,16,46,0.22)] max-h-[calc(100vh-64px)] overflow-y-auto"
          >
            <div className="space-y-1">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `flex items-center px-3.5 py-3 rounded-xl text-sm font-semibold min-h-[44px] transition-colors ${
                    isActive
                      ? 'bg-[var(--color-primary-tint)] text-[var(--color-primary)]'
                      : 'text-[var(--color-ink)] hover:bg-[var(--color-primary-tint)]/60'
                  }`
                }
              >
                Home
              </NavLink>
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center px-3.5 py-3 rounded-xl text-sm font-semibold min-h-[44px] transition-colors ${
                      isActive
                        ? 'bg-[var(--color-primary-tint)] text-[var(--color-primary)]'
                        : 'text-[var(--color-ink)] hover:bg-[var(--color-primary-tint)]/60'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>

            <div className="my-3 border-t border-[var(--color-line)]" />

            <div className="space-y-0.5">
              {mobileExtraLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center px-3.5 py-2.5 rounded-xl text-sm font-medium min-h-[42px] transition-colors ${
                      isActive
                        ? 'bg-[var(--color-primary-tint)] text-[var(--color-primary)]'
                        : 'text-[var(--color-ink-muted)] hover:bg-[var(--color-primary-tint)]/60 hover:text-[var(--color-ink)]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t border-[var(--color-line)] flex items-center gap-3">
              {user ? (
                <Link to="/dashboard" className="btn-primary w-full min-h-[44px]">
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" className="btn-outline flex-1 min-h-[44px]">
                    Sign In
                  </Link>
                  <Link to="/register" className="btn-primary flex-1 min-h-[44px]">
                    Join CYF
                  </Link>
                </>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
