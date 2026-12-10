import { memo } from 'react';

import type { DailyNumber } from '@6pm/domain';

import type { HomeTab } from './home-tabs';

/**
 * The compact top bar. Today (Big Update V2 item 1) draws its own header and collapsed cat
 * bar inside HomeV2, and the other tabs draw their own titles, so nothing is overlaid here.
 */
export const HomeTopNav = memo(function HomeTopNav(_props: {
  readonly edge: number;
  readonly tab: HomeTab;
  readonly day: DailyNumber;
  readonly onPressTop: () => void;
}) {
  return null;
});
