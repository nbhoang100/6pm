import { describe, expect, it } from 'vitest';

import { contextMoney } from '../native/context-money';
import { buildShareCard, buildShareItem } from '../native/share-card';
import { payCycleOn } from '../plan/pay-cycle';
import { billPaymentAsks, type PayableBill } from './bill-payment';
import { inboxItemToNewSpend } from './inbox';

// 25 Sep → 25 Oct; the card bill falls due on the 10th.
const cycle = payCycleOn('2026-10-10', { kind: 'sameDay', day: 25 });
const card: PayableBill = {
  id: 'card',
  name: 'VPBank',
  amount: 2_000_000,
  dueDay: 10,
  kind: 'card',
  paidCycle: null,
};

// A transfer to the card's own account: the payee is a bare account name, and only the memo says
// what it paid.
const receiptLines = [
  { text: 'Chuyển tiền thành công' },
  { text: 'Số tiền: 8.000.000 VND' },
  { text: 'Người nhận: NGUYEN VAN AN' },
  { text: 'Nội dung: Thanh toan the tin dung' },
  { text: 'Thời gian: 10/10/2026 09:15' },
  { text: 'Mã giao dịch: FT26283001122' },
];

describe('a repayment named only in the memo', () => {
  it('reaches the close from a shared receipt, which asks about the card bill', () => {
    const now = new Date(2026, 9, 10, 9, 30);
    const shown = buildShareCard(receiptLines, null, now);
    expect(shown.memo).toBe('Thanh toan the tin dung');
    const item = buildShareItem(
      shown,
      {},
      '5f0c3c38-7a52-4f0e-9a1d-2d2b6a4c9e10',
      contextMoney(null),
    );
    expect(item?.receipt?.memo).toBe('Thanh toan the tin dung');
    if (item === null) throw new Error('no item');
    const draft = inboxItemToNewSpend(
      item,
      { ruleCategoryId: null, fallbackCategoryId: 'food', categoryIds: new Set(['food']) },
      now,
    );
    expect(draft.memo).toBe('Thanh toan the tin dung');
    const spend = { ...draft, day: '2026-10-10' as const };
    expect(billPaymentAsks([spend], [card], cycle)).toEqual([{ spendId: item.id, billId: 'card' }]);
  });

  it('still asks "Paying off a card or loan?" from the memo when no bill matches', () => {
    const spend = {
      id: 'a',
      day: '2026-10-10' as const,
      amount: 8_000_000,
      merchant: 'NGUYEN VAN AN',
      note: null,
      memo: 'Thanh toan the tin dung',
    };
    expect(billPaymentAsks([spend], [], cycle)).toEqual([{ spendId: 'a', billId: null }]);
  });

  it('asks nothing about the same transfer with no memo', () => {
    const spend = {
      id: 'a',
      day: '2026-10-10' as const,
      amount: 8_000_000,
      merchant: 'NGUYEN VAN AN',
      note: null,
    };
    expect(billPaymentAsks([spend], [card], cycle)).toEqual([]);
  });
});
