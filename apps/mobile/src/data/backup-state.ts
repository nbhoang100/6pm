import type { SqlDatabase } from './table';

/**
 * Where backup stands on this phone, kept in the settings table under keys no snapshot carries,
 * so a restore never copies them and "Delete all data" clears them with everything else.
 */
export interface BackupLocalState {
  /** When this phone last made or restored a local backup file (ISO), or `null`. */
  readonly lastAt: string | null;
  /** The item count of that backup. */
  readonly items: number | null;
  /** The expense count of that backup, for the Sao lưu card. */
  readonly expenses: number | null;
  /** The backup file's size in bytes. */
  readonly bytes: number | null;
  /**
   * Legacy server-backup decision flag. Local-file backup does not use it; it stays readable
   * until the orphaned server modules are deleted.
   */
  readonly settled: boolean;
  /** The last backup was too large to seal into one file. */
  readonly tooLarge: boolean;
}

const LAST_AT = 'backup.lastAt';
const ITEMS = 'backup.items';
const EXPENSES = 'backup.expenses';
const BYTES = 'backup.bytes';
const SETTLED = 'backup.settled';
const TOO_LARGE = 'backup.tooLarge';
const ALL = [LAST_AT, ITEMS, EXPENSES, BYTES, SETTLED, TOO_LARGE];

export interface BackupStateStore {
  read(): Promise<BackupLocalState>;
  recordBackup(at: string, items: number, expenses: number, bytes: number): Promise<void>;
  /** Legacy alias used by the orphaned server service until it is deleted. */
  recordUpload(at: string, items: number): Promise<void>;
  settle(): Promise<void>;
  setTooLarge(value: boolean): Promise<void>;
  clear(): Promise<void>;
}

function countOf(value: Map<string, string>, key: string): number | null {
  if (!value.has(key)) return null;
  const count = Number(value.get(key));
  return Number.isInteger(count) && count >= 0 ? count : null;
}

export function createBackupStateStore(db: SqlDatabase): BackupStateStore {
  const set = (key: string, value: string) =>
    db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value]);
  const record = async (
    at: string,
    items: number,
    expenses: number | null,
    bytes: number | null,
  ) => {
    await db.withTransactionAsync(async () => {
      await set(LAST_AT, at);
      await set(ITEMS, String(items));
      if (expenses === null) await db.runAsync('DELETE FROM settings WHERE key = ?', [EXPENSES]);
      else await set(EXPENSES, String(expenses));
      if (bytes === null) await db.runAsync('DELETE FROM settings WHERE key = ?', [BYTES]);
      else await set(BYTES, String(bytes));
      await set(SETTLED, '1');
      await db.runAsync('DELETE FROM settings WHERE key = ?', [TOO_LARGE]);
    });
  };
  return {
    read: async () => {
      const rows = await db.getAllAsync<{ key: string; value: string }>(
        `SELECT key, value FROM settings WHERE key IN (${ALL.map(() => '?').join(', ')})`,
        ALL,
      );
      const value = new Map(rows.map((row) => [row.key, row.value]));
      return {
        lastAt: value.get(LAST_AT) ?? null,
        items: countOf(value, ITEMS),
        expenses: countOf(value, EXPENSES),
        bytes: countOf(value, BYTES),
        settled: value.has(SETTLED),
        tooLarge: value.has(TOO_LARGE),
      };
    },
    recordBackup: (at, items, expenses, bytes) => record(at, items, expenses, bytes),
    recordUpload: (at, items) => record(at, items, null, null),
    settle: async () => {
      await set(SETTLED, '1');
    },
    setTooLarge: async (value) => {
      if (value) await set(TOO_LARGE, '1');
      else await db.runAsync('DELETE FROM settings WHERE key = ?', [TOO_LARGE]);
    },
    clear: async () => {
      await db.runAsync(
        `DELETE FROM settings WHERE key IN (${ALL.map(() => '?').join(', ')})`,
        ALL,
      );
    },
  };
}
