import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useMemo } from 'react';

import {
  buildSnapshot,
  isFreshDatabase,
  restoreSnapshot,
  snapshotItemCount,
} from '../../data/backup-snapshot';
import { createBackupStateStore } from '../../data/backup-state';
import { devicePhotoFiles } from '../../data/device-photo-files';
import { createBackupVault } from './backup-vault';
import { createLocalBackupService, type LocalBackupService } from './local-backup-service';
import { nativeBackupCrypto } from './native-crypto';
import { keychainSecretStore } from './native-secret-store';

// One service per database, so Settings and the opening flow share one queue of
// exports, inspections and restores. No server: the sealed file is the backup,
// and the key stays in iCloud Keychain.
const services = new WeakMap<SQLiteDatabase, LocalBackupService>();

function serviceFor(db: SQLiteDatabase): LocalBackupService {
  let service = services.get(db);
  if (service === undefined) {
    service = createLocalBackupService({
      crypto: nativeBackupCrypto,
      vault: createBackupVault(keychainSecretStore),
      data: {
        build: (takenAt) => buildSnapshot(db, takenAt, devicePhotoFiles),
        restore: (snapshot) => restoreSnapshot(db, snapshot, devicePhotoFiles),
        isFresh: () => isFreshDatabase(db),
        itemCount: snapshotItemCount,
      },
      state: createBackupStateStore(db),
      now: Date.now,
    });
    services.set(db, service);
  }
  return service;
}

export function useLocalBackupService(): LocalBackupService {
  const db = useSQLiteContext();
  return useMemo(() => serviceFor(db), [db]);
}
