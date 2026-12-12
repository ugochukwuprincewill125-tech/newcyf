const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/+$/, '');

function apiOrigin(): string {
  if (!/^https?:\/\//i.test(API_BASE_URL)) return '';
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return '';
  }
}

/**
 * Resolve image URLs coming from the API or hardcoded components.
 *
 * - `/src/assets/images/...` came from the local preview database. Vite does
 *   not ship that folder in a production build, so point it at `public/images`.
 * - Relative `/media/...` or `/static/...` URLs must hit the Django backend,
 *   not the frontend host.
 * - Absolute URLs are already correct.
 */
// Matches the artwork used by the local preview seed for each family.
const FAMILY_FALLBACK_IMAGES: Record<string, string> = {
  agape: '/images/about_cyf_community_1796881313058.jpg',
  'gods-favor': '/images/family_worship_gathering_1796881311607.jpg',
  faith: '/images/memories_retreat_fellowship_1796881310986.jpg',
  jesus: '/images/hero_cyf_fellowship_1796881309648.jpg',
};

export function resolveFamilyImage(src?: string | null, slug?: string | null): string {
  return resolveImageUrl(src) || (slug ? FAMILY_FALLBACK_IMAGES[slug] || '' : '');
}

export function resolveImageUrl(src?: string | null): string {
  const value = (src || '').trim();
  if (!value) return '';

  if (value.startsWith('/src/assets/images/')) {
    return `/images/${value.slice('/src/assets/images/'.length)}`;
  }

  if (/^\/(media|static)\//.test(value) || /^(media|static)\//.test(value)) {
    const origin = apiOrigin();
    if (origin) {
      return `${origin}${value.startsWith('/') ? value : `/${value}`}`;
    }
  }

  return value;
}
