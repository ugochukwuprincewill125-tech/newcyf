import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { contentService } from '../../services/content.service';
import { PUBLIC_CACHE_KEYS, readPublicCache } from '../../utils/publicCache';
import { CyfLogo } from '../common/CyfLogo';
import type { SiteSettings } from '../../types';

const DEFAULTS: SiteSettings = {
  church_name: 'CYF AVMCC',
  fellowship_name: 'Cathedral Youth Fellowship',
  tagline: 'God is working. In us, with us and through us. A home for young believers to grow in Scripture, worship, and fellowship.',
  service_times: 'Weekly Youth Fellowship · Sundays 4:00 PM · AVMCC Sanctuary',
  venue: 'AVMCC Youth Chapel & Main Sanctuary',
  contact_email: 'fellowship@cyfavmcc.org',
  contact_phone: '',
  address: '',
  facebook_url: '',
  instagram_url: '',
  youtube_url: '',
};

export function Footer() {
  const [settings, setSettings] = useState<SiteSettings>(
    () => readPublicCache<SiteSettings>(PUBLIC_CACHE_KEYS.siteSettings) || DEFAULTS
  );

  useEffect(() => {
    // On the homepage, HomePage fetches `/dashboard/public-landing/` which includes
    // site_settings and populates the shared cache, avoiding a duplicate cold-start call.
    if (typeof window !== 'undefined' && window.location.pathname === '/') {
      const cached = readPublicCache<SiteSettings>(PUBLIC_CACHE_KEYS.siteSettings);
      if (cached) setSettings(cached);
      const onLandingSync = () => {
        const next = readPublicCache<SiteSettings>(PUBLIC_CACHE_KEYS.siteSettings);
        if (next) setSettings(next);
      };
      window.addEventListener('cyf-public-landing-updated', onLandingSync);
      return () => window.removeEventListener('cyf-public-landing-updated', onLandingSync);
    }
    contentService.getSiteSettings().then(setSettings).catch(() => undefined);
    return undefined;
  }, []);

  return (
    <footer className="bg-[var(--color-primary-tint)] text-[var(--color-ink)] border-t border-[var(--color-line-blue)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.9fr_1.1fr_1fr] gap-8 lg:gap-10">
          {/* Branding */}
          <div className="space-y-3 min-w-0">
            <div className="flex items-center gap-3">
              <CyfLogo size={42} />
              <div className="min-w-0">
                <Link
                  to="/"
                  className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--color-primary)] block leading-tight"
                >
                  {settings.church_name}
                </Link>
                <p className="text-[11px] font-bold tracking-[0.08em] uppercase text-[var(--color-ink-subtle)] mt-0.5 truncate">
                  {(settings.fellowship_name || 'Cathedral Youth Fellowship').replace(
                    /christian youth fellowship/gi,
                    'Cathedral Youth Fellowship'
                  )}
                </p>
              </div>
            </div>
            <p className="text-[13px] sm:text-sm text-[var(--color-ink-muted)] leading-relaxed max-w-sm">
              {settings.tagline}
            </p>
            {settings.service_times && (
              <p className="text-xs font-medium text-[var(--color-ink-subtle)] leading-relaxed">
                {settings.service_times}
              </p>
            )}
          </div>

          {/* Navigation groups: 2-column compact grid on mobile/tablet, 3 sibling columns on desktop */}
          <div className="grid grid-cols-2 lg:contents gap-x-6 gap-y-6">
            <div className="space-y-2.5 min-w-0">
              <h4 className="font-sans text-[11px] font-bold tracking-[0.1em] uppercase text-[var(--color-ink)]">
                Fellowship
              </h4>
              <ul className="space-y-2 text-[13px] sm:text-sm text-[var(--color-ink-muted)]">
                <li><Link to="/about" className="hover:text-[var(--color-primary)] transition-colors">About CYF</Link></li>
                <li><Link to="/chaplain" className="hover:text-[var(--color-primary)] transition-colors">Current Chaplain</Link></li>
                <li><Link to="/leadership" className="hover:text-[var(--color-primary)] transition-colors">Leadership Archive</Link></li>
                <li><Link to="/families" className="hover:text-[var(--color-primary)] transition-colors">Our Families</Link></li>
              </ul>
            </div>

            <div className="space-y-2.5 min-w-0">
              <h4 className="font-sans text-[11px] font-bold tracking-[0.1em] uppercase text-[var(--color-ink)]">
                Life &amp; Resources
              </h4>
              <ul className="space-y-2 text-[13px] sm:text-sm text-[var(--color-ink-muted)]">
                <li><Link to="/events" className="hover:text-[var(--color-primary)] transition-colors">Events Calendar</Link></li>
                <li><Link to="/announcements" className="hover:text-[var(--color-primary)] transition-colors">Announcements</Link></li>
                <li><Link to="/memories" className="hover:text-[var(--color-primary)] transition-colors">Memories Gallery</Link></li>
                <li><Link to="/resources" className="hover:text-[var(--color-primary)] transition-colors">Bulletins &amp; Resources</Link></li>
                <li><Link to="/sermons" className="hover:text-[var(--color-primary)] transition-colors">Sermon Library</Link></li>
              </ul>
            </div>

            <div className="col-span-2 lg:col-span-1 space-y-2.5 pt-4 border-t border-[var(--color-line-blue)]/70 lg:pt-0 lg:border-t-0 min-w-0">
              <h4 className="font-sans text-[11px] font-bold tracking-[0.1em] uppercase text-[var(--color-ink)]">
                Connect
              </h4>
              <ul className="grid grid-cols-2 lg:grid-cols-1 gap-x-6 gap-y-2 text-[13px] sm:text-sm text-[var(--color-ink-muted)]">
                <li><Link to="/contact" className="hover:text-[var(--color-primary)] transition-colors">Contact Fellowship</Link></li>
                <li><Link to="/login" className="hover:text-[var(--color-primary)] transition-colors">Member Sign In</Link></li>
                <li><Link to="/register" className="hover:text-[var(--color-primary)] transition-colors">Join CYF AVMCC</Link></li>
                {settings.contact_email && (
                  <li className="text-xs font-medium text-[var(--color-ink-subtle)] lg:pt-1.5 break-all self-center lg:self-auto">
                    {settings.contact_email}
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-5 border-t border-[var(--color-line-blue)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[var(--color-ink-subtle)]">
          <p>© {new Date().getFullYear()} Cathedral Youth Fellowship, AVMCC. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <Link to="/about" className="hover:text-[var(--color-primary)] transition-colors">Member Privacy &amp; Charter</Link>
            <Link to="/contact" className="hover:text-[var(--color-primary)] transition-colors">Support</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
