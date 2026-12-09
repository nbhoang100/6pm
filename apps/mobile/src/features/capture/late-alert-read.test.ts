import { describe, expect, it, jest } from '@jest/globals';

import { currencyOf, type AlertReadWaiting, type LateReadRow } from '@6pm/domain';

import { createAlertReadsWaiting, memoryAlertReadWaitingFile } from '../../data/alert-read-waiting';
import type { ApiRequest } from '../api/api-client';
import type { AiMode } from '../privacy/ai-mode';
import { aiModeSettings } from '../privacy/ai-mode-stand-in';
import { createLateAlertReads } from './late-alert-read';

// Every name, account and amount here is made up.

const CAME = Date.parse('2026-11-20T04:11:19.000Z');
const OUT =
  'Số dư TK VCB 1028067596 -10,000 VND lúc 20-11-2026 11:11:18. Số dư 17,972 VND. Ref Ecom.MOMO.CashIn';

const entry = (captureId: string, over: Partial<AlertReadWaiting> = {}): AlertReadWaiting => ({
  spendId: captureId,
  captureId,
  at: new Date(CAME).toISOString(),
  words: { app: 'com.VCB', title: 'Thông báo VCB', subtitle: '', body: OUT },
  read: { direction: 'out', amount: 10_000, merchant: '' },
  saved: { merchant: '', categoryId: 'food' },
  ...over,
});

const categories = [
  { id: 'food', name: 'Food' },
  { id: 'bills', name: 'Bills' },
  { id: 'transport', name: 'Transport' },
];

const says = (over: object = {}) => ({
  moved: 'out',
  amount: 1,
  merchant: 'MoMo',
  category: 'Bills',
  ...over,
});

async function setup(
  entries: readonly AlertReadWaiting[],
  answer: (call: ApiRequest<unknown>) => Promise<unknown>,
  {
    mode = 'server',
    rows = {},
    ruled = {},
    before = null,
  }: {
    mode?: AiMode;
    rows?: Record<string, Partial<LateReadRow> | null>;
    ruled?: Record<string, string>;
    before?: { merchant: string; categoryId: string } | null;
  } = {},
) {
  const waiting = createAlertReadsWaiting(memoryAlertReadWaitingFile(), () => CAME + 60_000);
  for (const kept of entries) await waiting.keep(kept);
  const request = jest.fn((call: ApiRequest<unknown>) => answer(call));
  const updates: [string, object][] = [];
  const sightings: [string, string, string][] = [];
  const late = createLateAlertReads({
    request: request as never,
    settings: aiModeSettings(mode),
    ruleCategory: (merchant) => Promise.resolve(ruled[merchant] ?? null),
    categories: () => categories,
    home: () => currencyOf('VND'),
    waiting,
    row: (id) => {
      const over = rows[id];
      return Promise.resolve(
        over === null
          ? null
          : {
              id,
              source: 'alert',
              status: 'caught',
              direction: null,
              merchant: '',
              categoryId: 'food',
              ...over,
            },
      );
    },
    namedBefore: () => Promise.resolve(before),
    renameSighting: (spendId, captureId, payee) => {
      sightings.push([spendId, captureId, payee]);
      return Promise.resolve();
    },
    update: (id, patch) => {
      updates.push([id, patch]);
      return Promise.resolve(null);
    },
  });
  const left = async () => (await waiting.list()).map((e) => e.captureId);
  return { late, request, updates, sightings, left };
}


describe('offline late alert cleanup', () => {
  for (const mode of ['server', 'device'] as const) {
    it(`clears obsolete AI work without changing saved rows in ${mode} mode`, async () => {
      const t = await setup(
        [entry('a'), entry('b')],
        () => Promise.resolve(says()),
        { mode },
      );

      expect(await t.late()).toBe(0);
      expect(t.request).not.toHaveBeenCalled();
      expect(t.updates).toEqual([]);
      expect(t.sightings).toEqual([]);
      expect(await t.left()).toEqual([]);
    });
  }

  it('shares one cleanup round', async () => {
    const t = await setup([entry('a')], () => Promise.resolve(says()));
    const first = t.late();
    const second = t.late();

    expect(first).toBe(second);
    expect(await first).toBe(0);
    expect(t.request).not.toHaveBeenCalled();
  });
});
