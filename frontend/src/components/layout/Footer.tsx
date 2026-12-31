import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { contentService } from '../../services/content.service';
import { CyfLogo } from '../common/CyfLogo';
import type { SiteSettings } from '../../types';

const DEFAULTS: SiteSettings = {
  church_name: 'CYF AVMCC',
  fellowship_name: 'Christian Youth Fellowship',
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
  const [settings, setSettings] = useState<SiteSettings>(DEFAULTS);

  useEffect(() => {
    contentService.getSiteSettings().then(setSettings).catch(() => undefined);
  }, []);

  return (
    <footer className="bg-[var(--color-primary-tint)] text-[var(--color-ink)] border-t border-[var(--color-line-blue)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-10">
          <div className="sm:col-span-2 md:col-span-4 space-y-4">
            <div className="flex items-center gap-3.5">
              <CyfLogo size={46} />
              <div>
                <Link to="/" className="font-display text-2xl font-extrabold tracking-tight text-[var(--color-primary)] block leading-tight">
                  {settings.church_name}
                </Link>
                <p className="text-[11px] font-bold tracking-[0.08em] uppercase text-[var(--color-ink-subtle)] mt-0.5">
                  {settings.fellowship_name}
                </p>
              </div>
            </div>
            <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed max-w-sm">
              {settings.tagline}
            </p>
            {settings.service_times && (
              <p className="text-xs font-medium text-[var(--color-ink-subtle)] leading-relaxed">
                {settings.service_times}
              </p>
            )}
          </div>

          <div className="md:col-span-2 space-y-3">
            <h4 className="font-sans text-xs font-bold tracking-[0.1em] uppercase text-[var(--color-ink)]">
              Fellowship
            </h4>
            <ul className="space-y-2.5 text-sm text-[var(--color-ink-muted)]">
              <li><Link to="/about" className="hover:text-[var(--color-primary)] transition-colors">About CYF</Link></li>
              <li><Link to="/chaplain" className="hover:text-[var(--color-primary)] transition-colors">Current Chaplain</Link></li>
              <li><Link to="/leadership" className="hover:text-[var(--color-primary)] transition-colors">Leadership Archive</Link></li>
              <li><Link to="/families" className="hover:text-[var(--color-primary)] transition-colors">Our Families</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="font-sans text-xs font-bold tracking-[0.1em] uppercase text-[var(--color-ink)]">
              Life &amp; Resources
            </h4>
            <ul className="space-y-2.5 text-sm text-[var(--color-ink-muted)]">
              <li><Link to="/events" className="hover:text-[var(--color-primary)] transition-colors">Events Calendar</Link></li>
              <li><Link to="/announcements" className="hover:text-[var(--color-primary)] transition-colors">Announcements</Link></li>
              <li><Link to="/memories" className="hover:text-[var(--color-primary)] transition-colors">Memories Gallery</Link></li>
              <li><Link to="/resources" className="hover:text-[var(--color-primary)] transition-colors">Bulletins &amp; Resources</Link></li>
              <li><Link to="/sermons" className="hover:text-[var(--color-primary)] transition-colors">Sermon Library</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="font-sans text-xs font-bold tracking-[0.1em] uppercase text-[var(--color-ink)]">
              Connect
            </h4>
            <ul className="space-y-2.5 text-sm text-[var(--color-ink-muted)]">
              <li><Link to="/contact" className="hover:text-[var(--color-primary)] transition-colors">Contact Fellowship</Link></li>
              <li><Link to="/login" className="hover:text-[var(--color-primary)] transition-colors">Member Sign In</Link></li>
              <li><Link to="/register" className="hover:text-[var(--color-primary)] transition-colors">Join CYF AVMCC</Link></li>
              {settings.contact_email && (
                <li className="text-xs font-medium text-[var(--color-ink-subtle)] pt-2 break-all">
                  {settings.contact_email}
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[var(--color-line-blue)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[var(--color-ink-subtle)]">
          <p>© {new Date().getFullYear()} Christian Youth Fellowship, AVMCC. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link to="/about" className="hover:text-[var(--color-primary)] transition-colors">Member Privacy &amp; Charter</Link>
            <Link to="/contact" className="hover:text-[var(--color-primary)] transition-colors">Support</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
