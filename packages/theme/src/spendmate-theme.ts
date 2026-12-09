export const THEME_IDS = ['white'] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export const DEFAULT_THEME: ThemeId = 'white';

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
  white: {
    dark: false,
    background: '#FFFFFF',
    surface: '#F5F5F7',
    elevated: '#FFFFFF',
    text: '#171717',
    muted: '#636366',
    border: '#E5E5EA',
    accent: '#007AFF',
    onAccent: '#FFFFFF',
    success: '#34C759',
    warning: '#B45309',
    danger: '#FF3B30',
  },
} as const satisfies Readonly<Record<ThemeId, ThemeTokens>>;

export function isThemeId(value: unknown): value is ThemeId {
  return value === DEFAULT_THEME;
}

/** Every legacy appearance migrates to Clean White. */
export function migrateThemeId(_value: unknown): ThemeId {
  return DEFAULT_THEME;
}

export function themeTokens(_id: ThemeId = DEFAULT_THEME): ThemeTokens {
  return THEMES.white;
}
