import type { CategoryRow, SpendRow } from '@6pm/domain';

import { displayCategoryName, isKeptExpense } from '../today/home-v2-model';

/**
 * Pure model for the Big Update V2 report (item 3): expense only.
 *
 * A row counts only when it is a kept expense (`direction !== 'in'` and
 * `status === 'kept'`, via {@link isKeptExpense}); its amount is taken as an
 * absolute value. Nothing here reads or returns any money-in field.
 *
 * Days are `YYYY-MM-DD` strings and months are `YYYY-MM` keys, compared as
 * strings, so no timezone can shift a row across a month boundary.
 */

/** A month key, `YYYY-MM` with a real month (01–12). */
export type MonthKey = string;

export interface MonthRange {
  readonly monthKey: MonthKey;
  readonly year: number;
  /** 1–12. */
  readonly month: number;
  /** First day of the month, `YYYY-MM-01`. */
  readonly from: string;
  /** Last day of the month, `YYYY-MM-DD` (leap Februaries included). */
  readonly to: string;
  readonly daysInMonth: number;
}

export interface ReportCategoryTotal {
  readonly categoryId: string;
  readonly name: string;
  readonly total: number;
  readonly count: number;
  /** Share of the month total, percent rounded to one decimal; 0 when the month total is 0. */
  readonly sharePercent: number;
}

export interface MonthReport {
  readonly monthKey: MonthKey;
  readonly range: MonthRange;
  readonly total: number;
  readonly count: number;
  /** Total spread over every day of the month, rounded to whole đồng. */
  readonly averagePerDay: number;
  /** Categories that have kept expenses this month, biggest total first. */
  readonly categories: readonly ReportCategoryTotal[];
  /** The biggest category, or null when the month has no kept expenses. */
  readonly topCategory: ReportCategoryTotal | null;
}

export interface TrendPoint {
  readonly monthKey: MonthKey;
  readonly year: number;
  /** 1–12. */
  readonly month: number;
  readonly total: number;
  readonly count: number;
}

export interface MonthHistoryEntry {
  readonly monthKey: MonthKey;
  readonly total: number;
  readonly count: number;
  /** Total spread over every day of that month, rounded to whole đồng. */
  readonly averagePerDay: number;
  readonly daysInMonth: number;
}

/** One kept expense, reduced to what the report shows. */
export interface ReportExpense {
  readonly id: string;
  readonly day: string;
  readonly at: string;
  /** Absolute amount, whole đồng. */
  readonly amount: number;
  readonly categoryId: string;
  readonly categoryName: string;
  readonly merchant: string;
  readonly note: string | null;
}

export interface LimitProgress {
  readonly spent: number;
  /** The limit as given, or null when there is none (or it is not positive). */
  readonly limit: number | null;
  /**
   * Spent as a percent of the limit, one decimal, never capped at 100.
   * Null when there is no positive limit to measure against.
   */
  readonly percent: number | null;
  /** True only when spending is strictly past a set limit. */
  readonly over: boolean;
  /** Limit minus spent (negative when over); null when there is no limit. */
  readonly remaining: number | null;
  /** How far past the limit spending is; 0 when not over. */
  readonly overBy: number;
}

const MONTH_KEY = /^(\d{4})-(0[1-9]|1[0-2])$/;
const DAY_KEY = /^(\d{4})-(0[1-9]|1[0-2])-\d{2}$/;

const pad2 = (value: number) => String(value).padStart(2, '0');
const round1 = (value: number) => Math.round(value * 10) / 10;

function parseMonthKey(monthKey: MonthKey): { year: number; month: number } {
  const match = MONTH_KEY.exec(monthKey);
  if (!match) throw new RangeError(`Invalid month key: ${monthKey}`);
  return { year: Number(match[1]), month: Number(match[2]) };
}

/** Builds a month key from a year and a 1–12 month. */
export function monthKeyOfParts(year: number, month: number): MonthKey {
  if (!Number.isInteger(year) || year < 0 || year > 9999) {
    throw new RangeError(`Invalid year: ${year}`);
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError(`Invalid month: ${month}`);
  }
  return `${String(year).padStart(4, '0')}-${pad2(month)}`;
}

/** The month key of a `YYYY-MM-DD` day (a month key passes through unchanged). */
export function monthKeyOf(dayOrMonthKey: string): MonthKey {
  if (MONTH_KEY.test(dayOrMonthKey)) return dayOrMonthKey;
  if (DAY_KEY.test(dayOrMonthKey)) return dayOrMonthKey.slice(0, 7);
  throw new RangeError(`Invalid day or month key: ${dayOrMonthKey}`);
}

/** Moves a month key by whole months, across year boundaries either way. */
export function shiftMonthKey(monthKey: MonthKey, deltaMonths: number): MonthKey {
  const { year, month } = parseMonthKey(monthKey);
  const index = year * 12 + (month - 1) + Math.trunc(deltaMonths);
  return monthKeyOfParts(Math.floor(index / 12), (index % 12) + 1);
}

/** Days in the month, leap Februaries included. */
export function daysInMonth(monthKey: MonthKey): number {
  const { year, month } = parseMonthKey(monthKey);
  // Day 0 of the next month is this month's last day; UTC keeps it timezone-free.
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** The inclusive day range a month key covers. */
export function monthRange(monthKey: MonthKey): MonthRange {
  const { year, month } = parseMonthKey(monthKey);
  const days = daysInMonth(monthKey);
  return {
    monthKey,
    year,
    month,
    from: `${monthKey}-01`,
    to: `${monthKey}-${pad2(days)}`,
    daysInMonth: days,
  };
}

const categoryNameOf = (
  categoriesById: ReadonlyMap<string, CategoryRow>,
  categoryId: string,
): string => displayCategoryName(categoriesById.get(categoryId));

const toReportExpense = (
  spend: SpendRow,
  categoriesById: ReadonlyMap<string, CategoryRow>,
): ReportExpense => ({
  id: spend.id,
  day: spend.day,
  at: spend.at,
  amount: Math.abs(spend.amount),
  categoryId: spend.categoryId,
  categoryName: categoryNameOf(categoriesById, spend.categoryId),
  merchant: spend.merchant,
  note: spend.note,
});

const byDayThenAtDescending = (a: ReportExpense, b: ReportExpense): number =>
  b.day.localeCompare(a.day) || b.at.localeCompare(a.at) || b.id.localeCompare(a.id);

/** Kept expenses of one month, newest first. */
export function keptExpensesInMonth(
  spends: readonly SpendRow[],
  categories: readonly CategoryRow[],
  monthKey: MonthKey,
): ReportExpense[] {
  parseMonthKey(monthKey);
  const categoriesById = new Map(categories.map((category) => [category.id, category]));
  return spends
    .filter((spend) => isKeptExpense(spend) && spend.day.slice(0, 7) === monthKey)
    .map((spend) => toReportExpense(spend, categoriesById))
    .sort(byDayThenAtDescending);
}

/**
 * The selected month's report: total, daily average, per-category totals with
 * share percent (biggest first), and the top category.
 */
export function buildMonthReport(
  spends: readonly SpendRow[],
  categories: readonly CategoryRow[],
  monthKey: MonthKey,
): MonthReport {
  const range = monthRange(monthKey);
  const categoriesById = new Map(categories.map((category) => [category.id, category]));

  const grouped = new Map<string, { total: number; count: number }>();
  let total = 0;
  let count = 0;
  for (const spend of spends) {
    if (!isKeptExpense(spend) || spend.day.slice(0, 7) !== monthKey) continue;
    const amount = Math.abs(spend.amount);
    total += amount;
    count += 1;
    const entry = grouped.get(spend.categoryId) ?? { total: 0, count: 0 };
    entry.total += amount;
    entry.count += 1;
    grouped.set(spend.categoryId, entry);
  }

  const categoryTotals: ReportCategoryTotal[] = [...grouped.entries()]
    .map(([categoryId, entry]) => ({
      categoryId,
      name: categoryNameOf(categoriesById, categoryId),
      total: entry.total,
      count: entry.count,
      sharePercent: total > 0 ? round1((entry.total / total) * 100) : 0,
    }))
    .sort(
      (a, b) =>
        b.total - a.total ||
        a.name.localeCompare(b.name, 'vi-VN') ||
        a.categoryId.localeCompare(b.categoryId),
    );

  return {
    monthKey,
    range,
    total,
    count,
    averagePerDay: Math.round(total / range.daysInMonth),
    categories: categoryTotals,
    topCategory: categoryTotals[0] ?? null,
  };
}

/** Kept-expense totals per month key, for the trend and history series. */
function totalsByMonth(
  spends: readonly SpendRow[],
): Map<MonthKey, { total: number; count: number }> {
  const byMonth = new Map<MonthKey, { total: number; count: number }>();
  for (const spend of spends) {
    if (!isKeptExpense(spend) || !DAY_KEY.test(spend.day)) continue;
    const key = spend.day.slice(0, 7);
    const entry = byMonth.get(key) ?? { total: 0, count: 0 };
    entry.total += Math.abs(spend.amount);
    entry.count += 1;
    byMonth.set(key, entry);
  }
  return byMonth;
}

const trendPoint = (
  byMonth: ReadonlyMap<MonthKey, { total: number; count: number }>,
  monthKey: MonthKey,
): TrendPoint => {
  const { year, month } = parseMonthKey(monthKey);
  const entry = byMonth.get(monthKey);
  return { monthKey, year, month, total: entry?.total ?? 0, count: entry?.count ?? 0 };
};

/** `months` consecutive points ending at the selected month, oldest first, zero-filled. */
export function trendSeries(
  spends: readonly SpendRow[],
  selectedMonthKey: MonthKey,
  months: number,
): TrendPoint[] {
  parseMonthKey(selectedMonthKey);
  const count = Math.max(0, Math.trunc(months));
  const byMonth = totalsByMonth(spends);
  return Array.from({ length: count }, (_, index) =>
    trendPoint(byMonth, shiftMonthKey(selectedMonthKey, index - (count - 1))),
  );
}

/** The six months ending at the selected month, oldest first, zero-filled. */
export function sixMonthTrend(
  spends: readonly SpendRow[],
  selectedMonthKey: MonthKey,
): TrendPoint[] {
  return trendSeries(spends, selectedMonthKey, 6);
}

/** All twelve months of the selected month's year, January first, zero-filled. */
export function yearTrend(spends: readonly SpendRow[], selectedMonthKey: MonthKey): TrendPoint[] {
  const { year } = parseMonthKey(selectedMonthKey);
  const byMonth = totalsByMonth(spends);
  return Array.from({ length: 12 }, (_, index) =>
    trendPoint(byMonth, monthKeyOfParts(year, index + 1)),
  );
}

/**
 * Months that have kept expenses, newest first. When `throughMonthKey` is
 * given, months after it are left out.
 */
export function monthHistory(
  spends: readonly SpendRow[],
  throughMonthKey?: MonthKey,
): MonthHistoryEntry[] {
  if (throughMonthKey !== undefined) parseMonthKey(throughMonthKey);
  return [...totalsByMonth(spends).entries()]
    .filter(([monthKey]) => throughMonthKey === undefined || monthKey <= throughMonthKey)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([monthKey, entry]) => {
      const days = daysInMonth(monthKey);
      return {
        monthKey,
        total: entry.total,
        count: entry.count,
        averagePerDay: Math.round(entry.total / days),
        daysInMonth: days,
      };
    });
}

/**
 * Folds Vietnamese text for search: lowercases, strips tone and vowel marks
 * (ă/â/ê/ô/ơ/ư and their tones), maps đ to d, and collapses whitespace.
 * "Ăn uống" and "an uong" fold to the same string.
 */
export function foldVietnamese(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLocaleLowerCase('vi-VN')
    .trim()
    .replace(/\s+/g, ' ');
}

/** True when every word of the query appears in the text, accents ignored. */
export function matchesSearch(text: string, query: string): boolean {
  const foldedQuery = foldVietnamese(query);
  if (!foldedQuery) return true;
  const foldedText = foldVietnamese(text);
  return foldedQuery.split(' ').every((word) => foldedText.includes(word));
}

/**
 * Kept expenses matching the query in merchant, note, or category name,
 * accents ignored on both sides, newest first. An empty query matches all.
 * Pass `monthKey` to search inside one month only.
 */
export function searchKeptExpenses(
  spends: readonly SpendRow[],
  categories: readonly CategoryRow[],
  query: string,
  monthKey?: MonthKey,
): ReportExpense[] {
  if (monthKey !== undefined) parseMonthKey(monthKey);
  const categoriesById = new Map(categories.map((category) => [category.id, category]));
  return spends
    .filter(
      (spend) =>
        isKeptExpense(spend) && (monthKey === undefined || spend.day.slice(0, 7) === monthKey),
    )
    .map((spend) => toReportExpense(spend, categoriesById))
    .filter((expense) =>
      matchesSearch(`${expense.merchant} ${expense.note ?? ''} ${expense.categoryName}`, query),
    )
    .sort(byDayThenAtDescending);
}

/** How far spending has gone against one category limit. */
export function limitProgress(spent: number, limit: number | null | undefined): LimitProgress {
  const safeSpent = Math.max(0, spent);
  if (limit === null || limit === undefined || !Number.isFinite(limit)) {
    return {
      spent: safeSpent,
      limit: null,
      percent: null,
      over: false,
      remaining: null,
      overBy: 0,
    };
  }
  const safeLimit = Math.max(0, limit);
  const over = safeSpent > safeLimit;
  return {
    spent: safeSpent,
    limit: safeLimit,
    percent: safeLimit > 0 ? round1((safeSpent / safeLimit) * 100) : null,
    over,
    remaining: safeLimit - safeSpent,
    overBy: over ? safeSpent - safeLimit : 0,
  };
}

/** Attaches each category's limit progress, keyed by category id. */
export function withLimitProgress(
  categories: readonly ReportCategoryTotal[],
  limitsByCategoryId: Readonly<Record<string, number | null | undefined>>,
): (ReportCategoryTotal & { readonly limit: LimitProgress })[] {
  return categories.map((category) => ({
    ...category,
    limit: limitProgress(category.total, limitsByCategoryId[category.categoryId]),
  }));
}

const csvField = (value: string | number) => {
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/**
 * The Reports Excel file: one month of kept expenses only, oldest first, as a
 * UTF-8 CSV spreadsheet apps open directly. Category names can be remapped to
 * the eight sketch labels; anything unmapped is filed under the Other category.
 * The header and the Other name read in the interface language; they default to
 * Vietnamese, as the file did before.
 */
export function monthExpenseCsv(
  spends: readonly SpendRow[],
  categories: readonly CategoryRow[],
  monthKey: MonthKey,
  categoryNames?: ReadonlyMap<string, string>,
  csvHeader = 'Ngày,Giờ,Hạng mục,Nội dung,Số tiền (đ)',
  otherName = 'Khác',
): string {
  const rows = keptExpensesInMonth(spends, categories, monthKey)
    .slice()
    .reverse()
    .map((expense) => {
      const at = new Date(expense.at);
      const time = Number.isNaN(at.getTime())
        ? ''
        : `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`;
      return [
        expense.day,
        time,
        categoryNames?.get(expense.categoryId) ?? otherName,
        expense.note?.trim() || expense.merchant,
        expense.amount,
      ]
        .map(csvField)
        .join(',');
    });
  return `\uFEFF${[csvHeader, ...rows].join('\n')}\n`;
}
