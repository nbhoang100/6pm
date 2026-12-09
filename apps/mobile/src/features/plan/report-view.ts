import type { SpendRow } from '@6pm/domain';

export type Period = 'week' | 'month' | 'year';

function key(d: Date) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}

export function reportRange(today: string, period: Period, offset: number) {
  const d = new Date(today + 'T12:00:00');
  let from: Date;
  let to: Date;

  if (period === 'week') {
    from = new Date(d);
    from.setDate(d.getDate() - (d.getDay() + 6) % 7 + offset * 7);
    to = new Date(from);
    to.setDate(from.getDate() + 6);
  } else if (period === 'month') {
    from = new Date(d.getFullYear(), d.getMonth() + offset, 1);
    to = new Date(d.getFullYear(), d.getMonth() + offset + 1, 0);
  } else {
    from = new Date(d.getFullYear() + offset, 0, 1);
    to = new Date(d.getFullYear() + offset, 11, 31);
  }
  return { from: key(from), to: key(to) };
}

export type ReportRow = Pick<
  SpendRow, 'status' | 'direction' | 'amount' | 'categoryId'
>;

export function reportTotals(rows: readonly ReportRow[]) {
  let income = 0;
  let expense = 0;
  const grouped = new Map<string, number>();

  for (const row of rows) {
    if (row.status !== 'kept') continue;

    if (row.direction === 'in') {
      income += row.amount;
      continue;
    }

    expense += row.amount;
    const id = row.categoryId ?? '';
    grouped.set(id, (grouped.get(id) ?? 0) + row.amount);
  }

  const net = income - expense;

  return {
    income,
    expense,
    net,
    savingsRate: income > 0
      ? Math.round(net / income * 100)
      : null,
    categories: [...grouped.entries()]
      .sort((a, b) => b[1] - a[1]),
  };
}
