import { describe, expect, it, jest } from '@jest/globals';

import type * as HomeMonth from './home-month';

function fresh(): typeof HomeMonth {
  let mod!: typeof HomeMonth;
  jest.isolateModules(() => {
    // A fresh module registry per test, so the shared month starts over each time.
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- isolateModules needs require
    mod = require('./home-month') as typeof HomeMonth;
  });
  return mod;
}

describe('parseHomeMonth', () => {
  it('keeps a valid YYYY-MM key', () => {
    const { parseHomeMonth } = fresh();
    expect(parseHomeMonth('2026-12')).toBe('2026-12');
    expect(parseHomeMonth('2026-01')).toBe('2026-01');
  });

  it('rejects bad months, wrong shapes, and non-strings', () => {
    const { parseHomeMonth } = fresh();
    for (const value of [
      '2026-00',
      '2026-13',
      '2026-1',
      '26-12',
      '2026/12',
      '2026-12-01',
      ' 2026-12',
      '2026-12 ',
      '',
      '0099-12',
      null,
      undefined,
      202612,
      {},
    ]) {
      expect(parseHomeMonth(value)).toBeNull();
    }
  });
});

describe('homeMonthOf / shiftHomeMonth', () => {
  it('keys a date by its month and rejects an invalid date', () => {
    const { homeMonthOf } = fresh();
    expect(homeMonthOf(new Date(2026, 11, 31, 12))).toBe('2026-12');
    expect(homeMonthOf(new Date('not a date'))).toBeNull();
  });

  it('shifts across years both ways', () => {
    const { shiftHomeMonth } = fresh();
    expect(shiftHomeMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftHomeMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftHomeMonth('2026-06', 24)).toBe('2028-06');
    expect(shiftHomeMonth('2026-06', 0)).toBe('2026-06');
  });

  it('rejects an invalid month or a non-integer shift', () => {
    const { shiftHomeMonth } = fresh();
    expect(shiftHomeMonth('2026-13', 1)).toBeNull();
    expect(shiftHomeMonth('2026-06', 1.5)).toBeNull();
    expect(shiftHomeMonth('2026-06', Number.NaN)).toBeNull();
  });
});

describe('the shared month store', () => {
  it('starts on the current month', () => {
    const { getHomeMonth } = fresh();
    const now = new Date();
    expect(getHomeMonth()).toBe(
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
    );
  });

  it('sets and moves, ignoring invalid input', () => {
    const { getHomeMonth, moveHomeMonth, setHomeMonth } = fresh();
    expect(setHomeMonth('2026-12')).toBe(true);
    expect(getHomeMonth()).toBe('2026-12');
    expect(moveHomeMonth(1)).toBe('2027-01');
    expect(moveHomeMonth(-2)).toBe('2026-11');
    expect(setHomeMonth('2026-13')).toBe(false);
    expect(moveHomeMonth(0.5)).toBe('2026-11');
    expect(getHomeMonth()).toBe('2026-11');
  });
});
