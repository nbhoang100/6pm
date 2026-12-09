import { useCallback } from 'react';

import { useI18n } from '../../i18n/i18n';
import { useToast } from '../../ui/toast/toast-host';

/** The companion's lines for a backup that finished and a backup that came back. */
export function useBackupToast() {
  const toast = useToast();
  const { t } = useI18n();
  return useCallback(
    (event: 'backupDone' | 'backupRestored') => {
      const voice = 'plain';
      toast(t(`companion.${event}.${voice}`));
    },
    [toast, t],
  );
}
