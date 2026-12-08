import { useRouter } from 'expo-router';
import { useCallback, useRef } from 'react';

import type { DailyNumber } from '@6pm/domain';

import { readDayNumber } from '../../data/diary-queries';
import { useMoneyActions, useMoneyStore } from '../../data/money-provider';
import { withDayClosed } from '../../data/takings-preview';
import { haptics } from '../../ui/haptics';
import { maxOfferFor } from '../purchases/max-offer';
import { usePurchases } from '../purchases/purchases-provider';
import { ratingAskFor } from '../rating/rating-ask';
import { followUpAfterClose, type FinishedClose } from './close-follow-up';
import type { useClose } from './use-close';

/**
 * Closes the day and leaves the Close: from the completion action, or by folding the iPhone Duo shut.
 * Runs once; a failed save lets it be tried again. A good close may then bring up one thing, once
 * the Close has finished leaving: Max, the two times it is offered unasked, or else, from a closed
 * week on, the store's rating prompt.
 */
export function useFinishClose(close: ReturnType<typeof useClose>, day: DailyNumber | null) {
  const router = useRouter();
  const store = useMoneyStore();
  const actions = useMoneyActions();
  const { customer, port } = usePurchases();
  const member = customer.max.active;
  const storeOpen = port.available;
  const finishing = useRef(false);
  const { run, settle } = close;
  const closing = close.day;

  return useCallback(async () => {
    if (
      finishing.current ||
      !day ||
      close.state.step !== 'readyToFinish' ||
      close.state.paused
    ) return;
    finishing.current = true;
    let filed: DailyNumber = day;
    const saved = await run(async () => {
      // Calculate the closed day's numbers even if the close crosses 04:00.
      // Preserve the day's original line and tomorrow's budget calculation.
      const number =
        (await readDayNumber(
          store,
          withDayClosed(store.getSnapshot(), closing, day.line),
          closing,
        )) ?? day;
      filed = number;
      await actions.closeDay({
        day: closing,
        closedAt: new Date().toISOString(),
        late: false,
        spent: number.spent,
        line: number.line,
        tomorrow: number.tomorrow,
        note: null,
      });
    });
    if (!saved) {
      finishing.current = false;
      return;
    }
    settle();
    haptics.success();
    const finished: FinishedClose = {
      db: store.db,
      number: filed,
      closedDays: async () => (await actions.closedBefore(closing)) + 1,
    };
    const serious = store.getSnapshot().plan?.serious ?? false;
    followUpAfterClose(
      maxOfferFor({ ...finished, member, storeOpen, serious }).then(
        (offer) => offer ?? ratingAskFor(finished),
      ),
    );
    router.back();
  }, [
    day, run, settle, closing, store, actions,
    router, member, storeOpen,
    close.state.step, close.state.paused,
  ]);
}
