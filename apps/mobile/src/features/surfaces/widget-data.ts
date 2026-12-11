import type { MoneyFormat, SpendRow } from '@6pm/domain';
import { localeOf, type Language } from '@6pm/i18n';
import { VND } from '@6pm/domain';

import type { WidgetStyle } from '../../data/widget-style';
import type { MoneySnapshot } from '../../data/money-store';
import type { I18n } from '../../i18n/i18n';
import {
  isKeptExpense,
  spendTitle,
} from '../today/home-v2-model';

/**
 * Everything the SpendMate widget shows, in one style or another — worked out by the
 * app, in its language, so the widget itself only draws: the Settings preview and the
 * snapshot's `widget` section share this, so what Boss sees in Settings is what the
 * home screen shows. The numbers come from the calendar month's kept spends (a pay
 * cycle can straddle two months, so the cycle's own list is not the month).
 */
export interface WidgetData {
  readonly style: WidgetStyle;
  /** "185.000đ" — today's spend, already formatted. */
  readonly todayTotalText: string;
  readonly todayCount: number;
  /** "HÔM NAY · THỨ SÁU 11/12". */
  readonly todayLabel: string;
  /** "4 giao dịch hôm nay · gần nhất Cà phê 45.000đ", or the empty line. */
  readonly todaySub: string;
  /** "1.367.444đ" — the month's spend, already formatted. */
  readonly monthTotalText: string;
  /** "1,37M" — the month's spend, short, for the chip beside the big number. */
  readonly monthTotalShort: string;
  /** "THÁNG 12, 2026 · TỔNG CHI THÁNG NÀY". */
  readonly monthLabel: string;
  /** "Tháng 12 đã chi" — the footer's left half. */
  readonly monthFooterLabel: string;
  /** "Tổng chi tháng này" — the month style's line under the big number. */
  readonly monthSub: string;
  /** The month limit, formatted — null when no category limit is set. */
  readonly monthLimitText: string | null;
  /** The month's spend as a share of the limit, 0–1 — null with no limit. */
  readonly monthUsedFraction: number | null;
  /** "Đã dùng 68% ngưỡng tháng" — null with no limit. */
  readonly monthUsedLabel: string | null;
  /** "124.313đ" — the month's spend over the days so far. */
  readonly avgPerDayText: string;
  /** "Trung bình mỗi ngày 124.313đ" — the month footer's line. */
  readonly avgPerDayLabel: string;
  /** "+ Thêm chi tiêu" — the Nhanh style's button. */
  readonly quickAddLabel: string;
  /** "Thêm nhanh" — the Nhanh style's first line. */
  readonly quickLabel: string;
  /** "Còn lại hôm nay" — the Nhanh style's remaining line. */
  readonly quickRemainingLabel: string;
  /** "315.000đ" — what is left of the day threshold; null once it is spent, and the line hides. */
  readonly quickRemainingText: string | null;
  /** Today's spend as a share of the day threshold, 0–1. */
  readonly quickUsedFraction: number;
  /** "Đã chi 185.000đ / 500.000đ hôm nay" — the Nhanh style's progress line. */
  readonly quickUsedLabel: string;
}

function dateOf(day: string): Date {
  return new Date(
    Number(day.slice(0, 4)),
    Number(day.slice(5, 7)) - 1,
    Number(day.slice(8, 10)),
    12,
  );
}

/**
 * The V2 screens write đồng with "đ" ("185.000đ"), not the domain's "₫": the widget
 * reads like the app, so its amounts use the same form; other currencies keep the
 * formatter's own symbol.
 */
function moneyText(amount: number, format: MoneyFormat): string {
  if (format.currency.code === VND.code) {
    return `${Math.abs(amount).toLocaleString('vi-VN')}đ`;
  }
  return format.full(amount);
}

export function widgetDataOf(input: {
  readonly money: MoneySnapshot;
  /** The calendar month's spends, kept or not — only kept expenses count. */
  readonly spends: readonly SpendRow[];
  /** The month limit: the user's per-category limits added up, null when none are set. */
  readonly monthLimit: number | null;
  /** The day threshold (the first analysis threshold, t1): the Nhanh style's 500.000đ. */
  readonly t1: number;
  readonly style: WidgetStyle;
  readonly t: I18n['t'];
  readonly language: Language;
  readonly format: MoneyFormat;
}): WidgetData {
  const { money, t, language, format } = input;
  const locale = localeOf(language);
  const monthKey = money.today.slice(0, 7);
  const monthNumber = Number(monthKey.slice(5, 7));
  const year = Number(monthKey.slice(0, 4));
  const dayOfMonth = Number(money.today.slice(8, 10));
  const kept = input.spends.filter(isKeptExpense);
  const categories = new Map(money.categories.map((c) => [c.id, c]));

  const todays = kept.filter((s) => s.day === money.today);
  const todayTotal = todays.reduce((sum, s) => sum + Math.abs(s.amount), 0);
  const latest =
    todays.length === 0
      ? null
      : todays.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;
  const todayCount = todays.length;

  const monthSpends = kept.filter((s) => s.day.startsWith(monthKey));
  const monthTotal = monthSpends.reduce((sum, s) => sum + Math.abs(s.amount), 0);

  const monthLong = new Intl.DateTimeFormat(locale, { month: 'long' }).format(
    new Date(year, monthNumber - 1, 15, 12),
  );
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(dateOf(money.today));
  const todayLabel = `${t('surfaces.today')} · ${weekday} ${dayOfMonth}/${monthNumber}`.toLocaleUpperCase(
    locale,
  );
  const monthLabel = `${monthLong}, ${year} · ${t('v2.widget.monthTotal')}`.toLocaleUpperCase(locale);
  // Vietnamese reads "Tháng 12 đã chi" with the month number; the other languages read
  // the month's name ("Spent in December", "Ausgegeben im Dezember").
  const monthParam = language === 'vi' ? String(monthNumber) : monthLong;

  const usedFraction =
    input.monthLimit === null || input.monthLimit <= 0
      ? null
      : Math.min(1, monthTotal / input.monthLimit);
  return {
    style: input.style,
    todayTotalText: moneyText(todayTotal, format),
    todayCount,
    todayLabel,
    todaySub:
      todayCount === 0
        ? t('v2.widget.noSpendsToday')
        : latest === null
          ? t('v2.widget.todayCount', { count: todayCount })
          : `${t('v2.widget.todayCount', { count: todayCount })} · ${t('v2.widget.latestSpend', {
              name: spendTitle(latest, categories.get(latest.categoryId), language),
              amount: moneyText(latest.amount, format),
            })}`,
    monthTotalText: moneyText(monthTotal, format),
    monthTotalShort: format.short(monthTotal),
    monthLabel,
    monthFooterLabel: t('v2.widget.monthSpent', { month: monthParam }),
    monthSub: t('v2.widget.monthTotal'),
    monthLimitText: input.monthLimit === null ? null : moneyText(input.monthLimit, format),
    monthUsedFraction: usedFraction,
    monthUsedLabel:
      usedFraction === null
        ? null
        : t('v2.widget.monthUsed', { percent: Math.round(usedFraction * 100) }),
    avgPerDayText: moneyText(Math.round(monthTotal / Math.max(1, dayOfMonth)), format),
    avgPerDayLabel: t('v2.widget.avgPerDay', {
      amount: moneyText(Math.round(monthTotal / Math.max(1, dayOfMonth)), format),
    }),
    quickAddLabel: `+ ${t('v2.today.menuAdd')}`,
    quickLabel: t('v2.settings.widgetStyleQuick'),
    quickRemainingLabel: t('v2.widget.quickRemaining'),
    quickRemainingText:
      todayTotal >= input.t1 ? null : moneyText(input.t1 - todayTotal, format),
    quickUsedFraction: Math.min(1, todayTotal / input.t1),
    quickUsedLabel: t('v2.widget.quickUsed', {
      spent: moneyText(todayTotal, format),
      limit: moneyText(input.t1, format),
    }),
  };
}
