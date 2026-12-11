import { describe, expect, it } from '@jest/globals';

import type { CategoryRow, SpendRow } from '@6pm/domain';

import {
  buildMonthReport,
  daysInMonth,
  foldVietnamese,
  keptExpensesInMonth,
  limitProgress,
  matchesSearch,
  monthExpenseCsv,
  monthHistory,
  monthKeyOf,
  monthKeyOfParts,
  monthRange,
  searchKeptExpenses,
  shiftMonthKey,
  sixMonthTrend,
  trendSeries,
  withLimitProgress,
  yearTrend,
} from './report-v2-model';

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

const categories: CategoryRow[] = [
  category({}),
  category({ id: 'transport', name: 'Di chuyển', icon: 'directions_car', sort: 1 }),
  category({ id: 'bills', name: 'Hóa đơn', icon: 'receipt_long', sort: 2 }),
];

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

describe('month keys and ranges', () => {
  it('builds, reads, and shifts month keys across year boundaries', () => {
    expect(monthKeyOfParts(2026, 12)).toBe('2026-12');
    expect(monthKeyOfParts(2027, 1)).toBe('2027-01');
    expect(monthKeyOf('2026-12-31')).toBe('2026-12');
    expect(monthKeyOf('2026-12')).toBe('2026-12');
    expect(shiftMonthKey('2026-12', 1)).toBe('2027-01');
    expect(shiftMonthKey('2027-01', -1)).toBe('2026-12');
    expect(shiftMonthKey('2026-12', -13)).toBe('2025-11');
    expect(shiftMonthKey('2026-06', 0)).toBe('2026-06');
  });

  it('rejects month keys and parts that are not real months', () => {
    expect(() => monthKeyOfParts(2026, 13)).toThrow(RangeError);
    expect(() => monthKeyOfParts(2026, 0)).toThrow(RangeError);
    expect(() => monthKeyOf('2026-13-01')).toThrow(RangeError);
    expect(() => monthRange('2026-00')).toThrow(RangeError);
    expect(() => monthRange('tháng 12')).toThrow(RangeError);
  });

  it('gives the inclusive range and day count, leap Februaries included', () => {
    expect(monthRange('2026-12')).toEqual({
      monthKey: '2026-12',
      year: 2026,
      month: 12,
      from: '2026-12-01',
      to: '2026-12-31',
      daysInMonth: 31,
    });
    expect(monthRange('2024-02').to).toBe('2024-02-29');
    expect(daysInMonth('2024-02')).toBe(29);
    expect(daysInMonth('2026-02')).toBe(28);
    expect(daysInMonth('2000-02')).toBe(29);
    expect(daysInMonth('2100-02')).toBe(28);
    expect(daysInMonth('2026-04')).toBe(30);
  });
});

describe('buildMonthReport', () => {
  const rows: SpendRow[] = [
    spend({ id: 'first', day: '2026-12-01', amount: 200_000 }),
    spend({ id: 'last', day: '2026-12-31', amount: -100_000 }),
    spend({ id: 'ride', day: '2026-12-15', amount: 100_000, categoryId: 'transport' }),
    // Outside the selected month, on both boundaries.
    spend({ id: 'before', day: '2026-11-30', amount: 900_000 }),
    spend({ id: 'after', day: '2027-01-01', amount: 900_000 }),
    // Never counted: money that came in, and rows not kept yet.
    spend({ id: 'money-in', day: '2026-12-10', amount: 5_000_000, direction: 'in' }),
    spend({ id: 'pending', day: '2026-12-10', amount: 700_000, status: 'pending' }),
    spend({ id: 'caught', day: '2026-12-10', amount: 700_000, status: 'caught' }),
    spend({ id: 'skipped', day: '2026-12-10', amount: 700_000, status: 'skipped' }),
    spend({ id: 'deleted', day: '2026-12-10', amount: 700_000, status: 'deleted' }),
  ];

  it('counts kept expenses of the selected month only, amounts absolute', () => {
    const report = buildMonthReport(rows, categories, '2026-12');
    expect(report.total).toBe(400_000);
    expect(report.count).toBe(3);
    expect(report.range.from).toBe('2026-12-01');
    expect(report.range.to).toBe('2026-12-31');
    // 400.000 spread over December's 31 days, whole đồng.
    expect(report.averagePerDay).toBe(12_903);
  });

  it('groups by category biggest first, with share percent and top category', () => {
    const report = buildMonthReport(rows, categories, '2026-12');
    expect(report.categories).toEqual([
      { categoryId: 'food', name: 'Ăn uống', total: 300_000, count: 2, sharePercent: 75 },
      { categoryId: 'transport', name: 'Di chuyển', total: 100_000, count: 1, sharePercent: 25 },
    ]);
    expect(report.topCategory?.categoryId).toBe('food');
    expect(Object.keys(report).sort()).toEqual([
      'averagePerDay',
      'categories',
      'count',
      'monthKey',
      'range',
      'topCategory',
      'total',
    ]);
  });

  it('rounds share percent to one decimal', () => {
    const report = buildMonthReport(
      [
        spend({ id: 'a', amount: 200_000 }),
        spend({ id: 'b', amount: 100_000, categoryId: 'transport' }),
      ],
      categories,
      '2026-12',
    );
    expect(report.categories.map((entry) => entry.sharePercent)).toEqual([66.7, 33.3]);
  });

  it('averages a leap February over 29 days', () => {
    const report = buildMonthReport(
      [spend({ id: 'leap', day: '2024-02-29', amount: 290_000 })],
      categories,
      '2024-02',
    );
    expect(report.total).toBe(290_000);
    expect(report.averagePerDay).toBe(10_000);
  });

  it('reports an empty month as zeros with no top category', () => {
    const report = buildMonthReport(rows, categories, '2026-10');
    expect(report.total).toBe(0);
    expect(report.count).toBe(0);
    expect(report.averagePerDay).toBe(0);
    expect(report.categories).toEqual([]);
    expect(report.topCategory).toBeNull();
  });

  it('names an unknown category Khác but keeps its own id', () => {
    const report = buildMonthReport(
      [spend({ id: 'x', categoryId: 'mystery', amount: 10_000 })],
      categories,
      '2026-12',
    );
    expect(report.categories).toEqual([
      { categoryId: 'mystery', name: 'Khác', total: 10_000, count: 1, sharePercent: 100 },
    ]);
  });
});

describe('keptExpensesInMonth', () => {
  it('lists kept expenses of the month newest first, nothing else', () => {
    const rows = [
      spend({ id: 'old', day: '2026-12-01', at: '2026-12-01T08:00:00.000Z' }),
      spend({ id: 'new', day: '2026-12-20', at: '2026-12-20T08:00:00.000Z', amount: -30_000 }),
      spend({ id: 'same-day-later', day: '2026-12-20', at: '2026-12-20T21:00:00.000Z' }),
      spend({ id: 'money-in', direction: 'in', amount: 9_000_000 }),
      spend({ id: 'pending', status: 'pending' }),
      spend({ id: 'other-month', day: '2026-11-20' }),
    ];
    const expenses = keptExpensesInMonth(rows, categories, '2026-12');
    expect(expenses.map((expense) => expense.id)).toEqual(['same-day-later', 'new', 'old']);
    expect(expenses[1]?.amount).toBe(30_000);
    expect(expenses[1]?.categoryName).toBe('Ăn uống');
  });
});

describe('trend series', () => {
  const rows: SpendRow[] = [
    spend({ id: 'sep', day: '2026-09-05', amount: 100_000 }),
    spend({ id: 'dec', day: '2026-12-05', amount: 300_000 }),
    spend({ id: 'jan', day: '2027-01-05', amount: 200_000 }),
    spend({ id: 'feb', day: '2027-02-05', amount: 400_000 }),
    spend({ id: 'feb-in', day: '2027-02-06', amount: 8_000_000, direction: 'in' }),
    spend({ id: 'feb-pending', day: '2027-02-07', amount: 800_000, status: 'pending' }),
    spend({ id: 'old-year', day: '2025-12-05', amount: 999_000 }),
  ];

  it('gives six zero-filled months ending at the selected month, across the year', () => {
    expect(sixMonthTrend(rows, '2027-02')).toEqual([
      { monthKey: '2026-09', year: 2026, month: 9, total: 100_000, count: 1 },
      { monthKey: '2026-10', year: 2026, month: 10, total: 0, count: 0 },
      { monthKey: '2026-11', year: 2026, month: 11, total: 0, count: 0 },
      { monthKey: '2026-12', year: 2026, month: 12, total: 300_000, count: 1 },
      { monthKey: '2027-01', year: 2027, month: 1, total: 200_000, count: 1 },
      { monthKey: '2027-02', year: 2027, month: 2, total: 400_000, count: 1 },
    ]);
    expect(trendSeries(rows, '2027-02', 3).map((point) => point.monthKey)).toEqual([
      '2026-12',
      '2027-01',
      '2027-02',
    ]);
  });

  it('gives all twelve months of the selected year only', () => {
    const year = yearTrend(rows, '2026-12');
    expect(year).toHaveLength(12);
    expect(year.map((point) => point.monthKey)).toEqual([
      '2026-01',
      '2026-02',
      '2026-03',
      '2026-04',
      '2026-05',
      '2026-06',
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
    ]);
    expect(year.map((point) => point.total)).toEqual([
      0, 0, 0, 0, 0, 0, 0, 0, 100_000, 0, 0, 300_000,
    ]);
  });
});

describe('monthHistory', () => {
  const rows: SpendRow[] = [
    spend({ id: 'nov', day: '2026-11-10', amount: 300_000 }),
    spend({ id: 'dec-a', day: '2026-12-10', amount: 310_000 }),
    spend({ id: 'dec-b', day: '2026-12-20', amount: 310_000 }),
    spend({ id: 'jan', day: '2027-01-10', amount: 100_000 }),
    spend({ id: 'dec-in', day: '2026-12-11', amount: 9_000_000, direction: 'in' }),
    spend({ id: 'dec-pending', day: '2026-12-12', amount: 900_000, status: 'pending' }),
  ];

  it('lists months with kept expenses newest first', () => {
    expect(monthHistory(rows)).toEqual([
      {
        monthKey: '2027-01',
        total: 100_000,
        count: 1,
        averagePerDay: 3_226,
        daysInMonth: 31,
      },
      {
        monthKey: '2026-12',
        total: 620_000,
        count: 2,
        averagePerDay: 20_000,
        daysInMonth: 31,
      },
      {
        monthKey: '2026-11',
        total: 300_000,
        count: 1,
        averagePerDay: 10_000,
        daysInMonth: 30,
      },
    ]);
  });

  it('stops at the selected month when one is given', () => {
    expect(monthHistory(rows, '2026-12').map((entry) => entry.monthKey)).toEqual([
      '2026-12',
      '2026-11',
    ]);
    expect(monthHistory([], '2026-12')).toEqual([]);
  });
});

describe('Vietnamese search folding', () => {
  it('strips tones and vowel marks and maps đ to d', () => {
    expect(foldVietnamese('Ăn uống')).toBe('an uong');
    expect(foldVietnamese('Đồ uống')).toBe('do uong');
    expect(foldVietnamese('Đường')).toBe('duong');
    expect(foldVietnamese('Sức khỏe')).toBe('suc khoe');
    expect(foldVietnamese('Hóa đơn điện')).toBe('hoa don dien');
    expect(foldVietnamese('  Cà   phê  sữa ')).toBe('ca phe sua');
    expect(foldVietnamese('ƯỚT')).toBe('uot');
  });

  it('matches unaccented queries against accented text and the other way', () => {
    expect(matchesSearch('Ăn uống trưa nay', 'an uong')).toBe(true);
    expect(matchesSearch('an uong trua nay', 'Ăn uống')).toBe(true);
    expect(matchesSearch('Đổ xăng', 'do xang')).toBe(true);
    expect(matchesSearch('Ăn uống', 'uong an')).toBe(true);
    expect(matchesSearch('Ăn uống', 'di chuyen')).toBe(false);
    expect(matchesSearch('Ăn uống', '')).toBe(true);
    expect(matchesSearch('Ăn uống', '   ')).toBe(true);
  });

  it('searches merchant, note, and category of kept expenses, newest first', () => {
    const rows = [
      spend({ id: 'pho', day: '2026-12-02', merchant: 'Phở bò', note: 'Ăn sáng' }),
      spend({
        id: 'bill',
        day: '2026-12-09',
        merchant: 'EVN',
        note: 'Tiền điện tháng 12',
        categoryId: 'bills',
      }),
      spend({ id: 'ride', day: '2026-12-05', merchant: 'Grab', categoryId: 'transport' }),
      spend({ id: 'money-in', day: '2026-12-09', merchant: 'Phở', direction: 'in' }),
      spend({ id: 'pending', day: '2026-12-09', merchant: 'Phở', status: 'pending' }),
      spend({ id: 'nov-pho', day: '2026-11-09', merchant: 'Phở gà' }),
    ];

    expect(searchKeptExpenses(rows, categories, 'pho').map((expense) => expense.id)).toEqual([
      'pho',
      'nov-pho',
    ]);
    expect(searchKeptExpenses(rows, categories, 'pho', '2026-12').map((e) => e.id)).toEqual([
      'pho',
    ]);
    expect(searchKeptExpenses(rows, categories, 'hoa don').map((e) => e.id)).toEqual(['bill']);
    expect(searchKeptExpenses(rows, categories, 'tien dien').map((e) => e.id)).toEqual(['bill']);
    expect(searchKeptExpenses(rows, categories, 'di chuyen').map((e) => e.id)).toEqual(['ride']);
    expect(searchKeptExpenses(rows, categories, 'khong co')).toEqual([]);
    expect(searchKeptExpenses(rows, categories, '').map((e) => e.id)).toEqual([
      'bill',
      'ride',
      'pho',
      'nov-pho',
    ]);
  });
});

describe('limitProgress', () => {
  it('measures progress under, at, and over the limit without capping', () => {
    expect(limitProgress(250_000, 1_000_000)).toEqual({
      spent: 250_000,
      limit: 1_000_000,
      percent: 25,
      over: false,
      remaining: 750_000,
      overBy: 0,
    });
    expect(limitProgress(1_000_000, 1_000_000)).toMatchObject({ percent: 100, over: false });
    expect(limitProgress(1_250_000, 1_000_000)).toEqual({
      spent: 1_250_000,
      limit: 1_000_000,
      percent: 125,
      over: true,
      remaining: -250_000,
      overBy: 250_000,
    });
    expect(limitProgress(333_000, 1_000_000).percent).toBe(33.3);
  });

  it('has no percent without a positive limit, and any spend is over a zero limit', () => {
    expect(limitProgress(500_000, null)).toEqual({
      spent: 500_000,
      limit: null,
      percent: null,
      over: false,
      remaining: null,
      overBy: 0,
    });
    expect(limitProgress(500_000, undefined).percent).toBeNull();
    expect(limitProgress(500_000, 0)).toMatchObject({ percent: null, over: true, overBy: 500_000 });
    expect(limitProgress(0, 0)).toMatchObject({ percent: null, over: false });
  });

  it('attaches progress to category totals by id', () => {
    const report = buildMonthReport(
      [
        spend({ id: 'a', amount: 1_250_000 }),
        spend({ id: 'b', amount: 100_000, categoryId: 'transport' }),
      ],
      categories,
      '2026-12',
    );
    const withLimits = withLimitProgress(report.categories, { food: 1_000_000 });
    expect(withLimits[0]?.limit).toMatchObject({ percent: 125, over: true });
    expect(withLimits[1]?.limit).toMatchObject({ limit: null, percent: null, over: false });
  });
});

describe('monthExpenseCsv', () => {
  it('exports only kept expenses of the month, oldest first, with sketch category names', () => {
    const csv = monthExpenseCsv(
      [
        spend({
          id: 'b',
          day: '2026-12-02',
          at: '2026-12-02T03:04:00.000Z',
          amount: -2000,
          categoryId: 'food',
          merchant: 'Phở, ngon',
        }),
        spend({
          id: 'a',
          day: '2026-12-01',
          at: '2026-12-01T01:02:00.000Z',
          amount: 1000,
          categoryId: 'unknown',
          merchant: 'Khác',
        }),
        spend({ id: 'in', day: '2026-12-01', amount: 9000, direction: 'in', categoryId: 'food' }),
        spend({
          id: 'pending',
          day: '2026-12-01',
          amount: 8000,
          status: 'pending',
          categoryId: 'food',
        }),
        spend({ id: 'nov', day: '2026-11-30', amount: 7000, categoryId: 'food' }),
      ],
      categories,
      '2026-12',
      new Map([['food', 'Ăn uống']]),
    );
    expect(csv).toContain('Ngày,Giờ,Hạng mục,Nội dung,Số tiền (đ)');
    expect(csv.indexOf('2026-12-01')).toBeLessThan(csv.indexOf('2026-12-02'));
    expect(csv).toContain('Khác');
    expect(csv).toContain('"Phở, ngon"');
    expect(csv).not.toContain('9000');
    expect(csv).not.toContain('8000');
    expect(csv).not.toContain('7000');
  });

  it('reads the header and the Other name in the interface language', () => {
    const csv = monthExpenseCsv(
      [
        spend({
          id: 'a',
          day: '2026-12-01',
          at: '2026-12-01T01:02:00.000Z',
          amount: 1000,
          categoryId: 'unknown',
          merchant: 'Cà phê',
        }),
      ],
      categories,
      '2026-12',
      new Map([['food', 'Food & drink']]),
      'Date,Time,Category,Details,Amount (đ)',
      'Other',
    );
    expect(csv).toContain('Date,Time,Category,Details,Amount (đ)');
    // The unmapped category reads as Other; the stored merchant stays as typed.
    expect(csv).toContain('2026-12-01,01:02,Other,Cà phê,1000');
    expect(csv).not.toContain('Khác');
  });
});
