import type Animated from 'react-native-reanimated';
import type { AnimatedRef } from 'react-native-reanimated';

import { ReportV2 } from './report-v2';

export interface PlanPageProps {
  readonly scrollRef: AnimatedRef<Animated.ScrollView>;
  readonly active?: boolean;
}

/** Big Update V2 item 3: the expense-only Reports screen from its separate sketch. */
export function PlanPage({ scrollRef, active = true }: PlanPageProps) {
  return <ReportV2 scrollRef={scrollRef} active={active} />;
}
