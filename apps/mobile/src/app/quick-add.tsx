import { useLocalSearchParams } from 'expo-router';

import { AddExpenseV2 } from '../features/today/add-expense-v2';

/**
 * Quick add is spending-only: every entry point (widget, SideRail, jar page, deep link,
 * photo first) lands on the same AddExpense v2 sheet. Old income data stays readable
 * elsewhere; there is no money-in face anymore.
 */
export default function QuickAdd() {
  const params = useLocalSearchParams<{
    day?: string;
    waitingPhoto?: string;
    photoSource?: string;
    fromPot?: string;
  }>();
  return (
    <AddExpenseV2
      {...(params.day ? { day: params.day } : {})}
      {...(params.waitingPhoto ? { waitingPhoto: params.waitingPhoto } : {})}
      {...(params.photoSource ? { photoSource: params.photoSource } : {})}
      {...(params.fromPot ? { fromPot: params.fromPot } : {})}
    />
  );
}
