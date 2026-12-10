import * as SecureStore from 'expo-secure-store';
import { useEffect, useSyncExternalStore } from 'react';

/**
 * Per-category monthly spending limits (item 3), keyed by category id, in whole đồng.
 * Persisted in SecureStore as one JSON record; a category with no entry has no limit.
 */

const KEY = 'spendmate.categoryLimits.v1';

export type CategoryLimits = Readonly<Record<string, number>>;

const EMPTY: CategoryLimits = Object.freeze({});

function cleanId(categoryId: unknown): string | null {
  if (typeof categoryId !== 'string') return null;
  const id = categoryId.trim();
  return id === '' ? null : id;
}

function isValidLimit(amount: unknown): amount is number {
  return typeof amount === 'number' && Number.isSafeInteger(amount) && amount > 0;
}

/**
 * The limits held in stored text; anything missing, unreadable, or not a plain record is no
 * limits, and entries with a blank id or a non-positive / non-integer amount are dropped.
 */
export function parseCategoryLimits(raw: string | null | undefined): CategoryLimits {
  if (raw === null || raw === undefined) return EMPTY;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return EMPTY;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return EMPTY;
  const limits: Record<string, number> = {};
  for (const [categoryId, amount] of Object.entries(parsed)) {
    const id = cleanId(categoryId);
    if (id !== null && isValidLimit(amount)) limits[id] = amount;
  }
  return Object.keys(limits).length === 0 ? EMPTY : Object.freeze(limits);
}

let limits: CategoryLimits = EMPTY;
let loadState: 'idle' | 'loading' | 'done' = 'idle';
// Changes made while the stored record is still loading: they win over it once it arrives
// (a null value is a deletion), so a quick first edit is never overwritten by the load.
const pending = new Map<string, number | null>();
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function persist() {
  SecureStore.setItemAsync(KEY, JSON.stringify(limits)).catch(() => undefined);
}

function apply(next: CategoryLimits) {
  if (next === limits) return;
  limits = next;
  emit();
}

function load() {
  if (loadState !== 'idle') return;
  loadState = 'loading';
  SecureStore.getItemAsync(KEY)
    .then((raw) => {
      loadState = 'done';
      if (pending.size === 0) {
        apply(parseCategoryLimits(raw));
        return;
      }
      const merged: Record<string, number> = { ...parseCategoryLimits(raw) };
      for (const [id, amount] of pending) {
        if (amount === null) delete merged[id];
        else merged[id] = amount;
      }
      pending.clear();
      apply(Object.freeze(merged));
      persist();
    })
    .catch(() => {
      loadState = 'done';
      if (pending.size > 0) {
        pending.clear();
        persist();
      }
    });
}

export function getCategoryLimits(): CategoryLimits {
  return limits;
}

/**
 * Sets (or replaces) a category's limit. The amount must be a positive safe integer of đồng;
 * anything else — or a blank category id — changes nothing. Returns whether it took.
 */
export function setCategoryLimit(categoryId: string, amount: number): boolean {
  const id = cleanId(categoryId);
  if (id === null || !isValidLimit(amount)) return false;
  load();
  if (loadState === 'loading') pending.set(id, amount);
  if (limits[id] !== amount) {
    apply(Object.freeze({ ...limits, [id]: amount }));
    // While loading, the merge on arrival persists; writing now would clobber the stored record.
    if (loadState === 'done') persist();
  }
  return true;
}

/** Removes a category's limit, if it has one. Returns whether one was removed. */
export function deleteCategoryLimit(categoryId: string): boolean {
  const id = cleanId(categoryId);
  if (id === null) return false;
  load();
  if (loadState === 'loading') pending.set(id, null);
  if (!(id in limits)) return false;
  const next = { ...limits };
  delete next[id];
  apply(Object.keys(next).length === 0 ? EMPTY : Object.freeze(next));
  if (loadState === 'done') persist();
  return true;
}

export function useCategoryLimits(): CategoryLimits {
  useEffect(load, []);
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => limits,
    () => limits,
  );
}
