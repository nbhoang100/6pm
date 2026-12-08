import { themeTokens, type ThemeId } from './spendmate-theme';
import { oklchSrgbHex } from './oklch';
import { byIndex, glow, PAPER, rule, seeded, type ShareInks } from './share-inks-types';
import { workCardInks } from './share-inks-work';

export type { CardWorkInks } from './share-inks-work';
export type {
  CardBand,
  CardGlow,
  CardJar,
  CardRule,
  ShareInks,
  SunMotion,
} from './share-inks-types';

const SKIES = [
  ['#33427f', '#e0607a', '#ffad45'],
  ['#1a2456', '#b8336a', '#ff6b35'],
  ['#4a1f2e', '#a8382f', '#f08a2c'],
  ['#232a4a', '#6a4a7a', '#d47a8a'],
  ['#202b60', '#c23e6e', '#ff7b39'],
  ['#2c2758', '#7a3f72', '#e0855a'],
  ['#3b1d4a', '#d0507a', '#ffc45a'],
  ['#162048', '#8e2a58', '#ff5470'],
] as const;

const goldenSun = 'radial-gradient(circle at 50% 38%, #fff4dc 0%, #ffc46b 48%, #ffc83e 100%)';


const BASIC_BANDS = ['#0a84ff', '#5e5ce6', '#bf5af2', '#ff375f', '#ff9f0a', '#ffd60a', '#30d158'];

/** Basic: just the system. Light and dark follow the phone, as the look does. */
function basic(dark: boolean): ShareInks {
  const ink = dark ? '#ffffff' : '#000000';
  const accent = dark ? '#409cff' : '#0040dd';
  const hair = dark ? 'rgba(84,84,88,.6)' : 'rgba(60,60,67,.29)';
  const card = dark ? '#1c1c1e' : '#ffffff';
  const ground = dark ? '#000000' : '#f2f2f7';
  return {
    bg: card,
    tex: 'none',
    frame: 'none',
    base: ground,
    ink,
    soft: dark ? '#98989f' : '#6c6c70',
    accent,
    kickers: 'ui',
    titleSize: 33.5,
    titleWeight: 700,
    lineWeight: 600,
    tracking: -0.02,
    glow: null,
    rule: rule(0.5, hair),
    qr: {
      tile: '#ffffff',
      ink: '#000000',
      ring: dark ? 'none' : 'inset 0 0 0 1px rgba(60,60,67,.29)',
    },
    sun: {
      full: accent,
      half: `linear-gradient(180deg, ${accent} 50%, ${dark ? 'rgba(64,156,255,.2)' : 'rgba(0,64,221,.15)'} 50%)`,
      miss: `inset 0 0 0 1.2px ${dark ? 'rgba(84,84,88,.8)' : 'rgba(60,60,67,.3)'}`,
      lit: 'none',
      radius: '50%',
    },
    band: (i) => ({
      bg: byIndex(BASIC_BANDS, i),
      sh: 'none',
      txt: i % 7 >= 4 ? '#000000' : '#ffffff',
    }),
    bandGlow: null,
    bands: { gap: 5, pad: 12, side: 12, r: 12 },
    bigSun: {
      bg: '#ffffff',
      sh: '0 4px 14px rgba(0,0,0,.15)',
      border: '0.5px solid rgba(60,60,67,.2)',
      sink: 46,
      motion: 'none',
    },
    horizon: rule(0.5, hair),
    jar: (i) => ({
      lid: dark ? '#48484a' : '#c7c7cc',
      body: dark ? '#2c2c2e' : '#f2f2f7',
      edge: `0.5px solid ${hair}`,
      fill: byIndex(['#8e8e93', '#30d158', '#0a84ff', '#ff375f', accent], i),
      top: 'none',
      glow: 'none',
      glyph: null,
    }),
    jarShape: { lid: '3px', body: '12px 12px 14px 14px', lidGlow: 'none' },
    shelf: null,
    receipt: { ...PAPER, best: dark ? 'rgba(64,156,255,.2)' : 'rgba(0,64,221,.12)' },
    work: dark ? workCardInks.basicDark : workCardInks.basicLight,
  };
}

const SLATE = ['#3a3f4a', '#4a505c', '#5a606c', '#6a707c', '#7a808b', '#8a909a', '#9aa0a8'];
const slateSun = 'radial-gradient(circle at 50% 38%, #f4f1ea 0%, #d9d5cd 60%, #c4c0b8 100%)';

/** Serious mode: the same cards in the slate palette, every colour taken out. */

export function shareThemeInks(look: ThemeId): ShareInks {
  const t = themeTokens(look);
  return {
    ...basic(t.dark),
    bg: t.background,
    base: t.surface,
    tex: 'none',
    frame: 'none',
    ink: t.text,
    soft: t.muted,
    accent: t.accent,
    glow: null,
    rule: { width: 1, dashed: false, color: t.border },
  };
}
