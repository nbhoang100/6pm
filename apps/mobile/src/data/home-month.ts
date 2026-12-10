import { useSyncExternalStore } from 'react';

/**
 * The month Home (and, from item 3, Reports) is looking at, shared across tabs so switching
 * tabs keeps the same month. Held as a `YYYY-MM` key; not persisted — a fresh app open starts
 * on the current month, as Home's old local anchor did.
 */

// Years below 100 would be read by `new Date(year, …)` as 19xx, so they are not valid keys.
const MONTH_KEY = /^(\d{4})-(0[1-9]|1[0-2])$/;
const MIN_YEAR = 100;
const MAX_YEAR = 9999;

function keyOf(year: number, monthIndex: number): string {
  return `${String(year).padStart(4, '0')}-${String(monthIndex + 1).padStart(2, '0')}`;
}

/** The `YYYY-MM` key of a date's month, or null when the date is invalid or out of range. */
export function homeMonthOf(date: Date): string | null {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  const year = date.getFullYear();
  if (year < MIN_YEAR || year > MAX_YEAR) return null;
  return keyOf(year, date.getMonth());
}

/** A valid `YYYY-MM` key as itself; anything else (bad month, wrong shape, non-string) is null. */
export function parseHomeMonth(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const match = MONTH_KEY.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  if (year < MIN_YEAR || year > MAX_YEAR) return null;
  return value;
}

/** The key `by` months from `month` (crossing years), or null when either input is invalid. */
export function shiftHomeMonth(month: string, by: number): string | null {
  const parsed = parseHomeMonth(month);
  if (parsed === null || !Number.isSafeInteger(by)) return null;
  const total = Number(parsed.slice(0, 4)) * 12 + (Number(parsed.slice(5, 7)) - 1) + by;
  const year = Math.floor(total / 12);
  if (year < MIN_YEAR || year > MAX_YEAR) return null;
  return keyOf(year, total - year * 12);
}

let current: string =
  homeMonthOf(new Date()) ?? keyOf(new Date().getFullYear(), new Date().getMonth());
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function getHomeMonth(): string {
  return current;
}

/** Moves the shared month to `month`; an invalid key changes nothing. Returns whether it took. */
export function setHomeMonth(month: string): boolean {
  const parsed = parseHomeMonth(month);
  if (parsed === null) return false;
  if (parsed !== current) {
    current = parsed;
    emit();
  }
  return true;
}

/** Moves the shared month by `by` months; a non-integer or out-of-range move changes nothing. */
export function moveHomeMonth(by: number): string {
  const next = shiftHomeMonth(current, by);
  if (next !== null && next !== current) {
    current = next;
    emit();
  }
  return current;
}

export function useHomeMonth(): string {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
    () => current,
  );
}
