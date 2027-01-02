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
const CLOUDINARY_IMAGE_UPLOAD_PATTERN = /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/i;

/** Check whether a URL points to Cloudinary image delivery. */
export function isCloudinaryImageUrl(src?: string | null): boolean {
  const value = (src || '').trim();
  return Boolean(value && CLOUDINARY_IMAGE_UPLOAD_PATTERN.test(value));
}

/**
 * Resolve image URLs coming from the API.
 *
 * - Legacy generated placeholder paths are intentionally stripped so they never render.
 * - Relative `/media/...`, `/static/...`, or `/uploads/...` URLs are resolved cleanly.
 * - Cloudinary URLs receive automatic format/quality optimization (`f_auto,q_auto`) and
 *   optional responsive width capping (`c_limit,w_<width>`).
 */
export function resolveImageUrl(src?: string | null, options?: { width?: number }): string {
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

  const cldMatch = value.match(CLOUDINARY_IMAGE_UPLOAD_PATTERN);
  if (cldMatch) {
    const prefix = cldMatch[1];
    let rest = cldMatch[2];
    const width = options?.width && Number.isFinite(options.width) ? Math.round(options.width) : undefined;
    const desired = width ? `f_auto,q_auto,c_limit,w_${width}` : 'f_auto,q_auto';

    // Replace existing leading transformation segment when it contains optimization flags
    // (avoiding duplicating `f_auto,q_auto/` and keeping version segments like `v17123456/` intact).
    const firstSlash = rest.indexOf('/');
    const firstSegment = firstSlash >= 0 ? rest.slice(0, firstSlash) : '';
    const hasLeadingTransform =
      firstSegment.length > 0 &&
      !/^v\d+$/.test(firstSegment) &&
      /(?:^|,)(?:f_auto|q_auto|c_limit|c_fill|w_\d+|dpr_auto)(?:,|$)/.test(firstSegment);

    if (hasLeadingTransform) {
      rest = `${desired}/${rest.slice(firstSlash + 1)}`;
    } else {
      rest = `${desired}/${rest}`;
    }
    return `${prefix}${rest}`;
  }

  return value;
}

/**
 * Generate a responsive `srcSet` string for Cloudinary image URLs so mobile phones
 * download compact WebP/AVIF files instead of full-resolution multi-MB originals.
 */
export function buildResponsiveSrcSet(
  src?: string | null,
  widths: readonly number[] = [480, 768, 1200]
): string | undefined {
  const value = (src || '').trim();
  if (!value || LEGACY_GENERATED_PATTERN.test(value) || !isCloudinaryImageUrl(value)) {
    return undefined;
  }
  const uniqueWidths = Array.from(new Set(widths.map((w) => Math.round(w)).filter((w) => w > 0))).sort(
    (a, b) => a - b
  );
  if (uniqueWidths.length === 0) return undefined;
  return uniqueWidths.map((w) => `${resolveImageUrl(value, { width: w })} ${w}w`).join(', ');
}

/** Exact `sizes` presets matching the website's responsive layout containers. */
export const RESPONSIVE_SIZES = {
  hero: '(max-width: 1023px) 100vw, 50vw',
  collage: '(max-width: 1023px) 50vw, 25vw',
  about: '(max-width: 1023px) 100vw, 50vw',
  chaplain: '(max-width: 1023px) 384px, 384px',
  leaderAvatar: '96px',
  familyCard: '(max-width: 639px) 100vw, 192px',
  familyPageCard: '(max-width: 767px) 100vw, 50vw',
  eventFeatured: '(max-width: 1023px) 100vw, 58vw',
  gallery: '(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw',
  lightbox: '(max-width: 1023px) 100vw, 896px',
} as const;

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

export function resolveFamilyImage(src?: string | null, options?: { width?: number }): string {
  return resolveImageUrl(src, options);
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
