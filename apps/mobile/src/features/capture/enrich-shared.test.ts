import { describe, expect, it, jest } from '@jest/globals';

import type { InboxSpend } from '@6pm/domain';

import type { ApiRequest } from '../api/api-client';
import type { AiMode } from '../privacy/ai-mode';
import { aiModeSettings } from '../privacy/ai-mode-stand-in';
import { createEnrichShared } from './enrich-shared';

const shared = (receipt: Partial<NonNullable<InboxSpend['receipt']>> = {}): InboxSpend => ({
  v: 1,
  id: '0b6f3f8e-2a4c-4d7e-9f10-8a1b2c3d4e5f',
  kind: 'spend',
  source: 'shared',
  status: 'caught',
  at: '2026-10-09T09:40:00.000Z',
  amount: 120_000,
  merchant: 'CONG TY TNHH VONG TRON DO',
  categoryId: null,
  receipt: {
    bank: 'Vietcombank',
    code: 'FT26282917400',
    namingLines: ['Tên người nhận', 'CONG TY TNHH VONG TRON DO', 'Số tài khoản'],
    payeeSure: false,
    ...receipt,
  },
});

const categories = [
  { id: 'food', name: 'Food' },
  { id: 'shopping', name: 'Shopping' },
  { id: 'tet', name: 'Tết 2027' },
];

function setup(
  answer: () => Promise<unknown>,
  ruled: string | null = null,
  mode: AiMode = 'server',
) {
  const request = jest.fn((call: ApiRequest<unknown>) => {
    void call;
    return answer();
  });
  const enrich = createEnrichShared({
    request: request as never,
    settings: aiModeSettings(mode),
    ruleCategory: () => Promise.resolve(ruled),
    categories: () => categories,
  });
  return { enrich, request };
}


describe('offline shared receipts', () => {
  for (const mode of ['server', 'device'] as const) {
    it(`keeps the complete receipt in ${mode} mode`, async () => {
      const { enrich, request } = setup(
        () => Promise.resolve({ merchant: 'Other', category: 'Food' }),
        null,
        mode,
      );

      const item = shared();
      const before = JSON.stringify(item);

      expect(await enrich(item)).toEqual(item);
      expect(JSON.stringify(item)).toBe(before);
      expect(request).not.toHaveBeenCalled();
    });
  }

  it('preserves a manually chosen category', async () => {
    const { enrich, request } = setup(() => Promise.resolve({}));
    const item = { ...shared(), categoryId: 'shopping' };

    expect(await enrich(item)).toEqual(item);
    expect(request).not.toHaveBeenCalled();
  });

  it('preserves legacy receipt formats', async () => {
    const { enrich, request } = setup(() => Promise.resolve({}));
    const item = shared();
    delete item.receipt?.payeeSure;

    expect(await enrich(item)).toEqual(item);
    expect(request).not.toHaveBeenCalled();
  });
});
