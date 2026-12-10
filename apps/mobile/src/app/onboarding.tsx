import { useLocalSearchParams } from 'expo-router';

import { OpeningFlow } from '../features/onboarding/opening-flow';

/** Big Update V2 opening: permission, welcome, name, fixed bills (updating), ready. */
export default function Onboarding() {
  // Development builds can open a step directly (`/onboarding?step=2`) for screenshots.
  const { step } = useLocalSearchParams<{ step?: string }>();
  return <OpeningFlow startStep={__DEV__ && step ? Number(step) : 0} />;
}
