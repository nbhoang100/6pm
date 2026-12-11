import { describe, expect, it } from '@jest/globals';

import type { CategoryRow, SpendRow } from '@6pm/domain';

import {
  amountOfDigits,
  displayCategoryName,
  monthExpenseTotal,
  pressAmountKey,
  resolveV2Categories,
  resolveV2CategoriesWithExtras,
  shortTotalChip,
  spendTitle,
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

describe('resolveV2CategoriesWithExtras', () => {
  it('keeps the eight sketch categories first, then the person’s extras in order', () => {
    const resolved = resolveV2CategoriesWithExtras([
      category({}),
      category({ id: 'drinks', name: 'Đồ uống', icon: 'local_cafe', sort: 2 }),
      category({ id: 'gifts', name: 'Quà tặng', icon: 'card_giftcard', sort: 1 }),
    ]);
    expect(resolved.map((item) => item.spec.key)).toEqual([
      'food',
      'home',
      'transport',
      'shopping',
      'fun',
      'health',
      'bills',
      'other',
      'gifts',
      'drinks',
    ]);
    expect(resolved.map((item) => item.row.id)).toEqual([
      'food',
      'home',
      'transport',
      'shopping',
      'fun',
      'health',
      'bills',
      'other',
      'gifts',
      'drinks',
    ]);
  });

  it('puts an arranged order first and keeps the rest in their relative order', () => {
    const resolved = resolveV2CategoriesWithExtras(
      [
        category({}),
        category({ id: 'drinks', name: 'Đồ uống', icon: 'local_cafe', sort: 2 }),
        category({ id: 'gifts', name: 'Quà tặng', icon: 'card_giftcard', sort: 1 }),
      ],
      ['shopping', 'food', 'gifts'],
    );
    expect(resolved.map((item) => item.spec.key)).toEqual([
      'shopping',
      'food',
      'gifts',
      'home',
      'transport',
      'fun',
      'health',
      'bills',
      'other',
      'drinks',
    ]);
  });

  it('gives an extra the row’s own name and icon, on the “Khác” pastel', () => {
    const rows = [category({ id: 'custom-1', name: 'Cà phê', icon: 'local_cafe', sort: 0 })];
    const extras = resolveV2CategoriesWithExtras(rows).slice(8);
    expect(extras).toHaveLength(1);
    expect(extras[0]?.spec.label).toBe('Cà phê');
    expect(extras[0]?.spec.icon).toBe('local_cafe');
    expect(extras[0]?.row.id).toBe('custom-1');
    expect(extras[0]?.makeCategory).toBeUndefined();
    const other = resolveV2Categories(rows).find((item) => item.spec.key === 'other');
    expect(extras[0]?.spec.lightBg).toBe(other?.spec.lightBg);
    expect(extras[0]?.spec.darkFg).toBe(other?.spec.darkFg);
  });

  it('falls back to the grid icon when the row’s icon is not shipped', () => {
    const rows = [category({ id: 'custom-1', name: 'Lạ', icon: 'no_such_icon', sort: 0 })];
    expect(resolveV2CategoriesWithExtras(rows).slice(8)[0]?.spec.icon).toBe('grid_view');
  });

  it('leaves archived and not-daily categories out of Add Expense', () => {
    const rows = [
      category({ id: 'gone', name: 'Cũ', icon: 'star', sort: 0, archivedAt: '2026-01-01' }),
      category({ id: 'work', name: 'Việc', icon: 'work', sort: 1, countsDaily: false }),
    ];
    const ids = resolveV2CategoriesWithExtras(rows).map((item) => item.row.id);
    expect(ids).not.toContain('gone');
    expect(ids).not.toContain('work');
  });

  it('does not change the eight on their own', () => {
    const resolved = resolveV2CategoriesWithExtras([category({})]);
    expect(resolved).toHaveLength(8);
    expect(resolved[0]?.row.id).toBe('food');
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

  it('reads in the interface language, with its decimal mark', () => {
    expect(shortTotalChip(1_367_444, 'en')).toBe('1.4M this month');
    expect(shortTotalChip(65_000, 'en')).toBe('65k this month');
    expect(shortTotalChip(0, 'en')).toBe('0đ this month');
  });
});

describe('displayCategoryName', () => {
  it('reads the sketch label in the interface language', () => {
    expect(displayCategoryName(category({}), 'en')).toBe('Food & drink');
    expect(displayCategoryName(category({ id: 'transport', name: 'Đi lại' }), 'en')).toBe(
      'Getting around',
    );
    expect(displayCategoryName(category({ id: 'other', name: 'Khác' }), 'en')).toBe('Other');
  });

  it('keeps a person’s own renamed category, and reads a missing row as Other', () => {
    expect(displayCategoryName(category({ name: 'Cà phê sáng' }), 'en')).toBe('Cà phê sáng');
    expect(displayCategoryName(undefined, 'en')).toBe('Other');
    expect(displayCategoryName(undefined)).toBe('Khác');
  });
});

describe('spendTitle', () => {
  it('prefers the note, then the shop, then the category', () => {
    expect(spendTitle(spend({ note: 'Trà sữa' }), category({}))).toBe('Trà sữa');
    expect(spendTitle(spend({ note: null, merchant: 'Highlands' }), category({}))).toBe(
      'Highlands',
    );
    expect(spendTitle(spend({ note: null, merchant: '' }), category({}))).toBe('Ăn uống');
  });

  it('translates a merchant that is only the saved category label', () => {
    expect(spendTitle(spend({ note: null, merchant: 'Ăn uống' }), category({}), 'en')).toBe(
      'Food & drink',
    );
    expect(spendTitle(spend({ note: null, merchant: 'Ăn uống' }), category({}))).toBe('Ăn uống');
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
