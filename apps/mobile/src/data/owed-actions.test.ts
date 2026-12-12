import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { BACKUP_SNAPSHOT_VERSION, backupSnapshotSchema } from '@6pm/domain';

import { openMemoryDb } from '../features/backup/test/memory-db';
import { buildSnapshot, restoreSnapshot } from './backup-snapshot';
import { moneyActions } from './money-actions';
import { createMoneyStore, dayOf, type MoneyStore } from './money-store';
import { openOwedOf } from './owed-actions';
import { DEFAULT_PLAN, writePlan } from './plan-settings';

jest.mock('expo-crypto', () => ({ randomUUID: () => crypto.randomUUID() }));

const DINNER = '2026-10-09';
const TODAY = '2026-10-11';

async function open(today = DINNER, db = openMemoryDb()) {
  const store: MoneyStore = createMoneyStore(db, today);
  await writePlan(db, {
    ...DEFAULT_PLAN,
    income: 20_000_000,
    futureYou: 0,
    payday: { kind: 'sameDay', day: 25 },
    startedOn: '2026-09-01',
  });
  await store.tables.categories.put({
    id: 'food',
    name: 'Food',
    icon: 'restaurant',
    hue: 40,
    countsDaily: true,
    sort: 0,
    archivedAt: null,
  });
  await store.load(today);
  return { store, db, money: moneyActions(store) };
}

type Ctx = Awaited<ReturnType<typeof open>>;

/**
 * Owed/split was removed in 6.0.7 stage 10; old lines still arrive from old data and backups.
 * The acceptance story as stored data: a 1,2tr dinner split four ways with Linh, Nam and Huy,
 * the spend keeping only the user's 300k share.
 */
async function splitDinner(ctx: Ctx) {
  const dinner = await ctx.money.addSpend({
    amount: 300_000,
    categoryId: 'food',
    merchant: 'Lẩu Manwah',
    source: 'manual',
    status: 'kept',
    note: 'Split 4 ways · 1.200.000₫',
  });
  const at = '2026-10-09T12:00:00.000Z';
  const names = ['Linh', 'Nam', 'Huy'];
  for (const [i, name] of names.entries()) {
    await ctx.store.tables.owed.put({
      id: `owed-${name.toLowerCase()}`,
      spendId: dinner.id,
      name,
      amount: 300_000,
      day: DINNER,
      sort: i + 1,
      createdAt: at,
      settledAt: null,
      settledBy: null,
      settledSpendId: null,
      remindAt: null,
      updatedAt: at,
    });
  }
  await ctx.store.load(DINNER);
  return dinner.id;
}

const spentToday = (store: MoneyStore) => dayOf(store.getSnapshot())!.spent;
const lineOf = (store: MoneyStore, name: string) =>
  store.getSnapshot().owed.find((line) => line.name === name)!;

describe('old owed lines', () => {
  let ctx: Ctx;
  beforeEach(async () => {
    ctx = await open();
  });

  it('reads open lines by name, counting only the user’s share', async () => {
    const id = await splitDinner(ctx);
    const snap = ctx.store.getSnapshot();
    expect(spentToday(ctx.store)).toBe(300_000);
    expect(snap.cycleSpends.find((s) => s.id === id)).toMatchObject({
      amount: 300_000,
      note: 'Split 4 ways · 1.200.000₫',
    });
    expect(openOwedOf(snap).map((l) => [l.name, l.amount, l.day])).toEqual([
      ['Linh', 300_000, DINNER],
      ['Nam', 300_000, DINNER],
      ['Huy', 300_000, DINNER],
    ]);
  });

  it('leaves a deleted spend owing nothing, and undo brings its lines back', async () => {
    const id = await splitDinner(ctx);
    await ctx.money.setStatus(id, 'deleted');
    expect(openOwedOf(ctx.store.getSnapshot())).toEqual([]);
    await ctx.money.undo(id);
    await ctx.store.load(DINNER);
    expect(openOwedOf(ctx.store.getSnapshot())).toHaveLength(3);
  });

  it('settles a payback that came in, and the number does not move', async () => {
    await splitDinner(ctx);
    const later = await open(TODAY, ctx.db);
    const before = dayOf(later.store.getSnapshot())!.startFree;
    const linh = lineOf(later.store, 'Linh');
    const back = await later.money.addSpend({
      amount: 300_000,
      categoryId: 'food',
      merchant: 'NGUYEN THU LINH',
      source: 'alert',
      status: 'caught',
      direction: 'in',
    });
    await later.money.placeMoneyIn(back.id, {
      moneyIn: 'payback',
      givesBack: linh.spendId,
      owed: [linh.id],
    });
    expect(later.store.getSnapshot().owed.map((l) => l.name)).toEqual(['Nam', 'Huy']);
    expect(dayOf(later.store.getSnapshot())!.startFree).toBe(before);
    await later.money.unplaceMoneyIn(back.id);
    expect(later.store.getSnapshot().owed.map((l) => l.name)).toEqual(['Linh', 'Nam', 'Huy']);
  });

  it('is carried by a backup', async () => {
    await splitDinner(ctx);
    const snapshot = await buildSnapshot(ctx.db, '2026-10-12T00:00:00.000Z');
    expect(snapshot.version).toBe(BACKUP_SNAPSHOT_VERSION);
    expect(snapshot.owed).toHaveLength(3);
    const phone = await open(DINNER);
    await restoreSnapshot(phone.db, snapshot);
    await phone.store.load(DINNER);
    expect(phone.store.getSnapshot().owed).toHaveLength(3);
  });

  /** The snapshot as a phone of an earlier format wrote it: no owed lines, and before format 8 no
   * season jars or envelopes either. */
  const olderSnapshot = async (version: 7 | 8) => {
    await splitDinner(ctx);
    const { owed, ...rest } = await buildSnapshot(ctx.db, '2026-10-12T00:00:00.000Z');
    expect(owed).toHaveLength(3);
    if (version === 8) return { ...rest, version };
    return {
      ...rest,
      version,
      pots: rest.pots.map(({ season: _season, ...pot }) => pot),
      spends: rest.spends.map(({ envelopes: _envelopes, ...spend }) => spend),
    };
  };

  it.each([7, 8] as const)('restores a format %i backup with nobody owing', async (version) => {
    const older = await olderSnapshot(version);
    expect(backupSnapshotSchema.safeParse(older).success).toBe(true);
    const phone = await open(DINNER);
    await restoreSnapshot(phone.db, older);
    await phone.store.load(DINNER);
    expect(phone.store.getSnapshot().owed).toEqual([]);
    expect(spentToday(phone.store)).toBe(300_000);
  });
});
