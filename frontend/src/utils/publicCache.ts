/**
 * Lightweight stale-while-revalidate cache and in-flight request deduplicator
 * for public, non-sensitive landing-page data.
 *
 * Repeat visitors see previously cached content and admin-uploaded image URLs
 * immediately (0 ms wait even when the free-tier backend is asleep), while fresh
 * updates are fetched in the background and replace the cache automatically.
 */

const CACHE_PREFIX = 'cyf_public_cache_v2:';
const IN_MEMORY_CACHE = new Map<string, { data: unknown; savedAt: number }>();
const IN_FLIGHT_REQUESTS = new Map<string, Promise<unknown>>();

export const PUBLIC_CACHE_KEYS = {
  landing: 'landing',
  siteSettings: 'site_settings',
  families: 'families',
  chaplain: 'current_chaplain',
  leadersCurrent: 'leaders_current',
  eventsUpcoming: 'events_upcoming',
  announcements: 'announcements',
  galleryAlbums: 'gallery_albums',
} as const;

export function readPublicCache<T>(key: string): T | null {
  const mem = IN_MEMORY_CACHE.get(key);
  if (mem) return mem.data as T;
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { data?: T; savedAt?: number };
    if (!parsed || !('data' in parsed)) return null;
    IN_MEMORY_CACHE.set(key, { data: parsed.data, savedAt: parsed.savedAt || Date.now() });
    return parsed.data as T;
  } catch {
    return null;
  }
}

export function writePublicCache<T>(key: string, data: T): void {
  const savedAt = Date.now();
  IN_MEMORY_CACHE.set(key, { data, savedAt });
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify({ data, savedAt }));
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}

export function isCacheFresh(key: string, maxAgeMs: number): boolean {
  const mem = IN_MEMORY_CACHE.get(key);
  if (mem && Date.now() - mem.savedAt < maxAgeMs) return true;
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { savedAt?: number };
    return Boolean(parsed?.savedAt && Date.now() - parsed.savedAt < maxAgeMs);
  } catch {
    return false;
  }
}

/** Invalidate cached public entries immediately after an admin edit/upload/delete. */
export function invalidatePublicClientCache(keys?: readonly string[]): void {
  const targets = keys ? new Set(keys) : null;
  if (!targets) {
    IN_MEMORY_CACHE.clear();
  } else {
    targets.forEach((k) => IN_MEMORY_CACHE.delete(k));
  }
  if (typeof window === 'undefined') return;
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const storageKey = window.localStorage.key(i);
      if (!storageKey || !storageKey.startsWith(CACHE_PREFIX)) continue;
      const shortKey = storageKey.slice(CACHE_PREFIX.length);
      if (!targets || targets.has(shortKey)) {
        toRemove.push(storageKey);
      }
    }
    toRemove.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Ignore storage access errors.
  }
}

/** Share a single in-flight promise when multiple components request the same resource simultaneously. */
export function dedupeRequest<T>(key: string, factory: () => Promise<T>): Promise<T> {
  const existing = IN_FLIGHT_REQUESTS.get(key);
  if (existing) return existing as Promise<T>;
  const promise = factory().finally(() => {
    IN_FLIGHT_REQUESTS.delete(key);
  });
  IN_FLIGHT_REQUESTS.set(key, promise);
  return promise;
}
