import { describe, expect, it, jest } from '@jest/globals';

import type * as CategoryOrder from './category-order';

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    __store: store,
    getItemAsync: (key: string) => Promise.resolve(store.get(key) ?? null),
    setItemAsync: (key: string, value: string) => {
      store.set(key, value);
      return Promise.resolve();
    },
  };
});

const KEY = 'spendmate.categoryOrder.v1';
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

interface SecureStoreMock {
  __store: Map<string, string>;
}

function fresh(seed?: string) {
  let secureStore!: SecureStoreMock;
  let mod!: typeof CategoryOrder;
  jest.isolateModules(() => {
    /* eslint-disable @typescript-eslint/no-require-imports -- isolateModules needs require */
    secureStore = require('expo-secure-store') as SecureStoreMock;
    if (seed !== undefined) secureStore.__store.set(KEY, seed);
    mod = require('./category-order') as typeof CategoryOrder;
    /* eslint-enable @typescript-eslint/no-require-imports */
  });
  return { secureStore, mod };
}

describe('parseCategoryOrder', () => {
  it('reads keys in order, dropping blanks and repeats', async () => {
    const { mod } = fresh();
    expect(mod.parseCategoryOrder(JSON.stringify(['shop', 'food', 'food', ' ', 'move']))).toEqual([
      'shop',
      'food',
      'move',
    ]);
  });

  it('drops unreadable text and non-arrays', async () => {
    const { mod } = fresh();
    expect(mod.parseCategoryOrder('not json')).toEqual([]);
    expect(mod.parseCategoryOrder(JSON.stringify({ food: 1 }))).toEqual([]);
    expect(mod.parseCategoryOrder(null)).toEqual([]);
  });
});

describe('setCategoryOrder', () => {
  it('saves the order and loads it back', async () => {
    const { secureStore, mod } = fresh();
    expect(mod.getCategoryOrder()).toEqual([]);
    mod.setCategoryOrder(['shop', 'food']);
    await flush();
    expect(secureStore.__store.get(KEY)).toBe(JSON.stringify(['shop', 'food']));
    const reloaded = fresh(secureStore.__store.get(KEY));
    reloaded.mod.getCategoryOrder();
    await flush();
    expect(reloaded.mod.getCategoryOrder()).toEqual(['shop', 'food']);
  });
});
