import { describe, expect, it, jest } from '@jest/globals';

import type * as AnalysisSettingsModule from './analysis-settings';

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    __store: store,
    getItemAsync: (key: string) => Promise.resolve(store.get(key) ?? null),
    setItemAsync: (key: string, value: string) => {
      store.set(key, value);
      return Promise.resolve();
    },
    deleteItemAsync: (key: string) => {
      store.delete(key);
      return Promise.resolve();
    },
  };
});

const KEY = 'spendmate.analysisSettings.v1';
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

interface SecureStoreMock {
  __store: Map<string, string>;
}

function fresh(seed?: string) {
  let secureStore!: SecureStoreMock;
  let mod!: typeof AnalysisSettingsModule;
  jest.isolateModules(() => {
    /* eslint-disable @typescript-eslint/no-require-imports -- isolateModules needs require */
    secureStore = require('expo-secure-store') as SecureStoreMock;
    if (seed !== undefined) secureStore.__store.set(KEY, seed);
    mod = require('./analysis-settings') as typeof AnalysisSettingsModule;
    /* eslint-enable @typescript-eslint/no-require-imports */
  });
  return { secureStore, mod };
}

describe('analysisLevel', () => {
  it('puts a spend under the first threshold at level 1, on it at level 2', async () => {
    const { mod } = fresh();
    expect(mod.analysisLevel(499_999, 500_000, 1_000_000)).toBe(1);
    expect(mod.analysisLevel(500_000, 500_000, 1_000_000)).toBe(2);
  });

  it('puts a spend on the second threshold at level 2, over it at level 3', async () => {
    const { mod } = fresh();
    expect(mod.analysisLevel(1_000_000, 500_000, 1_000_000)).toBe(2);
    expect(mod.analysisLevel(1_000_001, 500_000, 1_000_000)).toBe(3);
  });
});

describe('parseAnalysisSettings', () => {
  it('reads a good record', async () => {
    const { mod } = fresh();
    expect(
      mod.parseAnalysisSettings(
        JSON.stringify({ t1: 500000, t2: 1000000, s1: 'a', s2: 'b', s3: 'c' }),
      ),
    ).toEqual({ t1: 500000, t2: 1000000, s1: 'a', s2: 'b', s3: 'c' });
  });

  it('drops unreadable text, a second threshold not above the first, and empty sentences', async () => {
    const { mod } = fresh();
    expect(mod.parseAnalysisSettings('not json')).toBeNull();
    expect(
      mod.parseAnalysisSettings(
        JSON.stringify({ t1: 1000000, t2: 500000, s1: 'a', s2: 'b', s3: 'c' }),
      ),
    ).toBeNull();
    expect(
      mod.parseAnalysisSettings(
        JSON.stringify({ t1: 500000, t2: 1000000, s1: 'a', s2: '  ', s3: 'c' }),
      ),
    ).toBeNull();
    expect(mod.parseAnalysisSettings(null)).toBeNull();
  });
});

describe('setAnalysisSettings', () => {
  it('saves a good record and loads it back', async () => {
    const { secureStore, mod } = fresh();
    expect(
      mod.setAnalysisSettings({ t1: 400000, t2: 800000, s1: 'a', s2: 'b', s3: 'c' }),
    ).toBe(true);
    await flush();
    expect(secureStore.__store.get(KEY)).toBe(
      JSON.stringify({ t1: 400000, t2: 800000, s1: 'a', s2: 'b', s3: 'c' }),
    );
    const reloaded = fresh(secureStore.__store.get(KEY));
    reloaded.mod.getAnalysisSettings();
    await flush();
    expect(reloaded.mod.getAnalysisSettings()).toEqual({
      t1: 400000,
      t2: 800000,
      s1: 'a',
      s2: 'b',
      s3: 'c',
    });
  });

  it('refuses a second threshold not above the first', async () => {
    const { mod } = fresh();
    expect(
      mod.setAnalysisSettings({ t1: 800000, t2: 800000, s1: 'a', s2: 'b', s3: 'c' }),
    ).toBe(false);
    expect(mod.getAnalysisSettings()).toBeNull();
  });
});

describe('shortThreshold', () => {
  it('shortens the defaults the way the chips read', () => {
    const { mod } = fresh();
    expect(mod.shortThreshold(500000)).toBe('500k');
    expect(mod.shortThreshold(1000000)).toBe('1tr');
    expect(mod.shortThreshold(1500000)).toBe('1,5tr');
    expect(mod.shortThreshold(2500000)).toBe('2,5tr');
    expect(mod.shortThreshold(750)).toBe('750');
  });
});
