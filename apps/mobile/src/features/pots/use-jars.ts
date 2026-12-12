import { useMemo } from 'react';

import {
  cycleFutureYou,
  intoJarsEachPayday,
  perPayOf,
  isFutureYouPot,
  jarFillOf,
  jarShelfState,
  jarsEachPayday,
  newJarLocked,
  type JarFill,
  type PotRow,
} from '@6pm/domain';

import { useMoney } from '../../data/money-provider';
import { dailyInputOf, type MoneySnapshot } from '../../data/money-store';
import { useI18n } from '../../i18n/i18n';
import { homeCurrencyOf } from '../../money/use-money-format';
import { useEntitlement } from '../purchases/purchases-provider';
import { jarLevel, type JarState } from './jar';
import { jarName } from './jar-name';

/** One of the person's own jars, as the shelf, Pots and its page draw it. */
export interface OwnJar {
  readonly kind: 'own';
  readonly id: string;
  readonly pot: PotRow;
  readonly name: string;
  readonly futureYou: boolean;
  readonly fill: JarFill;
  readonly saved: number;
  /** Its target; 0 for none. */
  readonly target: number;
  /** What it takes each payday (`jarsEachPayday`). */
  readonly each: number;
  readonly level: number;
  readonly state: JarState;
}

export type ShelfJar = OwnJar;

export interface Jars {
  /** Future you first, then one's own jars as they were made. */
  readonly all: readonly ShelfJar[];
  readonly own: readonly OwnJar[];
  /** The plan's one line: what goes into jars each payday. */
  readonly eachPayday: number;
  /** A new jar waits behind Max. */
  readonly locked: boolean;
}

/** One's own jars out of a snapshot. */
export function ownJarsOf(snap: MoneySnapshot, t: Parameters<typeof jarName>[1]): OwnJar[] {
  const input = dailyInputOf(snap);
  const slice = input ? cycleFutureYou(input) : (snap.plan?.futureYou ?? 0);
  const each = jarsEachPayday({ pots: snap.pots, setAside: snap.setAsideThisCycle, slice });
  return snap.pots.map((pot) => {
    const saved = snap.potSaved[pot.id] ?? 0;
    const spentFrom =
      (snap.potSpentThisCycle[pot.id] ?? 0) > 0 ||
      snap.earlierJarSpends.some((s) => s.fromPot === pot.id);
    return {
      kind: 'own',
      id: pot.id,
      pot,
      name: jarName(pot, t),
      futureYou: isFutureYouPot(pot),
      fill: jarFillOf(pot),
      saved,
      target: pot.goal,
      each: each[pot.id] ?? 0,
      level: jarLevel(saved, pot.goal),
      state: jarShelfState({
        pot,
        saved,
        futureYou: snap.plan?.futureYou ?? 0,
        cycle: snap.cycle,
        spentFrom,
      }),
    };
  });
}

/** Every jar for the shelf and Pots, and the plan's line for them. */
export function useJars(): Jars {
  const snap = useMoney();
  const { t } = useI18n();
  const { max } = useEntitlement();
  return useMemo(() => {
    const own = ownJarsOf(snap, t);
    const input = dailyInputOf(snap);
    const slice = input ? cycleFutureYou(input) : (snap.plan?.futureYou ?? 0);
    return {
      all: own,
      own,
      // A plan paid by the week or the fortnight sets aside a slice of the month each payday.
      eachPayday: perPayOf(
        intoJarsEachPayday(slice, snap.pots, snap.setAsideThisCycle),
        snap.plan?.incomes,
        homeCurrencyOf(snap.plan),
      ),
      locked: newJarLocked(snap.pots, max),
    };
  }, [snap, t, max]);
}
