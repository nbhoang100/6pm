import * as SecureStore from 'expo-secure-store';
import { useEffect, useSyncExternalStore } from 'react';

/**
 * Which style the home-screen widget shows (chosen in Settings > Tiện ích SpendMate >
 * Cài đặt widget): today, this month, or quick add. Persisted in SecureStore; no record
 * means the Hôm nay style.
 */

const KEY = 'spendmate.widgetStyle.v1';

export type WidgetStyle = 'today' | 'month' | 'quick';

export const WIDGET_STYLES: readonly WidgetStyle[] = ['today', 'month', 'quick'];

export function isWidgetStyle(value: unknown): value is WidgetStyle {
  return value === 'today' || value === 'month' || value === 'quick';
}

/** The style held in stored text; anything else is the Hôm nay style. */
export function parseWidgetStyle(raw: string | null | undefined): WidgetStyle {
  if (raw === null || raw === undefined) return 'today';
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return 'today';
  }
  return isWidgetStyle(parsed) ? parsed : 'today';
}

let style: WidgetStyle = 'today';
let loadState: 'idle' | 'loading' | 'done' = 'idle';
// A change made while the stored record is still loading wins over it once it arrives,
// so a quick first pick is never overwritten by the load.
let pending: WidgetStyle | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function persist() {
  SecureStore.setItemAsync(KEY, JSON.stringify(style)).catch(() => undefined);
}

function apply(next: WidgetStyle) {
  if (next === style) return;
  style = next;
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
      apply(parseWidgetStyle(raw));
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

export function getWidgetStyle(): WidgetStyle {
  load();
  return style;
}

/** Saves the widget style. */
export function setWidgetStyle(next: WidgetStyle): void {
  load();
  if (loadState === 'loading') pending = next;
  apply(next);
  // While loading, the merge on arrival persists; writing now would clobber the stored record.
  if (loadState === 'done') persist();
}

export function useWidgetStyle(): WidgetStyle {
  useEffect(load, []);
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => style,
    () => style,
  );
}
