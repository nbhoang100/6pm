import { describe, expect, it, jest } from '@jest/globals';

import {
  createLookSettingsStore,
  DEFAULT_LOOK_SETTINGS,
  parseLookSettings,
  readLookSettings,
  writeLookSettings,
} from './look-settings';

import type { SqlDatabase } from './table';

function database() {
  let value: string | null = null;

  const db = {
    getAllAsync: jest.fn(async () =>
      value === null ? [] : [{ value }],
    ),
    runAsync: jest.fn(async (_sql: string, args: unknown[]) => {
      value = String(args[1]);
      return { changes: 1, lastInsertRowId: 1 };
    }),
  };

  return {
    db: db as unknown as SqlDatabase,
    raw: () => value,
    seed: (raw: string | null) => { value = raw; },
    writes: db.runAsync,
  };
}

describe('theme settings', () => {
  it.each([null, undefined, '', '{', '{}', 'null'])(
    'defaults safely for invalid settings: %s',
    (raw) => {
      expect(parseLookSettings(raw)).toEqual(DEFAULT_LOOK_SETTINGS);
    },
  );

  it.each([
    ['basic', 'white'],
    ['golden', 'white'],
    ['glaze', 'white'],
    ['riso', 'white'],
    ['cafe', 'white'],
    ['paper', 'white'],
    ['neon', 'white'],
    ['expo', 'white'],
    ['lantern', 'white'],
    ['lacquer', 'white'],
    ['monsoon', 'white'],
    ['emerald', 'white'],
    ['midnight', 'white'],
    ['sand', 'white'],
  ])('migrates %s to %s', (old, expected) => {
    expect(parseLookSettings(JSON.stringify({
      look: old,
      config: { neon: { v: 3, k: 90, sign: true } },
      tryOn: 'expo',
    }))).toEqual({
      look: expected,
      config: {},
    });
  });

  it('ignores malformed legacy configuration', () => {
    expect(parseLookSettings(JSON.stringify({
      look: 'midnight',
      config: 'obsolete',
    })).look).toBe('white');
  });

  it('defaults unknown themes to Clean White', () => {
    expect(parseLookSettings('{"look":"unknown"}').look)
      .toBe('white');
  });

  it.each(['white'] as const)(
    'persists only the selected theme: %s',
    async (look) => {
      const { db, raw } = database();

      await writeLookSettings(db, { look, config: {} });

      expect(JSON.parse(raw()!)).toEqual({ look });
      expect(await readLookSettings(db)).toEqual({
        look,
        config: {},
      });
    },
  );

  it('allows Clean White without purchase ownership', async () => {
    const { db } = database();
    const store = createLookSettingsStore(db, DEFAULT_LOOK_SETTINGS);

    for (const look of ['white'] as const) {
      expect(store.setLook(look, () => false)).toBe(true);
      expect(store.getSnapshot().look).toBe(look);
    }

    await store.reload();
    expect(store.getSnapshot().look).toBe('white');
  });

  it('notifies subscribers and supports unsubscribe', () => {
    const { db } = database();
    const store = createLookSettingsStore(db, DEFAULT_LOOK_SETTINGS);
    const listener = jest.fn();
    const unsubscribe = store.subscribe(listener);

    store.setLook('white', () => true);
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    store.setLook('white', () => true);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('persists the final selection after rapid changes', async () => {
    const { db, raw } = database();
    const store = createLookSettingsStore(db, DEFAULT_LOOK_SETTINGS);

    store.setLook('white', () => true);
    store.setLook('white', () => true);
    store.setLook('white', () => true);

    await store.reload();

    expect(JSON.parse(raw()!)).toEqual({ look: 'white' });
    expect(store.getSnapshot().look).toBe('white');
  });

  it('recovers after a failed write', async () => {
    const { db, writes } = database();
    const onError = jest.fn();

    writes.mockRejectedValueOnce(new Error('write failed'));

    const store = createLookSettingsStore(
      db, DEFAULT_LOOK_SETTINGS, onError,
    );

    store.setLook('white', () => true);
    store.setLook('white', () => true);

    await store.reload();

    expect(onError).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot().look).toBe('white');
  });

  it('reloads defaults after settings are deleted', async () => {
    const { db, seed } = database();
    const store = createLookSettingsStore(db, DEFAULT_LOOK_SETTINGS);

    store.setLook('white', () => true);
    await store.reload();

    seed(null);
    await store.reload();

    expect(store.getSnapshot()).toEqual({
      ...DEFAULT_LOOK_SETTINGS,
      tryOn: null,
    });
  });
});
