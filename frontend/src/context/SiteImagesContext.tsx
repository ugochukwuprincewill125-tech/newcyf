import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { contentService } from '../services/content.service';
import type { SiteImageSlot } from '../types';

interface SiteImagesContextValue {
  slots: SiteImageSlot[];
  loading: boolean;
  /** Custom image for a slot, or the given fallback, or the slot default. */
  imageFor: (key: string, fallback?: string) => string;
  refresh: () => Promise<void>;
  upload: (key: string, file: File) => Promise<SiteImageSlot>;
  reset: (key: string) => Promise<SiteImageSlot>;
}

const SiteImagesContext = createContext<SiteImagesContextValue | null>(null);

export function SiteImagesProvider({ children }: { children: React.ReactNode }) {
  const [slots, setSlots] = useState<SiteImageSlot[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      setSlots(await contentService.listSiteImages());
    } catch {
      // Keep the built-in images when the request fails.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const imageFor = useCallback(
    (key: string, fallback?: string) => {
      const slot = slots.find((item) => item.key === key);
      if (slot?.image_url) return slot.image_url;
      return fallback || slot?.default_url || '';
    },
    [slots]
  );

  const replaceSlot = useCallback((slot: SiteImageSlot) => {
    setSlots((prev) => {
      const exists = prev.some((item) => item.key === slot.key);
      if (!exists) return [...prev, slot];
      return prev.map((item) => (item.key === slot.key ? slot : item));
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

/** Site image URL for a slot. Safe on pages without the provider. */
export function useSiteImage(key: string, fallback?: string): string {
  const ctx = useContext(SiteImagesContext);
  if (!ctx) return fallback || '';
  return ctx.imageFor(key, fallback);
}
