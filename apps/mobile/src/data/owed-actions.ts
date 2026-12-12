import type { OwedLine, OwedRow } from '@6pm/domain';

import type { MoneySnapshot, MoneyStore } from './money-store';

/**
 * Owed/split was removed in 6.0.7 stage 10: no split, ask, remind or settle surface writes owed
 * lines any more. What stays is reading old lines (schema and backup fields are kept, so old
 * data and backups still load) and settling them when old money in is placed as a payback.
 */

/**
 * The owed lines still open: the snapshot's, less any whose spend this cycle has been skipped or
 * deleted since it was read (the next read leaves those out by itself).
 */
export function openOwedOf(
  snapshot: Pick<MoneySnapshot, 'owed' | 'cycleSpends' | 'cycle' | 'today'>,
): OwedRow[] {
  const standing = new Map(snapshot.cycleSpends.map((s) => [s.id, s.status]));
  return snapshot.owed.filter((line) => {
    // A request is a share of no spend: it stands by itself.
    if (line.code != null) return true;
    const inCycle = line.day >= snapshot.cycle.start && line.day <= snapshot.today;
    if (!inCycle) return true;
    const status = standing.get(line.spendId);
    return status !== undefined && status !== 'skipped';
  });
}

/** The domain's view of an owed row: what matching and grouping read. */
export function owedLineOf(row: OwedRow): OwedLine {
  const line = {
    id: row.id,
    spendId: row.spendId,
    name: row.name,
    amount: row.amount,
    day: row.day,
  };
  // A request carries its code and its work stamp; a share of a split reads as it always has.
  return row.code == null ? line : { ...line, code: row.code, work: row.work === true };
}

const OPEN = `(settled_at IS NULL OR settled_spend_id IN
  (SELECT id FROM spends WHERE status IN ('skipped', 'deleted')))`;

/**
 * Settles the lines money in paid, inside the money-in write's own transaction: lines it settled
 * before are opened again first, so placing it twice never settles two sets. With no lines it only
 * opens what it had settled (the money in was taken back or placed as something else).
 */
export async function settleByMoneyIn(
  store: Pick<MoneyStore, 'tables'>,
  moneyInId: string,
  lineIds: readonly string[],
): Promise<void> {
  const at = new Date().toISOString();
  for (const line of await store.tables.owed.select(
    "WHERE settled_spend_id = ? AND settled_by = 'payback'",
    [moneyInId],
  )) {
    await store.tables.owed.put({
      ...line,
      settledAt: null,
      settledBy: null,
      settledSpendId: null,
      updatedAt: at,
    });
  }
  if (lineIds.length === 0) return;
  const marks = lineIds.map(() => '?').join(', ');
  for (const line of await store.tables.owed.select(`WHERE id IN (${marks}) AND ${OPEN}`, [
    ...lineIds,
  ])) {
    await store.tables.owed.put({
      ...line,
      settledAt: at,
      settledBy: 'payback',
      settledSpendId: moneyInId,
      updatedAt: at,
    });
  }
}
