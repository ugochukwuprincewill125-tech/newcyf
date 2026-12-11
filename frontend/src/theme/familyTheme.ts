export type FamilyKey = 'agape' | 'gods-favor' | 'faith' | 'jesus' | 'default';

export interface FamilyTheme {
  key: FamilyKey;
  label: string;
  color: string;
  soft: string;
  softAlt: string;
  border: string;
  ring: string;
  contrastText: string;
  mutedText: string;
}

const DEFAULT_THEME: FamilyTheme = {
  key: 'default',
  label: 'CYF',
  color: '#123B78',
  soft: '#EEF4FC',
  softAlt: '#E3ECF8',
  border: '#C9D8EC',
  ring: '#3976D5',
  contrastText: '#FFFFFF',
  mutedText: '#123B78',
};

const FAMILY_THEMES: Record<Exclude<FamilyKey, 'default'>, FamilyTheme> = {
  agape: {
    key: 'agape',
    label: 'Agape',
    color: '#D4A017',
    soft: '#FFF9E6',
    softAlt: '#FBEFC2',
    border: '#F0DEA0',
    ring: '#E6B422',
    contrastText: '#3A2A00',
    mutedText: '#8A6508',
  },
  'gods-favor': {
    key: 'gods-favor',
    label: "God's Favor",
    color: '#C43A31',
    soft: '#FDF1F0',
    softAlt: '#F9DEDC',
    border: '#F0C9C6',
    ring: '#D9534C',
    contrastText: '#FFFFFF',
    mutedText: '#A12D26',
  },
  faith: {
    key: 'faith',
    label: 'Faith',
    color: '#2E8B57',
    soft: '#F0F9F4',
    softAlt: '#DCEFE5',
    border: '#BFE0CC',
    ring: '#4CAF7A',
    contrastText: '#FFFFFF',
    mutedText: '#1F6B42',
  },
  jesus: {
    key: 'jesus',
    label: 'Jesus',
    color: '#2456A4',
    soft: '#EEF4FC',
    softAlt: '#DEEAF9',
    border: '#C9D8EC',
    ring: '#3976D5',
    contrastText: '#FFFFFF',
    mutedText: '#1A4585',
  },
};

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

function mix(hex: string, white: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const m = (c: number) => Math.round(c + (255 - c) * white);
  return `#${[m(rgb.r), m(rgb.g), m(rgb.b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function contrastText(hex: string): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return '#FFFFFF';
  const toL = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
  const L = 0.2126 * toL(rgb.r) + 0.7152 * toL(rgb.g) + 0.0722 * toL(rgb.b);
  return L > 0.5 ? '#2A2208' : '#FFFFFF';
}

export function resolveFamilyTheme(opts: { family_slug?: string | null; family_color?: string | null }): FamilyTheme {
  const slug = (opts.family_slug || '').toLowerCase().trim() as FamilyKey;
  const preset = (FAMILY_THEMES as Record<string, FamilyTheme>)[slug];
  const apiColor = normalizeHex(opts.family_color);
  if (preset) {
    const color = apiColor || preset.color;
    return {
      ...preset,
      color,
      soft: mix(color, 0.92),
      softAlt: mix(color, 0.84),
      border: mix(color, 0.72),
      ring: mix(color, 0.35),
      contrastText: contrastText(color),
      mutedText: color === preset.color ? preset.mutedText : mix(color, 0.05),
    };
  }
  if (apiColor) {
    return {
      key: 'default', label: 'Family', color: apiColor,
      soft: mix(apiColor, 0.92), softAlt: mix(apiColor, 0.84),
      border: mix(apiColor, 0.72), ring: mix(apiColor, 0.35),
      contrastText: contrastText(apiColor), mutedText: apiColor,
    };
  }
  return DEFAULT_THEME;
}

export function themeToCssVars(theme: FamilyTheme): React.CSSProperties {
  return {
    ['--family-color' as any]: theme.color,
    ['--family-soft' as any]: theme.soft,
    ['--family-soft-alt' as any]: theme.softAlt,
    ['--family-border' as any]: theme.border,
    ['--family-ring' as any]: theme.ring,
    ['--family-contrast' as any]: theme.contrastText,
    ['--family-muted' as any]: theme.mutedText,
  };
}

export function getFamilyPresetBySlug(slug?: string | null): FamilyTheme {
  const key = (slug || '').toLowerCase().trim();
  return (FAMILY_THEMES as Record<string, FamilyTheme>)[key] || DEFAULT_THEME;
}

export const FAMILY_PRESETS = FAMILY_THEMES;
export const DEFAULT_FAMILY_THEME = DEFAULT_THEME;
