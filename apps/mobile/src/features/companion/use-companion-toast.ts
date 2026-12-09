import { useCallback } from 'react';

import { useI18n } from '../../i18n/i18n';
import { useToast } from '../../ui/toast/toast-host';

/** Events the companion has a line for in every voice: `companion.<event>.<persona|plain>`. */
export type CompanionEvent =
  | 'capture'
  | 'catSaved'
  | 'copied'
  | 'envelopes'
  | 'export'
  | 'lateClose'
  | 'lookNew'
  | 'lookSet'
  | 'nudge'
  | 'pinned'
  | 'potFull'
  | 'potMade'
  | 'restored'
  | 'ruleSaved'
  | 'save'
  | 'seasonBonus'
  | 'share'
  | 'shareInvite'
  | 'walletOn'
  | 'widgets'
  | 'yearBook';

/** Shows an event's plain-language message in a toast. */
export function useCompanionToast() {
  const toast = useToast();
  const { t } = useI18n();
  // Every voice of an event takes the same params ({day} for save and lateClose), so the key is
  // built at run time and looked up untyped.
  const say = t as (key: string, params?: Readonly<Record<string, string>>) => string;
  return useCallback(
    (
      event: CompanionEvent,
      params?: Readonly<Record<string, string>>,
      _options?: { readonly plain?: boolean },
    ) => toast(say(`companion.${event}.${'plain'}`, params)),
    [toast, say],
  );
}
