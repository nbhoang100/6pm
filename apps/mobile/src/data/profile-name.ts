import * as SecureStore from 'expo-secure-store';

import type { LocalDate } from '@6pm/domain';

import type { MoneyStore } from './money-store';
import { readPlan, writePlan } from './plan-settings';

/** The name SpendMate calls the person: whitespace collapsed, trimmed, at most 24. */
export function normalizeProfileName(value: string): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, 24);
}

/** Whether the one-time name prompt has been answered or skipped. */
const PROMPT_KEY = 'spendmate.profileName.prompted.v1';

export async function readProfileNamePrompted(): Promise<boolean> {
  const saved = await SecureStore.getItemAsync(PROMPT_KEY).catch(() => null);
  return saved === '1';
}

export async function markProfileNamePrompted(): Promise<void> {
  await SecureStore.setItemAsync(PROMPT_KEY, '1').catch(() => undefined);
}

/**
 * Saves the name on the plan (clears it when empty, so Home falls back to the old title),
 * then reloads the snapshot so the home title updates at once.
 */
export async function saveProfileName(
  store: MoneyStore,
  today: LocalDate,
  name: string,
): Promise<void> {
  const plan = await readPlan(store.db);
  if (plan === null) return;
  const displayName = normalizeProfileName(name);
  const { displayName: _old, ...rest } = plan;
  await writePlan(store.db, displayName ? { ...rest, displayName } : rest);
  await store.loadInTurn(today);
}
