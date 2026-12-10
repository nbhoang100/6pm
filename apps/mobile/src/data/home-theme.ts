import * as SecureStore from 'expo-secure-store';
import { useEffect, useSyncExternalStore } from 'react';

const KEY = 'spendmate.home.dark.v2';

let dark = false;
let loaded = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function load() {
  if (loaded) return;
  loaded = true;
  SecureStore.getItemAsync(KEY)
    .then((value) => {
      const next = value === '1';
      if (next !== dark) {
        dark = next;
        emit();
      }
    })
    .catch(() => undefined);
}

export function setHomeDark(next: boolean) {
  load();
  if (next === dark) return;
  dark = next;
  emit();
  SecureStore.setItemAsync(KEY, next ? '1' : '0').catch(() => undefined);
}

export function useHomeDark(): boolean {
  useEffect(load, []);
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => dark,
    () => dark,
  );
}
