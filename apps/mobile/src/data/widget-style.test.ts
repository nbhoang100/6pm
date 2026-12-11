import { describe, expect, it, jest } from '@jest/globals';

import type * as WidgetStyleModule from './widget-style';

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

const KEY = 'spendmate.widgetStyle.v1';
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

interface SecureStoreMock {
  __store: Map<string, string>;
}

function fresh(seed?: string) {
  let secureStore!: SecureStoreMock;
  let mod!: typeof WidgetStyleModule;
  jest.isolateModules(() => {
    /* eslint-disable @typescript-eslint/no-require-imports -- isolateModules needs require */
    secureStore = require('expo-secure-store') as SecureStoreMock;
    if (seed !== undefined) secureStore.__store.set(KEY, seed);
    mod = require('./widget-style') as typeof WidgetStyleModule;
    /* eslint-enable @typescript-eslint/no-require-imports */
  });
  return { secureStore, mod };
}

describe('parseWidgetStyle', () => {
  it('reads the three styles and falls back to today', async () => {
    const { mod } = fresh();
    expect(mod.parseWidgetStyle(JSON.stringify('month'))).toBe('month');
    expect(mod.parseWidgetStyle(JSON.stringify('quick'))).toBe('quick');
    expect(mod.parseWidgetStyle(JSON.stringify('other'))).toBe('today');
    expect(mod.parseWidgetStyle('not json')).toBe('today');
    expect(mod.parseWidgetStyle(null)).toBe('today');
  });
});

describe('setWidgetStyle', () => {
  it('defaults to today and saves a new style', async () => {
    const { secureStore, mod } = fresh();
    expect(mod.getWidgetStyle()).toBe('today');
    mod.setWidgetStyle('month');
    await flush();
    expect(secureStore.__store.get(KEY)).toBe(JSON.stringify('month'));
    const reloaded = fresh(secureStore.__store.get(KEY));
    reloaded.mod.getWidgetStyle();
    await flush();
    expect(reloaded.mod.getWidgetStyle()).toBe('month');
  });
});
