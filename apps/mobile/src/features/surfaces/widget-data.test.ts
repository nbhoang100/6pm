import { describe, expect, it } from '@jest/globals';

import {
  moneyFormat,
  moneyLocale,
  payCycleOn,
  VND,
  type CategoryRow,
  type SpendRow,
} from '@6pm/domain';
import { t as translate, type Language } from '@6pm/i18n';

import { NO_JAR_FIELDS, type MoneySnapshot } from '../../data/money-store';
import { DEFAULT_PLAN } from '../../data/plan-settings';
import type { I18n } from '../../i18n/i18n';
import { widgetDataOf } from './widget-data';

const stamp = '2026-12-11T05:00:00.000Z';
const food: CategoryRow = {
  id: 'food',
  name: 'Ăn uống',
  icon: 'restaurant',
  hue: 45,
  countsDaily: true,
  sort: 0,
  archivedAt: null,
};
const travel: CategoryRow = {
  id: 'travel',
  name: 'Di chuyển',
  icon: 'directions_car',
  hue: 210,
  countsDaily: true,
  sort: 1,
  archivedAt: null,
};

let n = 0;
function spend(day: string, amount: number, extra: Partial<SpendRow> = {}): SpendRow {
  n += 1;
  return {
    id: `s${n}`,
    day,
    at: `${day}T0${n % 10}:00:00.000Z`,
    amount,
    categoryId: 'food',
    merchant: `Shop ${n}`,
    note: null,
    source: 'manual',
    status: 'kept',
    previousStatus: null,
    wallet: null,
    forWork: false,
    detail: null,
    foreignAmount: null,
    createdAt: stamp,
    updatedAt: stamp,
    ...extra,
  };
}

function money(today: string): MoneySnapshot {
  return {
    today,
    plan: { ...DEFAULT_PLAN, income: 12_000_000, futureYou: 1_000_000 },
    cycle: payCycleOn(today, { kind: 'lastDay' }),
    categories: [food, travel],
    cycleSpends: [],
    waitingBefore: [],
    bills: [],
    pots: [],
    potSaved: {},
    topUpsThisCycle: 0,
    setAsideThisCycle: {},
    closedDays: [],
    ...NO_JAR_FIELDS,
  };
}

const words =
  (language: Language): I18n['t'] =>
  (key, ...params) =>
    translate(language, key, ...params);

describe('widgetDataOf', () => {
  it('totals today and the month from the month’s kept spends', () => {
    const m = money('2026-12-11');
    const spends = [
      spend('2026-12-11', -45000, { merchant: 'Cà phê' }),
      spend('2026-12-11', -140000, { merchant: 'Cơm trưa' }),
      spend('2026-12-10', -512000, { categoryId: 'travel', merchant: 'Xe' }),
      spend('2026-12-01', -670444, { categoryId: 'travel', merchant: 'Vé' }),
      spend('2026-11-30', -999000, { merchant: 'Tháng trước' }),
      spend('2026-12-11', -50000, { status: 'deleted', merchant: 'Đã xóa' }),
    ];
    const data = widgetDataOf({
      money: m,
      spends,
      monthLimit: 2000000,
      t1: 500_000,
      style: 'month',
      t: words('vi'),
      language: 'vi',
      format: moneyFormat(moneyLocale(VND, 'vi')),
    });
    expect(data.todayTotalText).toBe('185.000đ');
    expect(data.todayCount).toBe(2);
    expect(data.todaySub).toContain('2 giao dịch hôm nay');
    expect(data.todaySub).toContain('Cà phê 45.000đ');
    expect(data.monthTotalText).toBe('1.367.444đ');
    expect(data.monthSub).toBe('Tổng chi tháng này');
    expect(data.monthLimitText).toBe('2.000.000đ');
    expect(data.monthUsedFraction).toBeCloseTo(1367444 / 2000000);
    expect(data.monthUsedLabel).toBe('Đã dùng 68% ngưỡng tháng');
    expect(data.avgPerDayText).toBe('124.313đ');
    expect(data.monthLabel).toBe('THÁNG 12, 2026 · TỔNG CHI THÁNG NÀY');
    expect(data.monthFooterLabel).toBe('Tháng 12 đã chi');
    expect(data.quickAddLabel).toBe('+ Thêm chi tiêu');
    expect(data.quickRemainingLabel).toBe('Còn lại hôm nay');
    expect(data.quickRemainingText).toBe('315.000đ');
    expect(data.quickUsedFraction).toBeCloseTo(185000 / 500000);
    expect(data.quickUsedLabel).toBe('Đã chi 185.000đ / 500.000đ hôm nay');
  });

  it('reads empty when nothing was spent, and no limit when none is set', () => {
    const m = money('2026-12-11');
    const data = widgetDataOf({
      money: m,
      spends: [],
      monthLimit: null,
      t1: 500_000,
      style: 'today',
      t: words('vi'),
      language: 'vi',
      format: moneyFormat(moneyLocale(VND, 'vi')),
    });
    expect(data.todayTotalText).toBe('0đ');
    expect(data.todayCount).toBe(0);
    expect(data.todaySub).toBe('Chưa có chi tiêu hôm nay');
    expect(data.monthTotalText).toBe('0đ');
    expect(data.monthSub).toBe('Tổng chi tháng này');
    expect(data.monthLimitText).toBeNull();
    expect(data.monthUsedFraction).toBeNull();
    expect(data.monthUsedLabel).toBeNull();
    expect(data.avgPerDayText).toBe('0đ');
    expect(data.quickRemainingText).toBe('500.000đ');
    expect(data.quickUsedFraction).toBe(0);
    expect(data.quickUsedLabel).toBe('Đã chi 0đ / 500.000đ hôm nay');
  });

  it('hides the remaining line once today passes the day threshold', () => {
    const m = money('2026-12-11');
    const data = widgetDataOf({
      money: m,
      spends: [spend('2026-12-11', -600000, { merchant: 'Mua sắm' })],
      monthLimit: null,
      t1: 500_000,
      style: 'quick',
      t: words('vi'),
      language: 'vi',
      format: moneyFormat(moneyLocale(VND, 'vi')),
    });
    expect(data.todayTotalText).toBe('600.000đ');
    expect(data.quickRemainingText).toBeNull();
    expect(data.quickUsedFraction).toBe(1);
    expect(data.quickUsedLabel).toBe('Đã chi 600.000đ / 500.000đ hôm nay');
  });
});
