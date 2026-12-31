import type { CSSProperties } from 'react';

export type FamilyKey = 'agape' | 'lords-favour' | 'triumphant' | 'faith' | 'default';

export interface FamilyTheme {
  key: FamilyKey;
  label: string;
  months: string;
  /** Primary strong family colour. */
  color: string;
  /** Darker shade for gradients and emphasis. */
  dark: string;
  /** Deepest shade for text/ink on light surfaces. */
  darker: string;
  /** Lighter shade for highlights. */
  light: string;
  /** Very light tinted surface. */
  soft: string;
  /** Slightly stronger tinted surface. */
  softAlt: string;
  /** Hairline border tint. */
  border: string;
  /** Focus ring tint. */
  ring: string;
  /** Readable text on a solid `color` surface. */
  contrastText: string;
  /** Readable text on the family hero/sidebar gradient. */
  onHero: string;
  /** Muted text on the family hero/sidebar. */
  onHeroMuted: string;
  /** Translucent overlay on the family hero/sidebar. */
  onHeroSoft: string;
  /** Accent text on white / soft surfaces. */
  mutedText: string;
  /** Strong body ink for tinted panels. */
  ink: string;
  /** Soft coloured shadow glow. */
  glow: string;
  heroGradient: string;
  actionGradient: string;
  sidebarGradient: string;
}

const DEFAULT_THEME: FamilyTheme = {
  key: 'default',
  label: 'CYF AVMCC',
  months: '',
  color: '#0012D8',
  dark: '#0106B7',
  darker: '#020284',
  light: '#1A2EFF',
  soft: '#ECEEFF',
  softAlt: '#D7DCFF',
  border: '#C5CCFF',
  ring: '#0012D8',
  contrastText: '#FFFFFF',
  onHero: '#FFFFFF',
  onHeroMuted: 'rgba(255,255,255,0.84)',
  onHeroSoft: 'rgba(255,255,255,0.16)',
  mutedText: '#0012D8',
  ink: '#0B102E',
  glow: 'rgba(0,18,216,0.32)',
  heroGradient: 'linear-gradient(135deg, #020284 0%, #0106B7 45%, #0012D8 82%, #1A2EFF 100%)',
  actionGradient: 'linear-gradient(135deg, #0012D8 0%, #0106B7 100%)',
  sidebarGradient: 'linear-gradient(180deg, #020284 0%, #0106B7 55%, #0012D8 100%)',
};

const FAMILY_THEMES: Record<Exclude<FamilyKey, 'default'>, FamilyTheme> = {
  agape: {
    key: 'agape',
    label: 'Agape',
    months: 'January – March',
    color: '#166534',
    dark: '#14532D',
    darker: '#052E16',
    light: '#22C55E',
    soft: '#ECFDF3',
    softAlt: '#D1FAE5',
    border: '#A7F3D0',
    ring: '#34D399',
    contrastText: '#FFFFFF',
    onHero: '#FFFFFF',
    onHeroMuted: 'rgba(255,255,255,0.78)',
    onHeroSoft: 'rgba(255,255,255,0.14)',
    mutedText: '#166534',
    ink: '#052E16',
    glow: 'rgba(22,101,52,0.35)',
    heroGradient: 'linear-gradient(135deg, #052E16 0%, #166534 55%, #16A34A 100%)',
    actionGradient: 'linear-gradient(135deg, #16A34A 0%, #166534 100%)',
    sidebarGradient: 'linear-gradient(180deg, #052E16 0%, #14532D 55%, #166534 100%)',
  },
  'lords-favour': {
    key: 'lords-favour',
    label: "Lord's Favour",
    months: 'April – June',
    color: '#EAB308',
    dark: '#CA8A04',
    darker: '#854D0E',
    light: '#FDE047',
    soft: '#FEFCE8',
    softAlt: '#FEF08A',
    border: '#FDE68A',
    ring: '#FACC15',
    contrastText: '#3F2D00',
    onHero: '#422006',
    onHeroMuted: 'rgba(66,32,6,0.75)',
    onHeroSoft: 'rgba(66,32,6,0.12)',
    mutedText: '#854D0E',
    ink: '#422006',
    glow: 'rgba(234,179,8,0.35)',
    heroGradient: 'linear-gradient(135deg, #FEF08A 0%, #FACC15 45%, #EAB308 100%)',
    actionGradient: 'linear-gradient(135deg, #FACC15 0%, #EAB308 100%)',
    sidebarGradient: 'linear-gradient(180deg, #FDE047 0%, #FACC15 50%, #EAB308 100%)',
  },
  triumphant: {
    key: 'triumphant',
    label: 'Triumphant',
    months: 'July – September',
    color: '#1D4ED8',
    dark: '#1E3A8A',
    darker: '#172554',
    light: '#3B82F6',
    soft: '#EFF6FF',
    softAlt: '#DBEAFE',
    border: '#BFDBFE',
    ring: '#60A5FA',
    contrastText: '#FFFFFF',
    onHero: '#FFFFFF',
    onHeroMuted: 'rgba(255,255,255,0.80)',
    onHeroSoft: 'rgba(255,255,255,0.14)',
    mutedText: '#1E40AF',
    ink: '#172554',
    glow: 'rgba(29,78,216,0.35)',
    heroGradient: 'linear-gradient(135deg, #172554 0%, #1D4ED8 55%, #3B82F6 100%)',
    actionGradient: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)',
    sidebarGradient: 'linear-gradient(180deg, #172554 0%, #1E3A8A 55%, #1D4ED8 100%)',
  },
  faith: {
    key: 'faith',
    label: 'Faith Family',
    months: 'October – December',
    color: '#DC2626',
    dark: '#991B1B',
    darker: '#450A0A',
    light: '#EF4444',
    soft: '#FEF2F2',
    softAlt: '#FEE2E2',
    border: '#FECACA',
    ring: '#F87171',
    contrastText: '#FFFFFF',
    onHero: '#FFFFFF',
    onHeroMuted: 'rgba(255,255,255,0.80)',
    onHeroSoft: 'rgba(255,255,255,0.14)',
    mutedText: '#B91C1C',
    ink: '#450A0A',
    glow: 'rgba(220,38,38,0.35)',
    heroGradient: 'linear-gradient(135deg, #450A0A 0%, #DC2626 55%, #EF4444 100%)',
    actionGradient: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
    sidebarGradient: 'linear-gradient(180deg, #450A0A 0%, #991B1B 55%, #DC2626 100%)',
  },
};

/*
 * Slugs are the stable identifier. We accept the current backend slugs
 * (agape / gods-favor / faith / jesus) as aliases of the final family set so
 * existing members immediately receive the correct official colour without a
 * database migration. New slugs are supported too.
 */
const FAMILY_ALIASES: Record<string, Exclude<FamilyKey, 'default'>> = {
  agape: 'agape',
  love: 'agape',
  'lords-favour': 'lords-favour',
  lordsfavour: 'lords-favour',
  'lord-favour': 'lords-favour',
  favour: 'lords-favour',
  'gods-favor': 'lords-favour',
  'gods-favour': 'lords-favour',
  'lords-favor': 'lords-favour',
  triumphant: 'triumphant',
  jesus: 'triumphant',
  faith: 'faith',
};

function normalizeKey(value?: string | null): string {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/['\u2019]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function canonicalFamilyKey(value?: string | null): Exclude<FamilyKey, 'default'> | null {
  const normalized = normalizeKey(value);
  if (!normalized) return null;
  const direct = FAMILY_ALIASES[normalized];
  if (direct) return direct;
  // Tolerate "...-family" suffixes and prefixes (e.g. "agape-family").
  const withoutFamily = normalized.replace(/-family$/, '').replace(/^family-/, '');
  return FAMILY_ALIASES[withoutFamily] || null;
}

function normalizeHex(hex?: string | null): string | null {
  if (!hex) return null;
  const v = hex.trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v) ? v : null;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const n = normalizeHex(hex);
  if (!n) return null;
  const h = n.length === 4 ? '#' + n.slice(1).split('').map((c) => c + c).join('') : n;
  const num = parseInt(h.slice(1), 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${[clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** Mix a colour towards white. `amount` 0..1 (1 = white). */
function tint(hex: string, amount: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  return rgbToHex(
    rgb.r + (255 - rgb.r) * amount,
    rgb.g + (255 - rgb.g) * amount,
    rgb.b + (255 - rgb.b) * amount,
  );
}

/** Mix a colour towards black. `amount` 0..1 (1 = black). */
function shade(hex: string, amount: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  return rgbToHex(rgb.r * (1 - amount), rgb.g * (1 - amount), rgb.b * (1 - amount));
}

function contrastText(hex: string): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return '#FFFFFF';
  const toL = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const L = 0.2126 * toL(rgb.r) + 0.7152 * toL(rgb.g) + 0.0722 * toL(rgb.b);
  return L > 0.5 ? '#2A2208' : '#FFFFFF';
}

function buildThemeFromColor(hex: string, label: string): FamilyTheme {
  const color = normalizeHex(hex) || DEFAULT_THEME.color;
  const dark = shade(color, 0.28);
  const darker = shade(color, 0.6);
  const light = tint(color, 0.22);
  const onHero = contrastText(dark);
  return {
    key: 'default',
    label,
    months: '',
    color,
    dark,
    darker,
    light,
    soft: tint(color, 0.92),
    softAlt: tint(color, 0.82),
    border: tint(color, 0.7),
    ring: tint(color, 0.35),
    contrastText: contrastText(color),
    onHero,
    onHeroMuted: onHero === '#FFFFFF' ? 'rgba(255,255,255,0.8)' : 'rgba(42,34,8,0.75)',
    onHeroSoft: onHero === '#FFFFFF' ? 'rgba(255,255,255,0.14)' : 'rgba(42,34,8,0.12)',
    mutedText: shade(color, 0.2),
    ink: darker,
    glow: `${color}55`,
    heroGradient: `linear-gradient(135deg, ${darker} 0%, ${color} 55%, ${light} 100%)`,
    actionGradient: `linear-gradient(135deg, ${light} 0%, ${color} 100%)`,
    sidebarGradient: `linear-gradient(180deg, ${darker} 0%, ${dark} 55%, ${color} 100%)`,
  };
}

export interface ResolveFamilyThemeOptions {
  family_slug?: string | null;
  family_name?: string | null;
  family_color?: string | null;
}

export function resolveFamilyTheme(opts: ResolveFamilyThemeOptions): FamilyTheme {
  const key = canonicalFamilyKey(opts.family_slug) || canonicalFamilyKey(opts.family_name);
  if (key) {
    // Always use the official palette for known families so stale database
    // colours cannot override the final family identity.
    return FAMILY_THEMES[key];
  }
  const apiColor = normalizeHex(opts.family_color);
  if (apiColor) {
    return buildThemeFromColor(apiColor, opts.family_name?.trim() || 'Family');
  }
  return DEFAULT_THEME;
}

export function themeToCssVars(theme: FamilyTheme): CSSProperties {
  const vars: Record<string, string> = {
    '--family-color': theme.color,
    '--family-dark': theme.dark,
    '--family-darker': theme.darker,
    '--family-light': theme.light,
    '--family-soft': theme.soft,
    '--family-soft-alt': theme.softAlt,
    '--family-border': theme.border,
    '--family-ring': theme.ring,
    '--family-contrast': theme.contrastText,
    '--family-on-hero': theme.onHero,
    '--family-on-hero-muted': theme.onHeroMuted,
    '--family-on-hero-soft': theme.onHeroSoft,
    '--family-muted': theme.mutedText,
    '--family-ink': theme.ink,
    '--family-glow': theme.glow,
    '--family-hero-gradient': theme.heroGradient,
    '--family-action-gradient': theme.actionGradient,
    '--family-sidebar-gradient': theme.sidebarGradient,
  };
  return vars as unknown as CSSProperties;
}

export function getFamilyPresetBySlug(slug?: string | null): FamilyTheme {
  const key = canonicalFamilyKey(slug);
  return key ? FAMILY_THEMES[key] : DEFAULT_THEME;
}

export const FAMILY_PRESETS = FAMILY_THEMES;
export const DEFAULT_FAMILY_THEME = DEFAULT_THEME;
