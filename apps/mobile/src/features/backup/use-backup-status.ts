import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import type { LocalBackupStatus } from './local-backup-service';
import { useLocalBackupService } from './use-backup';

/**
 * What this phone knows about its last local backup file, read again whenever
 * the screen comes into focus. `null` until the first answer. A Keychain that
 * would not answer reads as no backup yet.
 */
export function useBackupStatus(): {
  readonly status: LocalBackupStatus | null;
  readonly refresh: () => Promise<void>;
} {
  const service = useLocalBackupService();
  const [status, setStatus] = useState<LocalBackupStatus | null>(null);

  const refresh = useCallback(async () => {
    setStatus(await service.status().catch((): LocalBackupStatus => ({ kind: 'off' })));
  }, [service]);

  useFocusEffect(
    useCallback(() => {
      let live = true;
      void service
        .status()
        .catch((): LocalBackupStatus => ({ kind: 'off' }))
        .then((next) => {
          if (live) setStatus(next);
        });
      return () => {
        live = false;
      };
    }, [service]),
  );

  return { status, refresh };
}
