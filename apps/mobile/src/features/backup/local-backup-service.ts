import {
  BACKUP_FORMAT_VERSION,
  BACKUP_MAX_BODY_BYTES,
  backupEnvelopeSchema,
  type BackupSnapshot,
} from '@6pm/domain';

import { SnapshotRefused } from '../../data/backup-snapshot';
import type { BackupStateStore } from '../../data/backup-state';
import type { BackupCrypto } from './backup-crypto';
import { BackupError, isBackupError } from './backup-error';
import { newBackupKey, openEnvelope, sealSnapshot } from './backup-seal';
import type { BackupVault } from './backup-vault';
import { utf8Decode, utf8Encode } from './utf8';

/** The largest picked file read into memory, as stated on the Sao lưu screen. */
export const MAX_BACKUP_FILE_BYTES = 40 * 1024 * 1024;

/** The phone's database, as local-file backup needs it. */
export interface LocalBackupData {
  build(takenAt: string): Promise<BackupSnapshot>;
  restore(snapshot: BackupSnapshot): Promise<void>;
  isFresh(): Promise<boolean>;
  itemCount(snapshot: BackupSnapshot): number;
}

export interface LocalBackupServiceDeps {
  readonly crypto: BackupCrypto;
  readonly vault: BackupVault;
  readonly data: LocalBackupData;
  readonly state: BackupStateStore;
  readonly now: () => number;
}

/** What this phone knows about its last local backup file. */
export type LocalBackupStatus =
  | { readonly kind: 'off' }
  | {
      readonly kind: 'on';
      readonly lastAt: string | null;
      readonly items: number | null;
      readonly expenses: number | null;
      readonly bytes: number | null;
      readonly tooLarge: boolean;
    };

/** A sealed backup file ready for the iOS share sheet. */
export interface ExportedBackupFile {
  readonly fileName: string;
  readonly text: string;
  readonly takenAt: string;
  readonly items: number;
  readonly expenses: number;
  readonly bytes: number;
}

/** A picked backup file that opened and validated, waiting for explicit confirmation. */
export interface LocalRestoreOffer {
  readonly snapshot: BackupSnapshot;
  readonly fileName: string;
  readonly takenAt: string;
  readonly items: number;
  readonly expenses: number;
  readonly bytes: number;
}

export interface LocalBackupService {
  status(): Promise<LocalBackupStatus>;
  /** Seals the current database into one file. `null` when there is nothing to back up yet. */
  createExport(): Promise<ExportedBackupFile | null>;
  /** Remembers an export after the share sheet has closed. */
  recordExport(file: ExportedBackupFile): Promise<void>;
  /**
   * Opens and validates a picked file without changing anything. Throws `not_backup`,
   * `too_large`, `unsupported`, `wrong_key`, `damaged` or `keychain`.
   */
  inspectFile(fileName: string, bytes: Uint8Array): Promise<LocalRestoreOffer>;
  /** Replaces everything on this phone with the confirmed backup, in the existing transaction. */
  restore(offer: LocalRestoreOffer): Promise<void>;
}

function expenseCount(snapshot: BackupSnapshot): number {
  return snapshot.spends.filter((spend) => spend.status !== 'deleted' && spend.direction !== 'in')
    .length;
}

function fileNameOf(takenAt: string): string {
  const stamp = takenAt.replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  return `SpendMate-sao-luu-${stamp}.json`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function createLocalBackupService(deps: LocalBackupServiceDeps): LocalBackupService {
  const { crypto, vault, data, state } = deps;

  // Exports, inspections and restores take turns: two at once could seal or read a
  // half-restored phone.
  let turn: Promise<unknown> = Promise.resolve();
  const inTurn = <T>(task: () => Promise<T>): Promise<T> => {
    const run = turn.then(task, task);
    turn = run.catch(() => undefined);
    return run;
  };

  async function keyForExport(): Promise<Uint8Array> {
    const record = await vault.read();
    if (record === null) {
      const key = newBackupKey(crypto);
      await vault.create(key);
      return key;
    }
    // A legacy "deleting" marker named a server copy that no longer exists in this
    // build. Keep the same key for local files and clear only that marker.
    if (record.deleting) await vault.create(record.key);
    return record.key;
  }

  async function keyForRestore(): Promise<Uint8Array> {
    const record = await vault.read();
    if (record === null) throw new BackupError('wrong_key');
    if (record.deleting) await vault.create(record.key);
    return record.key;
  }

  return {
    status: async () => {
      const [record, local] = await Promise.all([vault.read(), state.read()]);
      if (record === null && local.lastAt === null) return { kind: 'off' };
      return {
        kind: 'on',
        lastAt: local.lastAt,
        items: local.items,
        expenses: local.expenses,
        bytes: local.bytes,
        tooLarge: local.tooLarge,
      };
    },

    createExport: () =>
      inTurn(async () => {
        if (await data.isFresh()) return null;
        const takenAt = new Date(deps.now()).toISOString();
        try {
          const snapshot = await data.build(takenAt);
          const key = await keyForExport();
          const envelope = await sealSnapshot(crypto, key, snapshot);
          const text = JSON.stringify(envelope);
          return {
            fileName: fileNameOf(takenAt),
            text,
            takenAt,
            items: data.itemCount(snapshot),
            expenses: expenseCount(snapshot),
            bytes: utf8Encode(text).byteLength,
          };
        } catch (error) {
          if (isBackupError(error) && error.reason === 'too_large') {
            await state.setTooLarge(true).catch(() => undefined);
          }
          throw error;
        }
      }),

    recordExport: (file) =>
      inTurn(() => state.recordBackup(file.takenAt, file.items, file.expenses, file.bytes)),

    inspectFile: (fileName, bytes) =>
      inTurn(async () => {
        if (bytes.byteLength > MAX_BACKUP_FILE_BYTES) throw new BackupError('too_large');
        const text = utf8Decode(bytes);
        if (text === null) throw new BackupError('not_backup');
        let parsed: unknown;
        try {
          parsed = JSON.parse(text);
        } catch {
          throw new BackupError('not_backup');
        }
        if (!isRecord(parsed)) throw new BackupError('not_backup');
        const keys = Object.keys(parsed).sort();
        if (keys.length !== 2 || keys[0] !== 'data' || keys[1] !== 'version') {
          throw new BackupError('not_backup');
        }
        if (typeof parsed.version === 'number' && parsed.version > BACKUP_FORMAT_VERSION) {
          throw new BackupError('unsupported');
        }
        if (typeof parsed.data === 'string' && parsed.data.length > BACKUP_MAX_BODY_BYTES) {
          throw new BackupError('too_large');
        }
        const envelope = backupEnvelopeSchema.safeParse(parsed);
        if (!envelope.success) {
          // A JSON object shaped like an envelope but with broken sealed data is a
          // damaged backup; anything else was already refused as not a backup.
          throw new BackupError(
            typeof parsed.version === 'number' && typeof parsed.data === 'string'
              ? 'damaged'
              : 'not_backup',
          );
        }
        const snapshot = await openEnvelope(crypto, await keyForRestore(), envelope.data);
        if (!Number.isFinite(Date.parse(snapshot.takenAt))) {
          throw new BackupError('damaged');
        }
        return {
          snapshot,
          fileName,
          takenAt: snapshot.takenAt,
          items: data.itemCount(snapshot),
          expenses: expenseCount(snapshot),
          bytes: bytes.byteLength,
        };
      }),

    restore: (offer) =>
      inTurn(async () => {
        try {
          await data.restore(offer.snapshot);
        } catch (error) {
          if (error instanceof SnapshotRefused) throw new BackupError('damaged', error.message);
          throw error;
        }
        await state
          .recordBackup(offer.takenAt, offer.items, offer.expenses, offer.bytes)
          .catch(() => undefined);
      }),
  };
}
