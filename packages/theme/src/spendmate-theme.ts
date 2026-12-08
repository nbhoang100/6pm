export const THEME_IDS = [
  'emerald',
  'midnight',
  'sand',
] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export const DEFAULT_THEME: ThemeId = 'emerald';

export interface ThemeTokens {
  readonly dark: boolean;
  readonly background: string;
  readonly surface: string;
  readonly elevated: string;
  readonly text: string;
  readonly muted: string;
  readonly border: string;
  readonly accent: string;
  readonly onAccent: string;
  readonly success: string;
  readonly warning: string;
  readonly danger: string;
}

export const THEMES = {
  emerald: {
    dark: true,
    background: '#102D25',
    surface: '#1B4035',
    elevated: '#255044',
    text: '#F0FDF4',
    muted: '#A9C9BA',
    border: '#365D50',
    accent: '#34D399',
    onAccent: '#102D25',
    success: '#4ADE80',
    warning: '#FBBF24',
    danger: '#FDA4AF',
  },
  midnight: {
    dark: true,
    background: '#151517',
    surface: '#222224',
    elevated: '#2D2D30',
    text: '#F1F5F9',
    muted: '#A8B4C8',
    border: '#39393D',
    accent: '#76A5CD',
    onAccent: '#151517',
    success: '#4ADE80',
    warning: '#FBBF24',
    danger: '#FDA4AF',
  },
  sand: {
    dark: false,
    background: '#F5EFE4',
    surface: '#FFFAF2',
    elevated: '#FFFFFF',
    text: '#382D23',
    muted: '#756557',
    border: '#D9CDBB',
    accent: '#A16A38',
    onAccent: '#FFFFFF',
    success: '#166534',
    warning: '#92400E',
    danger: '#B91C1C',
  },
} as const satisfies Readonly<Record<ThemeId, ThemeTokens>>;

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' &&
    (THEME_IDS as readonly string[]).includes(value);
}

export function migrateThemeId(value: unknown): ThemeId {
  if (isThemeId(value)) return value;

  switch (value) {
    case 'basic':
    case 'golden':
    case 'glaze':
    case 'riso':
    case 'cafe':
    case 'paper':
      return 'sand';
    case 'neon':
    case 'expo':
    case 'lantern':
      return 'midnight';
    case 'lacquer':
    case 'monsoon':
      return 'emerald';
    default:
      return DEFAULT_THEME;
  }
}

export function themeTokens(id: ThemeId): ThemeTokens {
  return THEMES[id];
}
