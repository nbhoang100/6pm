import type { Palette } from './look-types';
import { themeTokens, type ThemeId } from './spendmate-theme';

/** Shared static palette for SpendMate's fixed Clean White appearance. */
export function spendmatePalette(id: ThemeId): Palette {
  const t = themeTokens(id);

  return {
    st: [
      t.background,
      t.background,
      t.background,
      t.background,
      t.background,
    ],
    dark: t.dark,
    b1: t.background,
    b2: t.background,
    edgeTop: t.background,
    sky: `linear-gradient(180deg, ${t.background}, ${t.background})`,
    skyDeep: `linear-gradient(180deg, ${t.background}, ${t.background})`,
    pageBg: `linear-gradient(180deg, ${t.background}, ${t.background})`,
    ink: t.text,
    inkSoft: t.muted,
    glass: t.surface,
    glassBorder: t.border,
    glassShadow: '0px 0px 0px transparent',
    sheet: t.surface,
    sheetSolid: t.surface,
    cell: t.surface,
    cardShadow: '0px 0px 0px transparent',
    hair: t.border,
    chipBg: t.elevated,
    tabActive: t.accent,
    btnBg: t.accent,
    btnFg: t.onAccent,
    bubbleBg: t.elevated,
    bubbleFg: t.text,
    accent: t.accent,
    dispFont: 'system-ui',
    uiFont: 'system-ui',
    textGlow: 'none',
    accentFg: t.onAccent,
    accentGlow: 'none',
    heroGlow: 'none',
    heroSize: '64px',
    heroVar: 'normal',
    numK: 1,
  };
}
