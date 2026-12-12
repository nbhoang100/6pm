import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import type { ReceivingAccount } from '@6pm/domain';

import { useMoneyStore } from '../../data/money-provider';
import { readReceivingAccount, writeReceivingAccount } from '../../data/receiving-account';

/**
 * The receiving account, read whenever the screen is in front (so Settings' edits show at once),
 * and a way to keep a new one. Undefined until read; null when none was ever typed.
 */
export function useReceivingAccount() {
  const store = useMoneyStore();
  const [account, setAccount] = useState<ReceivingAccount | null | undefined>(undefined);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      readReceivingAccount(store)
        .then((read) => live && setAccount(read))
        .catch(() => live && setAccount(null));
      return () => {
        live = false;
      };
    }, [store]),
  );
  const save = useCallback(
    (next: ReceivingAccount) => {
      setAccount(next);
      return writeReceivingAccount(store, next);
    },
    [store],
  );
  return { account, save };
}
