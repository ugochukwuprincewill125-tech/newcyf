const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/+$/, '');

function apiOrigin(): string {
  if (!/^https?:\/\//i.test(API_BASE_URL)) return '';
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return '';
  }
}

const LEGACY_GENERATED_PATTERN = /(?:^\/src\/assets\/images\/|17968813\d{5}\.jpg)/i;

/**
 * Resolve image URLs coming from the API.
 *
 * - Legacy generated placeholder paths are intentionally stripped so they never render.
 * - Relative `/media/...`, `/static/...`, or `/uploads/...` URLs are resolved cleanly.
 * - Cloudinary URLs receive automatic format/quality optimization (`f_auto,q_auto`).
 */
export function resolveImageUrl(src?: string | null): string {
  const value = (src || '').trim();
  if (!value) return '';

  if (LEGACY_GENERATED_PATTERN.test(value)) {
    return '';
  }

  if (/^\/(media|static)\//.test(value) || /^(media|static)\//.test(value)) {
    const origin = apiOrigin();
    if (origin) {
      return `${origin}${value.startsWith('/') ? value : `/${value}`}`;
    }
  }

  if (/^https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//i.test(value) && !/\/upload\/[^/]*(?:f_auto|q_auto)/.test(value)) {
    return value.replace('/image/upload/', '/image/upload/f_auto,q_auto/');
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
