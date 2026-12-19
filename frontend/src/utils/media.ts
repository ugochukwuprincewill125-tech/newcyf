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
 * - Absolute URLs (Cloudinary, S3) are already correct.
 */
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

/** Admin Images tab slot for each family card, used when the family has no banner. */
const FAMILY_SLOT_KEYS: Record<string, string> = {
  agape: 'family_agape',
  'gods-favor': 'family_gods_favor',
  'lords-favour': 'family_gods_favor',
  faith: 'family_faith',
  jesus: 'family_jesus',
  triumphant: 'family_jesus',
};

export function familySlotKey(slug?: string | null): string {
  return slug ? FAMILY_SLOT_KEYS[slug] || '' : '';
}

export function resolveFamilyImage(src?: string | null): string {
  return resolveImageUrl(src);
}

/**
 * Turn a pasted video link into something the browser can play.
 * YouTube and Vimeo links become embeddable iframe URLs; direct video files play in <video>.
 */
export function getVideoPlayback(url?: string | null): { kind: 'embed' | 'file' | 'link'; src: string } | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') return { kind: 'embed', src: `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}` };
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const id = u.searchParams.get('v') || (u.pathname.startsWith('/embed/') ? u.pathname.split('/')[2] : u.pathname.startsWith('/shorts/') ? u.pathname.split('/')[2] : '');
      if (id) return { kind: 'embed', src: `https://www.youtube-nocookie.com/embed/${id}` };
    }
    if (host === 'vimeo.com') {
      const id = u.pathname.split('/').filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) return { kind: 'embed', src: `https://player.vimeo.com/video/${id}` };
    }
    if (/\.(mp4|webm|ogg)$/i.test(u.pathname)) return { kind: 'file', src: url };
    return { kind: 'link', src: url };
  } catch {
    return null;
  }
}
