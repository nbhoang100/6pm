import * as SecureStore from 'expo-secure-store';
import { useEffect, useSyncExternalStore } from 'react';

/**
 * The order of the expense categories as the person arranged them (long-press drag in the
 * Add Expense sheet): category keys, first shown first. Persisted in SecureStore as one
 * JSON record; a key the record does not name keeps its sketch order after the named ones.
 * Categories added later are appended after the named ones, in sketch order.
 */

const KEY = 'spendmate.categoryOrder.v1';

const EMPTY: readonly string[] = Object.freeze([]);

function cleanKey(key: unknown): string | null {
  if (typeof key !== 'string') return null;
  const trimmed = key.trim();
  return trimmed === '' ? null : trimmed;
}

/**
 * The order held in stored text: an array of different non-empty keys, in order. Anything
 * missing, unreadable, or not an array is no order; bad entries are dropped.
 */
export function parseCategoryOrder(raw: string | null | undefined): readonly string[] {
  if (raw === null || raw === undefined) return EMPTY;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return EMPTY;
  }
  if (!Array.isArray(parsed)) return EMPTY;
  const keys: string[] = [];
  for (const key of parsed) {
    const cleaned = cleanKey(key);
    if (cleaned !== null && !keys.includes(cleaned)) keys.push(cleaned);
  }
  return keys.length === 0 ? EMPTY : Object.freeze(keys);
}

let order: readonly string[] = EMPTY;
let loadState: 'idle' | 'loading' | 'done' = 'idle';
// A change made while the stored record is still loading wins over it once it arrives,
// so a quick first drag is never overwritten by the load.
let pending: readonly string[] | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function persist() {
  SecureStore.setItemAsync(KEY, JSON.stringify(order)).catch(() => undefined);
}

function apply(next: readonly string[]) {
  if (next === order) return;
  order = next;
  emit();
}

function load() {
  if (loadState !== 'idle') return;
  loadState = 'loading';
  SecureStore.getItemAsync(KEY)
    .then((raw) => {
      loadState = 'done';
      if (pending !== null) {
        const next = pending;
        pending = null;
        apply(next);
        persist();
        return;
      }
      apply(parseCategoryOrder(raw));
    })
    .catch(() => {
      loadState = 'done';
      if (pending !== null) {
        const next = pending;
        pending = null;
        apply(next);
        persist();
      }
    });
}

export function getCategoryOrder(): readonly string[] {
  load();
  return order;
}

/** Saves the category order (category keys, first shown first). */
export function setCategoryOrder(keys: readonly string[]): void {
  const cleaned = parseCategoryOrder(JSON.stringify(keys));
  load();
  if (loadState === 'loading') pending = cleaned;
  apply(cleaned);
  // While loading, the merge on arrival persists; writing now would clobber the stored record.
  if (loadState === 'done') persist();
}

export function useCategoryOrder(): readonly string[] {
  useEffect(load, []);
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => order,
    () => order,
  );
}
