import type { LateReadRow } from '@6pm/domain';
import type { AlertReadsWaiting } from '../../data/alert-read-waiting';
import type { ReadAlertsDeps } from './read-alert';

export const LATE_READ_TIMEOUT_MS = 0;

export interface LateAlertReadsDeps extends Omit<ReadAlertsDeps, 'now'> {
  /** The alerts waiting for their second reading. */
  readonly waiting: AlertReadsWaiting;
  /** The row as it is now; null when it is gone. */
  readonly row: (spendId: string) => Promise<LateReadRow | null>;
  /** The name and category the person gave this payee before, or null (`namedBefore`). */
  readonly namedBefore: (
    payee: string,
  ) => Promise<{ readonly merchant: string; readonly categoryId: string } | null>;
  /** Says again who the alert's sighting on the row names. */
  readonly renameSighting: (spendId: string, captureId: string, payee: string) => Promise<void>;
  /** Changes the row, as any edit does. */
  readonly update: (
    spendId: string,
    patch: { readonly merchant?: string; readonly categoryId?: string },
  ) => Promise<unknown>;
}

export function createLateAlertReads(deps: LateAlertReadsDeps) {
  let round: Promise<number> | null = null;

  return (): Promise<number> => {
    round ??= Promise.resolve()
      .then(() => deps.waiting.clear())
      .then(() => 0)
      .finally(() => {
        round = null;
      });

    return round;
  };
}
