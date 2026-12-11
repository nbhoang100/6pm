import { describe, expect, it, jest } from '@jest/globals';

import type * as QrBanks from './qr-banks';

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

const KEY = 'spendmate.qrBanks.v1';
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

interface SecureStoreMock {
  __store: Map<string, string>;
}

function fresh(seed?: string) {
  let secureStore!: SecureStoreMock;
  let mod!: typeof QrBanks;
  jest.isolateModules(() => {
    /* eslint-disable @typescript-eslint/no-require-imports -- isolateModules needs require */
    secureStore = require('expo-secure-store') as SecureStoreMock;
    if (seed !== undefined) secureStore.__store.set(KEY, seed);
    mod = require('./qr-banks') as typeof QrBanks;
    /* eslint-enable @typescript-eslint/no-require-imports */
  });
  return { secureStore, mod };
}

describe('parseQrBankIds', () => {
  it('reads three codes, upper-cased, in order', async () => {
    const { mod } = fresh();
    expect(mod.parseQrBankIds(JSON.stringify(['vcb', 'MOMO', 'bidv']))).toEqual([
      'VCB',
      'MOMO',
      'BIDV',
    ]);
  });

  it('drops anything that is not exactly three different codes', async () => {
    const { mod } = fresh();
    expect(mod.parseQrBankIds(JSON.stringify(['VCB', 'MOMO']))).toBeNull();
    expect(mod.parseQrBankIds(JSON.stringify(['VCB', 'VCB', 'BIDV']))).toBeNull();
    expect(mod.parseQrBankIds(JSON.stringify(['VCB', '', 'BIDV']))).toBeNull();
    expect(mod.parseQrBankIds('not json')).toBeNull();
    expect(mod.parseQrBankIds(null)).toBeNull();
  });
});

describe('setQrBankIds', () => {
  it('defaults to Vietcombank, MoMo, BIDV and saves a new three', async () => {
    const { secureStore, mod } = fresh();
    expect(mod.getQrBankIds()).toEqual(['VCB', 'MOMO', 'BIDV']);
    expect(mod.setQrBankIds(['TCB', 'TPB', 'MB'])).toBe(true);
    await flush();
    expect(secureStore.__store.get(KEY)).toBe(JSON.stringify(['TCB', 'TPB', 'MB']));
    expect(mod.setQrBankIds(['TCB', 'TPB'])).toBe(false);
    expect(mod.getQrBankIds()).toEqual(['TCB', 'TPB', 'MB']);
  });
});
