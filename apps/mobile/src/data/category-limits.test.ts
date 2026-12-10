import { describe, expect, it, jest } from '@jest/globals';

import type * as CategoryLimits from './category-limits';

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  const calls = { get: 0, set: 0 };
  return {
    __store: store,
    __calls: calls,
    getItemAsync: (key: string) => {
      calls.get += 1;
      return Promise.resolve(store.get(key) ?? null);
    },
    setItemAsync: (key: string, value: string) => {
      calls.set += 1;
      store.set(key, value);
      return Promise.resolve();
    },
  };
});

const KEY = 'spendmate.categoryLimits.v1';
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

interface SecureStoreMock {
  __store: Map<string, string>;
  __calls: { get: number; set: number };
}

function fresh(seed?: string) {
  let secureStore!: SecureStoreMock;
  let limits!: typeof CategoryLimits;
  jest.isolateModules(() => {
    // A fresh module registry per test, so the store and its load start over each time.
    /* eslint-disable @typescript-eslint/no-require-imports -- isolateModules needs require */
    secureStore = require('expo-secure-store') as SecureStoreMock;
    if (seed !== undefined) secureStore.__store.set(KEY, seed);
    limits = require('./category-limits') as typeof CategoryLimits;
    /* eslint-enable @typescript-eslint/no-require-imports */
  });
  return { secureStore, ...limits };
}

describe('parseCategoryLimits', () => {
  it('keeps positive whole amounts and drops everything else', () => {
    const { parseCategoryLimits } = fresh();
    expect(
      parseCategoryLimits(
        JSON.stringify({
          food: 3_000_000,
          cafe: 0,
          travel: -5,
          fun: 1.5,
          bills: '500000',
          '': 100,
          huge: Number.MAX_SAFE_INTEGER + 1,
        }),
      ),
    ).toEqual({ food: 3_000_000 });
  });

  it('reads missing or unreadable text as no limits', () => {
    const { parseCategoryLimits } = fresh();
    expect(parseCategoryLimits(null)).toEqual({});
    expect(parseCategoryLimits(undefined)).toEqual({});
    expect(parseCategoryLimits('not json')).toEqual({});
    expect(parseCategoryLimits('[1,2]')).toEqual({});
    expect(parseCategoryLimits('"food"')).toEqual({});
  });
});

describe('setCategoryLimit / deleteCategoryLimit', () => {
  it('sets, replaces, deletes, and persists each change', async () => {
    const { secureStore, deleteCategoryLimit, getCategoryLimits, setCategoryLimit } = fresh();
    expect(setCategoryLimit('food', 3_000_000)).toBe(true);
    await flush();
    expect(getCategoryLimits()).toEqual({ food: 3_000_000 });
    expect(JSON.parse(secureStore.__store.get(KEY) ?? '')).toEqual({ food: 3_000_000 });

    expect(setCategoryLimit('food', 2_500_000)).toBe(true);
    expect(setCategoryLimit('cafe', 500_000)).toBe(true);
    expect(getCategoryLimits()).toEqual({ food: 2_500_000, cafe: 500_000 });

    expect(deleteCategoryLimit('food')).toBe(true);
    expect(deleteCategoryLimit('food')).toBe(false);
    expect(getCategoryLimits()).toEqual({ cafe: 500_000 });
    await flush();
    expect(JSON.parse(secureStore.__store.get(KEY) ?? '')).toEqual({ cafe: 500_000 });
  });

  it('rejects a blank id and any amount that is not a positive safe integer', () => {
    const { getCategoryLimits, setCategoryLimit } = fresh();
    for (const amount of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 53]) {
      expect(setCategoryLimit('food', amount)).toBe(false);
    }
    expect(setCategoryLimit('', 100_000)).toBe(false);
    expect(setCategoryLimit('   ', 100_000)).toBe(false);
    expect(getCategoryLimits()).toEqual({});
  });
});

describe('loading the stored record', () => {
  it('loads once, however many changes follow', async () => {
    const { secureStore, deleteCategoryLimit, setCategoryLimit } = fresh(
      JSON.stringify({ food: 1_000_000 }),
    );
    setCategoryLimit('cafe', 500_000);
    await flush();
    setCategoryLimit('travel', 2_000_000);
    deleteCategoryLimit('cafe');
    await flush();
    expect(secureStore.__calls.get).toBe(1);
  });

  it('lets an edit made before the load lands win over the stored record', async () => {
    const { secureStore, deleteCategoryLimit, getCategoryLimits, setCategoryLimit } = fresh(
      JSON.stringify({ food: 1_000_000, cafe: 500_000 }),
    );
    // Both happen while the stored record is still loading.
    setCategoryLimit('food', 3_000_000);
    deleteCategoryLimit('cafe');
    await flush();
    expect(getCategoryLimits()).toEqual({ food: 3_000_000 });
    expect(JSON.parse(secureStore.__store.get(KEY) ?? '')).toEqual({ food: 3_000_000 });
  });

  it('survives a corrupted stored record', async () => {
    const { getCategoryLimits, setCategoryLimit } = fresh('{broken');
    setCategoryLimit('food', 1_000_000);
    await flush();
    expect(getCategoryLimits()).toEqual({ food: 1_000_000 });
  });
});
