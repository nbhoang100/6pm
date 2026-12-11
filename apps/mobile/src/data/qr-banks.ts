import * as SecureStore from 'expo-secure-store';
import { useEffect, useSyncExternalStore } from 'react';

/**
 * The three bank apps the QR payment sheet offers under its keypad (edited in Settings >
 * Tiện ích SpendMate > QR thanh toán): bank codes from the VietQR catalogue
 * (`findBank`), in the order they are shown. Persisted in SecureStore as one JSON record;
 * no record means Vietcombank · MoMo · BIDV.
 */

const KEY = 'spendmate.qrBanks.v1';

export const DEFAULT_QR_BANK_IDS: readonly string[] = ['VCB', 'MOMO', 'BIDV'];
export const QR_BANK_COUNT = 3;

function cleanId(id: unknown): string | null {
  if (typeof id !== 'string') return null;
  const trimmed = id.trim().toUpperCase();
  return trimmed === '' ? null : trimmed;
}

/**
 * The bank ids held in stored text: exactly three different non-empty codes, in order.
 * Anything else is no record, so the sheet falls back to the default three.
 */
export function parseQrBankIds(raw: string | null | undefined): readonly string[] | null {
  if (raw === null || raw === undefined) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed) || parsed.length !== QR_BANK_COUNT) return null;
  const ids: string[] = [];
  for (const id of parsed) {
    const cleaned = cleanId(id);
    if (cleaned === null || ids.includes(cleaned)) return null;
    ids.push(cleaned);
  }
  return Object.freeze(ids);
}

let bankIds: readonly string[] = DEFAULT_QR_BANK_IDS;
let loadState: 'idle' | 'loading' | 'done' = 'idle';
// A change made while the stored record is still loading wins over it once it arrives,
// so a quick first edit is never overwritten by the load.
let pending: readonly string[] | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function persist() {
  SecureStore.setItemAsync(KEY, JSON.stringify(bankIds)).catch(() => undefined);
}

function apply(next: readonly string[]) {
  if (next === bankIds) return;
  bankIds = next;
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
      const parsed = parseQrBankIds(raw);
      if (parsed !== null) apply(parsed);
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

export function getQrBankIds(): readonly string[] {
  load();
  return bankIds;
}

/**
 * Saves the three bank apps, in display order. Exactly three different non-empty codes;
 * anything else changes nothing. Returns whether it took.
 */
export function setQrBankIds(ids: readonly string[]): boolean {
  if (parseQrBankIds(JSON.stringify(ids)) === null) return false;
  const cleaned = Object.freeze(ids.map((id) => (id as string).trim().toUpperCase()));
  load();
  if (loadState === 'loading') pending = cleaned;
  apply(cleaned);
  // While loading, the merge on arrival persists; writing now would clobber the stored record.
  if (loadState === 'done') persist();
  return true;
}

export function useQrBankIds(): readonly string[] {
  useEffect(load, []);
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => bankIds,
    () => bankIds,
  );
}
