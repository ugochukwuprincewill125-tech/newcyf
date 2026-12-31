import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { contentService } from '../services/content.service';
import { resolveImageUrl } from '../utils/media';
import type { SiteImageSlot } from '../types';

const CACHE_KEY = 'cyf_site_images_cache_v2';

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
  return readCachedSlots();
}

export function SiteImagesProvider({ children }: { children: React.ReactNode }) {
  const [slots, setSlots] = useState<SiteImageSlot[]>(() => readInitialSlots());
  const [loading, setLoading] = useState(() => readInitialSlots().length === 0);

  const persistSlots = useCallback((next: SiteImageSlot[]) => {
    setSlots(next);
    writeCachedSlots(next);
  }, []);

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

  // Preload the active admin-uploaded hero image immediately to avoid first-paint delay.
  useEffect(() => {
    const heroSlot = slots.find((item) => item.key === 'landing_hero');
    const heroUrl = resolveImageUrl(heroSlot?.image_url);
    if (!heroUrl || typeof document === 'undefined') return;
    const existing = document.querySelector<HTMLLinkElement>('link[data-cyf-hero-preload="true"]');
    if (existing && existing.href === heroUrl) return;
    if (existing) existing.remove();
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = heroUrl;
    link.setAttribute('fetchpriority', 'high');
    link.setAttribute('data-cyf-hero-preload', 'true');
    document.head.appendChild(link);
  }, [slots]);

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
    () => ({ slots, loading, imageFor, refresh, upload, reset }),
    [slots, loading, imageFor, refresh, upload, reset]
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
