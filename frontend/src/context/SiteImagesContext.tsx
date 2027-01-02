import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { contentService } from '../services/content.service';
import {
  buildResponsiveSrcSet,
  isCloudinaryImageUrl,
  resolveImageUrl,
  RESPONSIVE_SIZES,
} from '../utils/media';
import { invalidatePublicClientCache, PUBLIC_CACHE_KEYS, readPublicCache } from '../utils/publicCache';
import type { SiteImageSlot } from '../types';

const CACHE_KEY = 'cyf_site_images_cache_v2';
const HERO_PRELOAD_WIDTHS = [480, 768, 1200, 1600] as const;

function readCachedSlots(): SiteImageSlot[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCachedSlots(slots: SiteImageSlot[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(slots));
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

interface SiteImagesContextValue {
  slots: SiteImageSlot[];
  loading: boolean;
  /** Admin-uploaded image URL for a slot, or an empty string if none is uploaded. */
  imageFor: (key: string) => string;
  /** Raw un-resized URL for a slot so callers can build responsive `srcSet` strings. */
  rawImageFor: (key: string) => string;
  /** Hydrate slots directly from the bundled public-landing API response (avoids a duplicate request). */
  hydrateSlots: (next: SiteImageSlot[]) => void;
  refresh: () => Promise<void>;
  upload: (key: string, file: File) => Promise<SiteImageSlot>;
  reset: (key: string) => Promise<SiteImageSlot>;
}

const SiteImagesContext = createContext<SiteImagesContextValue | null>(null);

function readInitialSlots(): SiteImageSlot[] {
  if (typeof window === 'undefined') return [];
  const injected = (window as unknown as { __CYF_SITE_IMAGES__?: SiteImageSlot[] }).__CYF_SITE_IMAGES__;
  if (Array.isArray(injected)) {
    writeCachedSlots(injected);
    return injected;
  }
  const cached = readCachedSlots();
  if (cached.length > 0) return cached;
  const landing = readPublicCache<{ site_images?: SiteImageSlot[] }>(PUBLIC_CACHE_KEYS.landing);
  return Array.isArray(landing?.site_images) ? landing.site_images : [];
}

export function SiteImagesProvider({ children }: { children: React.ReactNode }) {
  const [slots, setSlots] = useState<SiteImageSlot[]>(() => readInitialSlots());
  const [loading, setLoading] = useState(() => readInitialSlots().length === 0);

  const persistSlots = useCallback((next: SiteImageSlot[]) => {
    setSlots(next);
    setLoading(false);
    writeCachedSlots(next);
  }, []);

  const hydrateSlots = useCallback(
    (next: SiteImageSlot[]) => {
      if (Array.isArray(next)) {
        persistSlots(next);
      }
    },
    [persistSlots]
  );

  const refresh = useCallback(async () => {
    try {
      const next = await contentService.listSiteImages();
      persistSlots(next);
    } catch {
      // Keep the last known admin-uploaded slots when offline.
    } finally {
      setLoading(false);
    }
  }, [persistSlots]);

  useEffect(() => {
    // On the homepage, HomePage fetches `/dashboard/public-landing/` which includes
    // `site_images` and calls `hydrateSlots()`, avoiding a duplicate cold-start request.
    if (typeof window !== 'undefined' && window.location.pathname === '/') {
      return;
    }
    void refresh();
  }, [refresh]);

  // Keep open tabs immediately synced when an admin replaces or removes an image.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onStorage = (event: StorageEvent) => {
      if (event.key !== CACHE_KEY) return;
      setSlots(readCachedSlots());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Preload the active admin-uploaded hero image using the EXACT same responsive
  // candidates as the hero `<img>` so the browser never downloads two different sizes.
  useEffect(() => {
    const heroSlot = slots.find((item) => item.key === 'landing_hero');
    const rawUrl = (heroSlot?.image_url || '').trim();
    if (!rawUrl || typeof document === 'undefined') return;
    const optimizedHeroUrl = resolveImageUrl(rawUrl, isCloudinaryImageUrl(rawUrl) ? { width: 1200 } : undefined);
    if (!optimizedHeroUrl) return;
    const existing = document.querySelector<HTMLLinkElement>('link[data-cyf-hero-preload="true"]');
    if (existing && existing.getAttribute('href') === optimizedHeroUrl) return;
    if (existing) existing.remove();
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = optimizedHeroUrl;
    const srcSet = buildResponsiveSrcSet(rawUrl, HERO_PRELOAD_WIDTHS);
    if (srcSet) {
      link.setAttribute('imagesrcset', srcSet);
      link.setAttribute('imagesizes', RESPONSIVE_SIZES.hero);
    }
    link.setAttribute('fetchpriority', 'high');
    link.setAttribute('data-cyf-hero-preload', 'true');
    document.head.appendChild(link);
  }, [slots]);

  const rawImageFor = useCallback(
    (key: string) => {
      const slot = slots.find((item) => item.key === key);
      return (slot?.image_url || '').trim();
    },
    [slots]
  );

  const imageFor = useCallback(
    (key: string) => {
      const slot = slots.find((item) => item.key === key);
      return resolveImageUrl(slot?.image_url);
    },
    [slots]
  );

  const replaceSlot = useCallback((slot: SiteImageSlot) => {
    setSlots((prev) => {
      const exists = prev.some((item) => item.key === slot.key);
      const next = exists
        ? prev.map((item) => (item.key === slot.key ? slot : item))
        : [...prev, slot];
      writeCachedSlots(next);
      return next;
    });
    invalidatePublicClientCache([PUBLIC_CACHE_KEYS.landing]);
  }, []);

  const upload = useCallback(
    async (key: string, file: File) => {
      const slot = await contentService.uploadSiteImage(key, file);
      replaceSlot(slot);
      return slot;
    },
    [replaceSlot]
  );

  const reset = useCallback(
    async (key: string) => {
      const slot = await contentService.resetSiteImage(key);
      replaceSlot(slot);
      return slot;
    },
    [replaceSlot]
  );

  const value = useMemo(
    () => ({ slots, loading, imageFor, rawImageFor, hydrateSlots, refresh, upload, reset }),
    [slots, loading, imageFor, rawImageFor, hydrateSlots, refresh, upload, reset]
  );

  return <SiteImagesContext.Provider value={value}>{children}</SiteImagesContext.Provider>;
}

export function useSiteImages(): SiteImagesContextValue {
  const ctx = useContext(SiteImagesContext);
  if (!ctx) throw new Error('useSiteImages must be used inside SiteImagesProvider');
  return ctx;
}

/** Admin-uploaded site image URL for a slot, or empty string when unset. */
export function useSiteImage(key: string): string {
  const ctx = useContext(SiteImagesContext);
  if (!ctx) return '';
  return ctx.imageFor(key);
}
