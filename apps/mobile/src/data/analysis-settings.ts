import * as SecureStore from 'expo-secure-store';
import { useEffect, useSyncExternalStore } from 'react';

/**
 * The Spending-analysis card's settings (item 2's card, edited in Settings > Phân tích chi
 * tiêu): the two daily-spend thresholds and the three sentences the card shows, one per
 * level. Persisted in SecureStore as one JSON record; no record means the defaults below
 * (thresholds 500.000đ / 1.000.000đ, sentences from the interface language).
 */

const KEY = 'spendmate.analysisSettings.v1';

/** The defaults Boss chốt: under 500.000đ is fine, over 1.000.000đ is over. */
export const ANALYSIS_DEFAULT_T1 = 500_000;
export const ANALYSIS_DEFAULT_T2 = 1_000_000;
/** A sentence is a short fragment, shown after "Bạn đã chi <số tiền>, ". */
export const ANALYSIS_SENTENCE_MAX = 80;

export interface AnalysisSettings {
  readonly t1: number;
  readonly t2: number;
  readonly s1: string;
  readonly s2: string;
  readonly s3: string;
}

/** Which level a day's spend falls in: under t1, up to t2 inclusive, or over t2. */
export function analysisLevel(amount: number, t1: number, t2: number): 1 | 2 | 3 {
  if (amount < t1) return 1;
  if (amount <= t2) return 2;
  return 3;
}

/**
 * A threshold in the short form the chips and trial labels use: 500.000đ → "500k",
 * 1.000.000đ → "1tr", 1.500.000đ → "1,5tr". Anything under a thousand keeps its digits.
 */
export function shortThreshold(amount: number): string {
  if (amount >= 1_000_000) {
    const millions = amount / 1_000_000;
    const text = Number.isInteger(millions)
      ? String(millions)
      : millions.toFixed(1).replace('.', ',').replace(/,0$/, '');
    return `${text}tr`;
  }
  if (amount >= 1_000) {
    const thousands = amount / 1_000;
    const text = Number.isInteger(thousands)
      ? String(thousands)
      : thousands.toFixed(1).replace('.', ',').replace(/,0$/, '');
    return `${text}k`;
  }
  return String(amount);
}

function isValidThreshold(amount: unknown): amount is number {
  return typeof amount === 'number' && Number.isSafeInteger(amount) && amount > 0;
}

function cleanSentence(sentence: unknown): string | null {
  if (typeof sentence !== 'string') return null;
  const trimmed = sentence.trim();
  if (trimmed === '' || trimmed.length > ANALYSIS_SENTENCE_MAX) return null;
  return trimmed;
}

/**
 * The settings held in stored text; anything missing, unreadable, or with a bad threshold
 * (t2 must be above t1) or an empty / too-long sentence is no settings at all, so the card
 * falls back to the defaults.
 */
export function parseAnalysisSettings(raw: string | null | undefined): AnalysisSettings | null {
  if (raw === null || raw === undefined) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  const { t1, t2, s1, s2, s3 } = parsed as Record<string, unknown>;
  if (!isValidThreshold(t1) || !isValidThreshold(t2) || t2 <= t1) return null;
  const first = cleanSentence(s1);
  const second = cleanSentence(s2);
  const third = cleanSentence(s3);
  if (first === null || second === null || third === null) return null;
  return Object.freeze({ t1, t2, s1: first, s2: second, s3: third });
}

let settings: AnalysisSettings | null = null;
let loadState: 'idle' | 'loading' | 'done' = 'idle';
// A change made while the stored record is still loading wins over it once it arrives,
// so a quick first edit is never overwritten by the load.
let pending: AnalysisSettings | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function persist() {
  const raw = settings === null ? null : JSON.stringify(settings);
  if (raw === null) {
    SecureStore.deleteItemAsync(KEY).catch(() => undefined);
    return;
  }
  SecureStore.setItemAsync(KEY, raw).catch(() => undefined);
}

function apply(next: AnalysisSettings | null) {
  if (next === settings) return;
  settings = next;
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
      apply(parseAnalysisSettings(raw));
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

export function getAnalysisSettings(): AnalysisSettings | null {
  load();
  return settings;
}

/**
 * Saves the card's settings. Thresholds must be positive safe integers with t2 above t1
 * and every sentence non-empty (at most 80 characters); anything else changes nothing.
 * Returns whether it took.
 */
export function setAnalysisSettings(next: AnalysisSettings): boolean {
  if (
    !isValidThreshold(next.t1) ||
    !isValidThreshold(next.t2) ||
    next.t2 <= next.t1 ||
    cleanSentence(next.s1) === null ||
    cleanSentence(next.s2) === null ||
    cleanSentence(next.s3) === null
  ) {
    return false;
  }
  const cleaned: AnalysisSettings = Object.freeze({
    t1: next.t1,
    t2: next.t2,
    s1: cleanSentence(next.s1) as string,
    s2: cleanSentence(next.s2) as string,
    s3: cleanSentence(next.s3) as string,
  });
  load();
  if (loadState === 'loading') pending = cleaned;
  apply(cleaned);
  // While loading, the merge on arrival persists; writing now would clobber the stored record.
  if (loadState === 'done') persist();
  return true;
}

export function useAnalysisSettings(): AnalysisSettings | null {
  useEffect(load, []);
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => settings,
    () => settings,
  );
}
