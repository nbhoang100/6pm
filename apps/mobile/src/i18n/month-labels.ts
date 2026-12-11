import { localeOf, type Language } from '@6pm/i18n';

/**
 * Month and day labels for the V2 screens, in the interface language. Vietnamese keeps the
 * sketch's own shapes ("Tháng 12, 2026", "Thg 12, 2026", "T12"); every other language reads
 * them from Intl, which already writes Vietnamese day labels ("Thứ Sáu, 11/12/2026") and the
 * Monday-first weekday initials ("T2" … "CN") exactly as the sketch does.
 */

const MONTH_KEY = /^(\d{4})-(\d{2})$/;

function partsOf(monthKey: string): { year: number; month: number } {
  const match = MONTH_KEY.exec(monthKey);
  if (!match) throw new RangeError(`Invalid month key: ${monthKey}`);
  return { year: Number(match[1]), month: Number(match[2]) };
}

/** "Tháng 12, 2026" / "December 2026": a month as a heading. */
export function monthTitle(monthKey: string, language: Language): string {
  const { year, month } = partsOf(monthKey);
  if (language === 'vi') return `Tháng ${month}, ${year}`;
  return new Intl.DateTimeFormat(localeOf(language), { month: 'long', year: 'numeric' }).format(
    new Date(year, month - 1, 1, 12),
  );
}

/** "tháng 12, 2026" / "December 2026": a month inside a sentence. */
export function monthTitleSentence(monthKey: string, language: Language): string {
  const { year, month } = partsOf(monthKey);
  if (language === 'vi') return `tháng ${month}, ${year}`;
  return monthTitle(monthKey, language);
}

/** "Thg 12, 2026" / "Dec 2026": the month pill in the header. */
export function monthPill(monthKey: string, language: Language): string {
  const { year, month } = partsOf(monthKey);
  if (language === 'vi') return `Thg ${month}, ${year}`;
  return new Intl.DateTimeFormat(localeOf(language), { month: 'short', year: 'numeric' }).format(
    new Date(year, month - 1, 1, 12),
  );
}

/** "Tháng 12" / "December": one month's name, for the month picker grid. */
export function monthName(month: number, language: Language): string {
  return new Intl.DateTimeFormat(localeOf(language), { month: 'long' }).format(
    new Date(2026, month - 1, 1, 12),
  );
}

/** "Thg" / "Dec": the short month word, for a date inside a row ("11 Thg 12 · 09:30"). */
export function monthAbbrev(month: number, language: Language): string {
  if (language === 'vi') return 'Thg';
  return new Intl.DateTimeFormat(localeOf(language), { month: 'short' }).format(
    new Date(2026, month - 1, 1, 12),
  );
}

/** "T12" / "Dec": the narrow month label, for the trend chart's x axis. */
export function monthNarrow(month: number, language: Language): string {
  if (language === 'vi') return `T${month}`;
  return monthAbbrev(month, language);
}

/** "Thứ Sáu, 11/12/2026" / "Friday, 12/11/2026": a day as a sheet title. */
export function dayLabel(date: Date, language: Language): string {
  return new Intl.DateTimeFormat(localeOf(language), {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

/** The Monday-first weekday initials for the calendar header ("T2" … "CN"). */
export function weekdayHeaderLabels(language: Language): string[] {
  const format = new Intl.DateTimeFormat(localeOf(language), { weekday: 'narrow' });
  return Array.from({ length: 7 }, (_, index) => format.format(new Date(2026, 11, 7 + index, 12)));
}
