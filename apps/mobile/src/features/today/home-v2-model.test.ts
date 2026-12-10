import { describe, expect, it } from '@jest/globals';

import type { CategoryRow, SpendRow } from '@6pm/domain';

import {
  amountOfDigits,
  displayCategoryName,
  monthExpenseTotal,
  pressAmountKey,
  resolveV2Categories,
  shortTotalChip,
} from './home-v2-model';

const category = (over: Partial<CategoryRow>): CategoryRow => ({
  id: 'food',
  name: 'Ăn uống',
  icon: 'restaurant',
  hue: 45,
  countsDaily: true,
  sort: 0,
  archivedAt: null,
  ...over,
});

const spend = (over: Partial<SpendRow>): SpendRow => ({
  id: 's1',
  day: '2026-12-11',
  at: '2026-12-11T10:00:00.000Z',
  amount: 65_000,
  categoryId: 'food',
  merchant: 'Ăn uống',
  note: null,
  source: 'manual',
  status: 'kept',
  previousStatus: null,
  wallet: 'Cash',
  forWork: false,
  detail: null,
  foreignAmount: null,
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T10:00:00.000Z',
  ...over,
});

describe('resolveV2Categories', () => {
  it('keeps the eight sketch categories in order and maps Đi lại to Di chuyển', () => {
    const resolved = resolveV2Categories([
      category({}),
      category({ id: 'transport', name: 'Đi lại', icon: 'two_wheeler', sort: 1 }),
      category({ id: 'drinks', name: 'Đồ uống', icon: 'local_cafe', sort: 2 }),
    ]);
    expect(resolved.map((item) => item.spec.label)).toEqual([
      'Ăn uống',
      'Nhà cửa',
      'Di chuyển',
      'Mua sắm',
      'Giải trí',
      'Sức khỏe',
      'Hóa đơn',
      'Khác',
    ]);
    expect(resolved[2]?.row.id).toBe('transport');
    expect(displayCategoryName(resolved[2]?.row)).toBe('Di chuyển');
  });

  it('creates Hóa đơn and Khác on first save when they are missing', () => {
    const resolved = resolveV2Categories([category({})]);
    expect(resolved.find((item) => item.spec.key === 'bills')?.makeCategory).toMatchObject({
      id: 'bills',
      name: 'Hóa đơn',
    });
    expect(resolved.find((item) => item.spec.key === 'other')?.makeCategory).toMatchObject({
      id: 'other',
      name: 'Khác',
    });
  });
});

describe('monthExpenseTotal', () => {
  it('counts kept expenses of the viewed month only, never income or pending', () => {
    expect(
      monthExpenseTotal(
        [
          spend({}),
          spend({ id: 's2', amount: 100_000, direction: 'in' }),
          spend({ id: 's3', amount: 50_000, status: 'pending' }),
          spend({ id: 's4', amount: 20_000, day: '2026-11-30' }),
        ],
        '2026-12',
      ),
    ).toBe(65_000);
  });
});

describe('shortTotalChip', () => {
  it('shortens like the sketch chip', () => {
    expect(shortTotalChip(1_367_444)).toBe('1,4M tháng này');
    expect(shortTotalChip(65_000)).toBe('65k tháng này');
    expect(shortTotalChip(0)).toBe('0đ tháng này');
  });
});

describe('pressAmountKey', () => {
  it('types digits and 000, backspaces, and never keeps a leading zero', () => {
    let digits = '';
    digits = pressAmountKey(digits, '0');
    digits = pressAmountKey(digits, '6');
    digits = pressAmountKey(digits, '5');
    digits = pressAmountKey(digits, '000');
    expect(amountOfDigits(digits)).toBe(65_000);
    expect(pressAmountKey(digits, 'back')).toBe('6500');
  });
});
