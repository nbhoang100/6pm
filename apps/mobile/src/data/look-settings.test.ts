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
    ['basic', 'sand'],
    ['golden', 'sand'],
    ['glaze', 'sand'],
    ['riso', 'sand'],
    ['cafe', 'sand'],
    ['paper', 'sand'],
    ['neon', 'midnight'],
    ['expo', 'midnight'],
    ['lantern', 'midnight'],
    ['lacquer', 'emerald'],
    ['monsoon', 'emerald'],
    ['emerald', 'emerald'],
    ['midnight', 'midnight'],
    ['sand', 'sand'],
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
    })).look).toBe('midnight');
  });

  it('defaults unknown themes to Emerald', () => {
    expect(parseLookSettings('{"look":"unknown"}').look)
      .toBe('emerald');
  });

  it.each(['emerald', 'midnight', 'sand'] as const)(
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

  it('allows all three themes without purchase ownership', async () => {
    const { db } = database();
    const store = createLookSettingsStore(db, DEFAULT_LOOK_SETTINGS);

    for (const look of ['emerald', 'midnight', 'sand'] as const) {
      expect(store.setLook(look, () => false)).toBe(true);
      expect(store.getSnapshot().look).toBe(look);
    }

    await store.reload();
    expect(store.getSnapshot().look).toBe('sand');
  });

  it('notifies subscribers and supports unsubscribe', () => {
    const { db } = database();
    const store = createLookSettingsStore(db, DEFAULT_LOOK_SETTINGS);
    const listener = jest.fn();
    const unsubscribe = store.subscribe(listener);

    store.setLook('midnight', () => true);
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    store.setLook('sand', () => true);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('persists the final selection after rapid changes', async () => {
    const { db, raw } = database();
    const store = createLookSettingsStore(db, DEFAULT_LOOK_SETTINGS);

    store.setLook('midnight', () => true);
    store.setLook('sand', () => true);
    store.setLook('emerald', () => true);

    await store.reload();

    expect(JSON.parse(raw()!)).toEqual({ look: 'emerald' });
    expect(store.getSnapshot().look).toBe('emerald');
  });

  it('recovers after a failed write', async () => {
    const { db, writes } = database();
    const onError = jest.fn();

    writes.mockRejectedValueOnce(new Error('write failed'));

    const store = createLookSettingsStore(
      db, DEFAULT_LOOK_SETTINGS, onError,
    );

    store.setLook('midnight', () => true);
    store.setLook('sand', () => true);

    await store.reload();

    expect(onError).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot().look).toBe('sand');
  });

  it('reloads defaults after settings are deleted', async () => {
    const { db, seed } = database();
    const store = createLookSettingsStore(db, DEFAULT_LOOK_SETTINGS);

    store.setLook('midnight', () => true);
    await store.reload();

    seed(null);
    await store.reload();

    expect(store.getSnapshot()).toEqual({
      ...DEFAULT_LOOK_SETTINGS,
      tryOn: null,
    });
  });
});
