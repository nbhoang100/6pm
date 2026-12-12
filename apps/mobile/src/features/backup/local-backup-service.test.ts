import { describe, expect, it } from '@jest/globals';

import {
  buildSnapshot,
  isFreshDatabase,
  restoreSnapshot,
  snapshotItemCount,
} from '../../data/backup-snapshot';
import { createBackupStateStore } from '../../data/backup-state';
import type { SqlDatabase } from '../../data/table';
import { createBackupVault, type SecretStore } from './backup-vault';
import {
  createLocalBackupService,
  MAX_BACKUP_FILE_BYTES,
  type LocalBackupService,
} from './local-backup-service';
import { openMemoryDb } from './test/memory-db';
import { nodeBackupCrypto } from './test/node-crypto';
import { seedMoney } from './test/seed-money';
import { utf8Encode } from './utf8';

class FakeKeychain implements SecretStore {
  value: string | null = null;
  broken = false;

  read(): Promise<string | null> {
    return this.broken ? Promise.reject(new Error('locked')) : Promise.resolve(this.value);
  }

  write(value: string): Promise<void> {
    if (this.broken) return Promise.reject(new Error('locked'));
    this.value = value;
    return Promise.resolve();
  }

  clear(): Promise<void> {
    this.value = null;
    return Promise.resolve();
  }
}

function phone(
  keychain: SecretStore,
  clock: { now: number } = { now: Date.UTC(2026, 11, 12, 10, 30) },
): { db: SqlDatabase; service: LocalBackupService } {
  const db = openMemoryDb();
  const service = createLocalBackupService({
    crypto: nodeBackupCrypto,
    vault: createBackupVault(keychain),
    data: {
      build: (takenAt) => buildSnapshot(db, takenAt),
      restore: (snapshot) => restoreSnapshot(db, snapshot),
      isFresh: () => isFreshDatabase(db),
      itemCount: snapshotItemCount,
    },
    state: createBackupStateStore(db),
    now: () => clock.now,
  });
  return { db, service };
}

describe('local-file backup export', () => {
  it('seals one file, keeps the key in the Keychain and records the export', async () => {
    const keychain = new FakeKeychain();
    const { db, service } = phone(keychain);
    await seedMoney(db);

    expect(await service.status()).toEqual({ kind: 'off' });
    const file = await service.createExport();
    if (file === null) throw new Error('Expected a backup file');

    expect(file.fileName).toBe('SpendMate-sao-luu-20261212-103000.json');
    expect(file.expenses).toBe(1);
    expect(file.items).toBe(8);
    expect(file.bytes).toBe(utf8Encode(file.text).byteLength);
    expect(keychain.value).toMatch(/^v1\./);
    const envelope = JSON.parse(file.text) as Record<string, unknown>;
    expect(Object.keys(envelope).sort()).toEqual(['data', 'version']);
    for (const secret of ['Phở', 'Cộng', 'Tiền nhà', 'spend-1', keychain.value?.slice(3) ?? 'x']) {
      expect(file.text).not.toContain(secret);
    }

    await service.recordExport(file);
    expect(await service.status()).toMatchObject({
      kind: 'on',
      lastAt: '2026-12-12T10:30:00.000Z',
      items: 8,
      expenses: 1,
      bytes: file.bytes,
      tooLarge: false,
    });
  });

  it('makes no file and no key on a fresh phone', async () => {
    const keychain = new FakeKeychain();
    const { service } = phone(keychain);
    expect(await service.createExport()).toBeNull();
    expect(keychain.value).toBeNull();
  });

  it('does not make a file when the Keychain will not keep the key', async () => {
    const keychain = new FakeKeychain();
    keychain.broken = true;
    const { db, service } = phone(keychain);
    await seedMoney(db);
    await expect(service.createExport()).rejects.toMatchObject({ reason: 'keychain' });
  });

  it('keeps the same key when a legacy deleting marker is still on it', async () => {
    const keychain = new FakeKeychain();
    const { db, service } = phone(keychain);
    await seedMoney(db);
    await service.createExport();
    const key = keychain.value;
    keychain.value = `${key}.deleting`;
    await service.createExport();
    expect(keychain.value).toBe(key);
  });
});

describe('local-file backup restore', () => {
  async function exported() {
    const keychain = new FakeKeychain();
    const first = phone(keychain);
    await seedMoney(first.db);
    const file = await first.service.createExport();
    if (file === null) throw new Error('Expected a backup file');
    return { keychain, first, file };
  }

  it('inspects without changing anything, then restores after confirmation', async () => {
    const { keychain, first, file } = await exported();
    const second = phone(keychain);

    const offer = await second.service.inspectFile(file.fileName, utf8Encode(file.text));
    expect(offer).toMatchObject({
      fileName: file.fileName,
      takenAt: file.takenAt,
      items: 8,
      expenses: 1,
      bytes: file.bytes,
    });
    expect(await isFreshDatabase(second.db)).toBe(true);

    await second.service.restore(offer);
    expect(await buildSnapshot(second.db, file.takenAt)).toEqual(
      await buildSnapshot(first.db, file.takenAt),
    );
    expect(await second.service.status()).toMatchObject({
      kind: 'on',
      lastAt: file.takenAt,
      expenses: 1,
    });
  });

  it('refuses a file that is not a SpendMate backup', async () => {
    const { keychain, file } = await exported();
    const { service } = phone(keychain);
    for (const bytes of [
      utf8Encode('hello'),
      utf8Encode('{}'),
      utf8Encode('{"version":1,"data":"AAAA","extra":true}'),
      new Uint8Array([0xff, 0xfe, 0x00]),
    ]) {
      await expect(service.inspectFile('x.json', bytes)).rejects.toMatchObject({
        reason: 'not_backup',
      });
    }
    expect(file.text).toContain('"version":1');
  });

  it('refuses a file over the stated 40 MB limit before parsing it', async () => {
    const { keychain } = await exported();
    const { service } = phone(keychain);
    await expect(
      service.inspectFile('big.json', new Uint8Array(MAX_BACKUP_FILE_BYTES + 1)),
    ).rejects.toMatchObject({ reason: 'too_large' });
  });

  it('refuses a newer backup format as unsupported', async () => {
    const { keychain, file } = await exported();
    const { service } = phone(keychain);
    const envelope = JSON.parse(file.text) as { version: number; data: string };
    await expect(
      service.inspectFile(
        file.fileName,
        utf8Encode(JSON.stringify({ ...envelope, version: envelope.version + 1 })),
      ),
    ).rejects.toMatchObject({ reason: 'unsupported' });
  });

  it('refuses a damaged envelope and a file this key cannot open', async () => {
    const { keychain, file } = await exported();
    const { service } = phone(keychain);
    await expect(
      service.inspectFile(file.fileName, utf8Encode('{"version":1,"data":"not base64!"}')),
    ).rejects.toMatchObject({ reason: 'damaged' });

    const stranger = phone(new FakeKeychain());
    await expect(
      stranger.service.inspectFile(file.fileName, utf8Encode(file.text)),
    ).rejects.toMatchObject({ reason: 'wrong_key' });

    const otherKeychain = new FakeKeychain();
    const other = phone(otherKeychain);
    await seedMoney(other.db);
    await other.service.createExport();
    await expect(
      other.service.inspectFile(file.fileName, utf8Encode(file.text)),
    ).rejects.toMatchObject({ reason: 'wrong_key' });
    expect(keychain.value).not.toBe(otherKeychain.value);
  });
});
