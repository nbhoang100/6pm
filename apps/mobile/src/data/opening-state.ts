import * as SecureStore from 'expo-secure-store';

export type OpeningNotificationState = 'granted' | 'later' | 'denied';

export interface OpeningState {
  readonly done: boolean;
  readonly name: string;
  readonly notification: OpeningNotificationState;
}

const KEY = 'spendmate.opening.v2';

export async function readOpeningState(): Promise<OpeningState | null> {
  const raw = await SecureStore.getItemAsync(KEY).catch(() => null);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<OpeningState>;
    if (parsed.done !== true) return null;
    return {
      done: true,
      name: typeof parsed.name === 'string' ? parsed.name : '',
      notification:
        parsed.notification === 'granted' || parsed.notification === 'denied'
          ? parsed.notification
          : 'later',
    };
  } catch {
    return null;
  }
}

export async function saveOpeningState(state: OpeningState): Promise<void> {
  await SecureStore.setItemAsync(KEY, JSON.stringify(state)).catch(() => undefined);
}
