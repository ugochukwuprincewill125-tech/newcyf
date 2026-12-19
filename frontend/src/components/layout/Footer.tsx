import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { contentService } from '../../services/content.service';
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
    <footer className="bg-[#081D3A] text-white border-t border-white/10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-4 space-y-4">
            <div>
              <span className="font-display text-3xl font-normal tracking-tight text-white">{settings.church_name}</span>
              <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-white/55 mt-2">{settings.fellowship_name}</p>
            </div>
            <p className="text-sm text-white/75 leading-relaxed max-w-sm">{settings.tagline}</p>
            <p className="text-xs text-white/60 leading-relaxed">{settings.service_times}</p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h4 className="text-xs font-semibold tracking-[0.14em] uppercase text-white/60">Fellowship</h4>
            <ul className="space-y-2.5 text-sm text-white/78">
              <li><Link to="/about" className="hover:text-white transition-colors">About CYF</Link></li>
              <li><Link to="/chaplain" className="hover:text-white transition-colors">Current Chaplain</Link></li>
              <li><Link to="/leadership" className="hover:text-white transition-colors">Leadership Archive</Link></li>
              <li><Link to="/families" className="hover:text-white transition-colors">Our Families</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold tracking-[0.14em] uppercase text-white/60">Life & Resources</h4>
            <ul className="space-y-2.5 text-sm text-white/78">
              <li><Link to="/events" className="hover:text-white transition-colors">Events Calendar</Link></li>
              <li><Link to="/announcements" className="hover:text-white transition-colors">Announcements</Link></li>
              <li><Link to="/memories" className="hover:text-white transition-colors">Memories Gallery</Link></li>
              <li><Link to="/resources" className="hover:text-white transition-colors">Bulletins & Resources</Link></li>
              <li><Link to="/sermons" className="hover:text-white transition-colors">Sermon Library</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold tracking-[0.14em] uppercase text-white/60">Connect</h4>
            <ul className="space-y-2.5 text-sm text-white/78">
              <li><Link to="/contact" className="hover:text-white transition-colors">Contact Fellowship</Link></li>
              <li><Link to="/login" className="hover:text-white transition-colors">Member Sign In</Link></li>
              <li><Link to="/register" className="hover:text-white transition-colors">Join CYF AVMCC</Link></li>
              <li className="text-xs text-white/55 pt-2">{settings.contact_email}</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-white/55">
          <p>© {new Date().getFullYear()} Christian Youth Fellowship, AVMCC. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link to="/about" className="hover:text-white transition-colors">Member Privacy & Charter</Link>
            <Link to="/contact" className="hover:text-white transition-colors">Support</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
