import type { SurfaceLook } from '@6pm/domain';
import { themeTokens } from '@6pm/theme';

import type { WidgetLook } from './surface-palette';

export function surfaceLook(look: WidgetLook): SurfaceLook {
  const t = themeTokens(look.look);

  return {
    id: look.look,
    ground: {
      day: t.background,
      night: t.background,
    },
    suns: {
      day: null,
      noon: null,
      dusk: null,
      night: null,
    },
    sunAspect: 1,
    sunRing: null,
    sunCrease: null,
    frame: [],
    dots: {
      full: { kind: 'solid', stops: [[t.accent, 0]] },
      half: { kind: 'solid', stops: [[t.muted, 0]] },
      ring: t.border,
      aspect: 1,
      fullRing: null,
      glow: null,
      crease: null,
    },
    jar: {
      lid: t.muted,
      body: { kind: 'solid', stops: [[t.surface, 0]] },
      edge: { width: 1, color: t.border },
      lidRadius: 3,
      radiusTop: 9,
      radiusBottom: 11,
      lidGlow: null,
      glow: null,
      fills: [],
      icon: true,
    },
    numberShadows: [],
    numberGlow: [],
    displayWeight: 700,
    numberMedium: 44,
    numberSmall: 32,
    numberTracking: -0.02,
    mono: false,
    streakGround: t.surface,
    streakLine: t.border,
    streakWord: t.accent,
    hatch: t.border,
    today: t.accent,
  };
}
