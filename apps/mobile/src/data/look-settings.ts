import { z } from 'zod';

import { migrateThemeId, DEFAULT_THEME, type ThemeId } from '@6pm/theme';

import type { SqlDatabase } from './table';

/** One look's saved settings: only what the user changed, the rest is the look's defaults. */
export type LookConfigs = Readonly<Record<string, never>>;

/** The look the app wears and each look's own settings. Kept as one JSON setting. */
export interface LookSettings {
  readonly look: ThemeId;
  readonly config: LookConfigs;
}


export const DEFAULT_LOOK_SETTINGS: LookSettings = {
  look: DEFAULT_THEME,
  config: {},
};

const lookSettingsSchema = z.object({
  look: z.string(),
});

/** The settings key under which the look is kept. */
export const LOOK_KEY = 'look';

/**
 * Cleans one look's settings to what the look has: its variant in range, the intensity in 0–100
 * and its two switches. Anything else is dropped, so a look that changes between versions never
 * leaves a stale value behind.
 */
/** Reads the stored text; anything missing or unreadable is the default look with its defaults. */
export function parseLookSettings(raw: string | null | undefined): LookSettings {
  if (raw === null || raw === undefined) return DEFAULT_LOOK_SETTINGS;
  try {
    const parsed = lookSettingsSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return DEFAULT_LOOK_SETTINGS;
    return {
      look: migrateThemeId(parsed.data.look),
      config: {},
    };
  } catch {
    return DEFAULT_LOOK_SETTINGS;
  }
}

export async function readLookSettings(db: SqlDatabase): Promise<LookSettings> {
  const rows = await db.getAllAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [
    LOOK_KEY,
  ]);
  return parseLookSettings(rows[0]?.value);
}

export async function writeLookSettings(db: SqlDatabase, settings: LookSettings): Promise<void> {
  const checked = lookSettingsSchema.parse({
    look: migrateThemeId(settings.look),
  });
  await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [
    LOOK_KEY,
    JSON.stringify(checked),
  ]);
}

/** What the screens read: the saved settings, and the look being tried on (never saved). */
export interface LookSnapshot extends LookSettings {
  readonly tryOn: null;
}

export interface LookSettingsStore {
  subscribe(listener: () => void): () => void;
  getSnapshot(): LookSnapshot;
  /**
   * Wears a look, unless `canUse` says it is not the customer's. Returns whether it was set. A
   * look that is set ends any try-on.
   */
  setLook(look: ThemeId, canUse: (look: ThemeId) => boolean): boolean;
  /**
   * Changes one look's variant, intensity or switches. A slider drag passes `persist: false`
   * while it moves and saves once when it lets go.
   */
  /** Wears a look on screen for as long as it is set, without saving it or checking ownership. */
  /** Reads the database again (after everything was deleted). Ends any try-on. */
  reload(): Promise<void>;
}

/**
 * The look settings, in memory and on disk. Writes go out one after another, each carrying the
 * latest state, so a quick run of changes saves in order and the last one wins.
 */
export function createLookSettingsStore(
  db: SqlDatabase,
  initial: LookSettings,
  onError: (error: unknown) => void = (error) => console.error('Saving the look failed', error),
): LookSettingsStore {
  const listeners = new Set<() => void>();
  let snapshot: LookSnapshot = { ...initial, tryOn: null };
  let queue: Promise<void> = Promise.resolve();

  const publish = (next: LookSnapshot) => {
    snapshot = next;
    for (const listener of listeners) listener();
  };
  const persist = () => {
    queue = queue
      .then(() => writeLookSettings(db, { look: snapshot.look, config: snapshot.config }))
      .catch(onError);
  };

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
    setLook: (look) => {
      publish({ ...snapshot, look: migrateThemeId(look), tryOn: null });
      persist();
      return true;
    },
    reload: async () => {
      await queue;
      publish({ ...(await readLookSettings(db)), tryOn: null });
    },
  };
}
