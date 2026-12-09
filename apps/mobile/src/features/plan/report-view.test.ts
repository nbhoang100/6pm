import { describe, test, expect } from '@jest/globals';
import {
  reportRange,
  reportTotals,
  type ReportRow,
} from './report-view';

function row(
  amount: number,
  direction: ReportRow['direction'] = 'out',
  status: ReportRow['status'] = 'kept',
  categoryId = 'food',
): ReportRow {
  return { amount, direction, status, categoryId };
}

describe('SpendMate V5 report periods', () => {
  test('week begins on Monday', () => {
    expect(reportRange('2026-12-09', 'week', 0))
      .toEqual({ from: '2026-12-07', to: '2026-12-13' });
  });

  test('previous week', () => {
    expect(reportRange('2026-12-09', 'week', -1))
      .toEqual({ from: '2026-11-30', to: '2026-12-06' });
  });

  test('calendar month', () => {
    expect(reportRange('2026-12-09', 'month', 0))
      .toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });

  test('leap year February', () => {
    expect(reportRange('2024-03-01', 'month', -1))
      .toEqual({ from: '2024-02-01', to: '2024-02-29' });
  });

  test('month crosses year boundary', () => {
    expect(reportRange('2026-01-01', 'month', -1))
      .toEqual({ from: '2025-12-01', to: '2025-12-31' });
  });

  test('calendar year', () => {
    expect(reportRange('2026-12-09', 'year', -1))
      .toEqual({ from: '2025-01-01', to: '2025-12-31' });
  });
});

describe('SpendMate V5 report totals', () => {
  test('income expense net and savings', () => {
    expect(reportTotals([
      row(1000000, 'in'),
      row(200000),
      row(100000),
    ])).toEqual({
      income: 1000000,
      expense: 300000,
      net: 700000,
      savingsRate: 70,
      categories: [['food', 300000]],
    });
  });

  test('excludes unconfirmed and removed rows', () => {
    expect(reportTotals([
      row(100),
      row(200, 'out', 'caught'),
      row(300, 'out', 'pending'),
      row(400, 'out', 'skipped'),
      row(500, 'out', 'deleted'),
    ]).expense).toBe(100);
  });

  test('sorts categories by expense', () => {
    expect(reportTotals([
      row(100, 'out', 'kept', 'food'),
      row(300, 'out', 'kept', 'travel'),
      row(50, 'out', 'kept', 'food'),
      row(1000, 'in'),
    ]).categories).toEqual([
      ['travel', 300],
      ['food', 150],
    ]);
  });

  test('empty period', () => {
    expect(reportTotals([])).toEqual({
      income: 0,
      expense: 0,
      net: 0,
      savingsRate: null,
      categories: [],
    });
  });

  test('expenses without income', () => {
    const result = reportTotals([row(500)]);
    expect(result.net).toBe(-500);
    expect(result.savingsRate).toBeNull();
  });

  test('negative savings rate', () => {
    expect(reportTotals([
      row(100, 'in'),
      row(150),
    ]).savingsRate).toBe(-50);
  });
});
