import { useCallback } from 'react';

import type { BackupSnapshot } from '@6pm/domain';
import { isLanguage } from '@6pm/i18n';

import { useMoneyActions } from '../../data/money-provider';
import { useI18n } from '../../i18n/i18n';
import { useLookSettingsStore } from '../looks/look-settings-provider';

export function useApplyRestore(): (settings: BackupSnapshot['settings']) => Promise<void> {
  const { reload } = useMoneyActions();
  const lookStore = useLookSettingsStore();
  const { setLanguage } = useI18n();
  return useCallback(
    async (settings) => {
      await reload();
      await lookStore.reload();
      const restored = isLanguage(settings.language) ? settings.language : null;
      setLanguage(restored);
    },
    [reload, lookStore, setLanguage],
  );
}
