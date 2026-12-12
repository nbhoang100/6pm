import { useCallback, useRef, useState } from 'react';

import type { BackupSnapshot } from '@6pm/domain';

import { useI18n } from '../../i18n/i18n';
import { useToast } from '../../ui/toast/toast-host';
import { pickBackupFile, shareBackupFile } from './backup-file';
import { errorKeyOf, type BackupErrorKey } from './backup-messages';
import type { LocalRestoreOffer } from './local-backup-service';
import { useApplyRestore } from './use-apply-restore';
import { useLocalBackupService } from './use-backup';

export type BackupBusy = 'export' | 'pick' | 'restore' | null;
export type BackupAction = 'export' | 'pick' | 'restore';

export interface BackupActionError {
  readonly key: BackupErrorKey | 'backup.empty';
  readonly action: BackupAction;
}

/**
 * The local-file backup actions shared by Settings and the opening flow:
 * export through the share sheet, pick + inspect a file, then restore only
 * after the confirm sheet. Errors stay on screen with a retry, and also toast.
 */
export function useBackupFileActions({
  onRestored,
  onChanged,
}: {
  readonly onRestored?: (settings: BackupSnapshot['settings']) => void | Promise<void>;
  readonly onChanged?: () => void | Promise<void>;
} = {}) {
  const service = useLocalBackupService();
  const applyRestore = useApplyRestore();
  const { t } = useI18n();
  const toast = useToast();
  const [busy, setBusy] = useState<BackupBusy>(null);
  const [offer, setOffer] = useState<LocalRestoreOffer | null>(null);
  const [error, setError] = useState<BackupActionError | null>(null);
  const [success, setSuccess] = useState<'export' | 'restore' | null>(null);
  const running = useRef(false);

  const fail = useCallback(
    (action: BackupAction, cause: unknown) => {
      const key = errorKeyOf(cause);
      setError({ key, action });
      toast(t(key));
    },
    [t, toast],
  );

  const exportFile = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setBusy('export');
    setError(null);
    setSuccess(null);
    try {
      const file = await service.createExport();
      if (file === null) {
        setError({ key: 'backup.empty', action: 'export' });
        toast(t('backup.empty'));
        return;
      }
      await shareBackupFile(file.fileName, file.text);
      await service.recordExport(file).catch(() => undefined);
      setSuccess('export');
      toast(t('backup.local.exportDone'));
      await onChanged?.();
    } catch (cause) {
      fail('export', cause);
    } finally {
      running.current = false;
      setBusy(null);
    }
  }, [fail, onChanged, service, t, toast]);

  const pickRestore = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setBusy('pick');
    setError(null);
    setSuccess(null);
    try {
      const picked = await pickBackupFile();
      if (picked === null) return;
      setOffer(await service.inspectFile(picked.name, picked.bytes));
    } catch (cause) {
      fail('pick', cause);
    } finally {
      running.current = false;
      setBusy(null);
    }
  }, [fail, service]);

  const confirmRestore = useCallback(async () => {
    if (running.current || offer === null) return;
    running.current = true;
    setBusy('restore');
    setError(null);
    setSuccess(null);
    try {
      await service.restore(offer);
      await applyRestore(offer.snapshot.settings);
      setOffer(null);
      setSuccess('restore');
      toast(t('backup.local.restoreDone'));
      await onChanged?.();
      await onRestored?.(offer.snapshot.settings);
    } catch (cause) {
      fail('restore', cause);
    } finally {
      running.current = false;
      setBusy(null);
    }
  }, [applyRestore, fail, offer, onChanged, onRestored, service, t, toast]);

  const retry = useCallback(() => {
    if (error === null) return;
    if (error.action === 'export') void exportFile();
    else if (error.action === 'pick') void pickRestore();
    else void confirmRestore();
  }, [confirmRestore, error, exportFile, pickRestore]);

  const dismissOffer = useCallback(() => {
    if (!running.current) setOffer(null);
  }, []);

  return {
    busy,
    offer,
    error,
    success,
    exportFile,
    pickRestore,
    confirmRestore,
    dismissOffer,
    retry,
  };
}
