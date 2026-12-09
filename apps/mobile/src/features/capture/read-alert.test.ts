import { describe, expect, it, jest } from '@jest/globals';

import { currencyOf, type HeardWords, type InboxSpend, type InboxUnread } from '@6pm/domain';

import type { ApiRequest } from '../api/api-client';
import type { AiMode } from '../privacy/ai-mode';
import { aiModeSettings } from '../privacy/ai-mode-stand-in';
import { createReadAlerts } from './read-alert';

// Every name, account and amount here is made up.

const words = (body: string): HeardWords => ({
  app: 'MB Bank',
  title: 'Thông báo biến động số dư',
  subtitle: '',
  body,
});
const MB =
  'TK 0123456789012|GD: -50,000VND 18/11/26 09:41|SD: 1,250,000VND|ND: Thanh toan QR-PHO HOA';

let n = 0;
const id = () => {
  n += 1;
  return `0b6f3f8e-2a4c-8d7e-9f10-${String(n).padStart(12, '0')}`;
};

const caught = (over: Partial<InboxSpend> = {}): InboxSpend => ({
  v: 1,
  id: id(),
  kind: 'spend',
  source: 'alert',
  status: 'caught',
  at: '2026-11-18T02:41:00.000Z',
  amount: 50_000,
  merchant: 'PHO HOA',
  categoryId: 'transport',
  receipt: { bank: 'MB Bank', namingLines: [] },
  direction: 'out',
  atKind: 'delivered',
  alertWords: words(MB),
  ...over,
});

const unread = (body = 'Quý khách vừa quẹt 85.000đ ở The Coffee House'): InboxUnread => ({
  v: 1,
  id: id(),
  kind: 'unread',
  at: '2026-11-18T02:41:05.000Z',
  date: '2026-11-18T02:41:00.000Z',
  bank: 'MB Bank',
  alertWords: words(body),
});

const categories = [
  { id: 'food', name: 'Food' },
  { id: 'drinks', name: 'Drinks' },
  { id: 'transport', name: 'Transport' },
];

function setup(
  answer: (call: ApiRequest<unknown>) => Promise<unknown>,
  { ruled = null, mode = 'server' }: { ruled?: string | null; mode?: AiMode } = {},
) {
  const request = jest.fn((call: ApiRequest<unknown>) => answer(call));
  const reader = createReadAlerts({
    request: request as never,
    settings: aiModeSettings(mode),
    ruleCategory: () => Promise.resolve(ruled),
    categories: () => categories,
    home: () => currencyOf('VND'),
  });
  type Items = Parameters<typeof reader>[0];
  const read = async (items: Items) => (await reader(items)).answers;
  const outcomes = async (items: Items) => (await reader(items)).outcomes;
  return { read, outcomes, request };
}

const phoHoa = () =>
  Promise.resolve({ moved: 'out', amount: 1, merchant: 'Phở Hòa', category: 'Food' });


describe('offline bank alert reading', () => {
  for (const mode of ['server', 'device'] as const) {
    it(`preserves caught transactions in legacy ${mode} mode`, async () => {
      const { read, request } = setup(phoHoa, { mode });
      const item = caught();
      const before = JSON.stringify(item);

      expect((await read([item])).has(item.id)).toBe(false);
      expect(JSON.stringify(item)).toBe(before);
      expect(request).not.toHaveBeenCalled();
    });

    it(`does not invent a transaction from unread alerts in ${mode} mode`, async () => {
      const { read, request } = setup(phoHoa, { mode });
      const item = unread();

      expect((await read([item])).get(item.id)).toEqual({ kind: 'none' });
      expect(request).not.toHaveBeenCalled();
    });
  }

  it('records local processing without uploading bank information', async () => {
    const { outcomes, request } = setup(phoHoa);
    const item = caught();

    expect((await outcomes([item])).get(item.id)).toBe('device');
    expect(request).not.toHaveBeenCalled();
  });

  it('ignores transactions without alert words', async () => {
    const { outcomes, request } = setup(phoHoa);
    const { alertWords: _none, ...bare } = caught();

    expect((await outcomes([bare])).size).toBe(0);
    expect(request).not.toHaveBeenCalled();
  });
});
