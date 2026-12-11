import { useCallback, useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion, type AnimatedRef } from 'react-native-reanimated';

import {
  deleteCategoryLimit,
  setCategoryLimit,
  useCategoryLimits,
} from '../../data/category-limits';
import { readSpendsBetween, useStoreQuery } from '../../data/diary-queries';
import { setHomeDark, useHomeDark } from '../../data/home-theme';
import { moveHomeMonth, setHomeMonth, useHomeMonth } from '../../data/home-month';
import { useMoney } from '../../data/money-provider';
import type { MoneyStore } from '../../data/money-store';
import { useI18n } from '../../i18n/i18n';
import { monthPill } from '../../i18n/month-labels';
import { haptics } from '../../ui/haptics';
import { Symbol } from '../../ui/icons/symbol';
import { useDesignInsets } from '../../ui/layout/design-insets';
import { SystemBars } from '../../ui/layout/system-bars';
import { PressScale } from '../../ui/primitives/press-scale';
import { useToast } from '../../ui/toast/toast-host';
import { body } from '../../ui/type/fonts';
import { shareCsv } from '../export/share-csv';
import { useHomePageScroll } from '../home/home-scroll';
import { displayCategoryName, resolveV2CategoriesWithExtras } from '../today/home-v2-model';
import { v2Pal, type V2Pal } from '../today/spendmate-v2-ui';
import { ReportPig } from './report-pig';
import { CategoryDetail, LimitSheet, MonthPickerSheet } from './report-v2-sheets';
import {
  CategoryCard,
  ReportDonutV2,
  StatCard,
  TrendSection,
  moneyText,
  shortMoney,
  type ReportCategoryRow,
} from './report-v2-parts';
import {
  buildMonthReport,
  matchesSearch,
  monthExpenseCsv,
  monthRange,
  shiftMonthKey,
  sixMonthTrend,
  yearTrend,
} from './report-v2-model';

type ReportTab = 'month' | 'trend';
type TrendRange = 'six' | 'year';

const ORDER = ['food', 'transport', 'home', 'shopping', 'fun', 'health', 'bills', 'other'];
const DONUT_COLORS: Record<string, string> = {
  food: '#F2801A',
  transport: '#2F7DE1',
  home: '#8B5CF6',
  shopping: '#EC4899',
  fun: '#06A6B4',
  health: '#E5484D',
  bills: '#B78A1E',
  other: '#64748B',
};

export function ReportV2({
  scrollRef,
  active = true,
}: {
  readonly scrollRef: AnimatedRef<Animated.ScrollView>;
  readonly active?: boolean;
}) {
  const { t, language } = useI18n();
  const snap = useMoney();
  const toast = useToast();
  const dark = useHomeDark();
  const pal = v2Pal(dark);
  const monthKey = useHomeMonth();
  const limits = useCategoryLimits();
  const { bottom, insets, sheetBottom } = useDesignInsets();
  const onScroll = useHomePageScroll('plan');
  const [exporting, setExporting] = useState(false);
  const [tab, setTab] = useState<ReportTab>('month');
  const [range, setRange] = useState<TrendRange>('six');
  const [search, setSearch] = useState('');
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [limitId, setLimitId] = useState<string | null>(null);

  const year = Number(monthKey.slice(0, 4));
  const fromMonth = [shiftMonthKey(monthKey, -5), `${year}-01`].sort()[0] as string;
  const toMonth = [monthKey, `${year}-12`].sort()[1] as string;
  const from = monthRange(fromMonth).from;
  const to = monthRange(toMonth).to;
  const queryKey = `${from}:${to}`;
  const query = useCallback(
    async (store: MoneyStore) => ({
      queryKey,
      spends: await readSpendsBetween(store, from, to),
    }),
    [from, queryKey, to],
  );
  const result = useStoreQuery(query, undefined, active);
  const spends = useMemo(
    () => (result?.queryKey === queryKey ? result.spends : []),
    [queryKey, result],
  );
  const report = useMemo(
    () => buildMonthReport(spends, snap.categories, monthKey),
    [monthKey, snap.categories, spends],
  );
  const rows = useMemo<ReportCategoryRow[]>(() => {
    // Extras added in Settings sort after the eight built-ins, in their own order.
    const orderOf = (key: string) => {
      const index = ORDER.indexOf(key);
      return index === -1 ? ORDER.length : index;
    };
    const resolved = resolveV2CategoriesWithExtras(snap.categories)
      .slice()
      .sort((a, b) => orderOf(a.spec.key) - orderOf(b.spec.key));
    const otherId = resolved.find(({ spec }) => spec.key === 'other')?.row.id;
    const known = new Set(resolved.map(({ row }) => row.id));
    const mappedTotals = new Map<string, number>();
    for (const row of report.categories) {
      const id = known.has(row.categoryId) ? row.categoryId : otherId;
      if (id) mappedTotals.set(id, (mappedTotals.get(id) ?? 0) + row.total);
    }
    return resolved.map(({ spec, row }) => {
      const total = mappedTotals.get(row.id) ?? 0;
      return {
        id: row.id,
        name: displayCategoryName(row, language),
        total,
        share: report.total > 0 ? (total / report.total) * 100 : 0,
        color: DONUT_COLORS[spec.key] ?? spec.lightFg,
        spec,
        category: row,
        limit: limits[row.id],
      };
    });
  }, [limits, report.categories, report.total, snap.categories]);
  const visibleRows = rows.filter((row) => matchesSearch(row.name, search));
  const topRow = rows.reduce<ReportCategoryRow | null>(
    (best, row) => (row.total > 0 && (!best || row.total > best.total) ? row : best),
    null,
  );
  const trendPoints = useMemo(
    () => (range === 'six' ? sixMonthTrend(spends, monthKey) : yearTrend(spends, monthKey)),
    [monthKey, range, spends],
  );
  const selectedTrend =
    trendPoints.find((point) => point.monthKey === monthKey)?.total ?? report.total;
  const detailRow = rows.find((row) => row.id === detailId) ?? null;
  const limitRow = rows.find((row) => row.id === limitId) ?? null;
  const headerHeight = insets.top + 112;
  // Sheets sit inside this page under the floating tab bar: their foot clears it (`sheetBottom`).

  const exportExcel = async () => {
    if (exporting) return;
    if (report.count === 0) {
      toast(t('v2.report.exportEmpty'));
      return;
    }
    setExporting(true);
    try {
      const names = new Map(rows.map((row) => [row.id, row.name]));
      await shareCsv(
        `SpendMate-Bao-cao-${monthKey}.csv`,
        monthExpenseCsv(
          spends,
          snap.categories,
          monthKey,
          names,
          t('v2.report.csvHeader'),
          t('v2.today.otherCategory'),
        ),
      );
    } catch {
      toast(t('v2.report.exportFailed'));
    } finally {
      setExporting(false);
    }
  };
  const chooseMonth = (next: string) => {
    haptics.tick();
    setHomeMonth(next);
    setMonthPickerOpen(false);
  };
  const removeLimit = (row: ReportCategoryRow) => {
    deleteCategoryLimit(row.id);
    setLimitId(null);
    toast(t('v2.report.limitRemoved', { name: row.name }));
  };

  return (
    <View style={{ flex: 1, backgroundColor: pal.bg }}>
      <SystemBars dark={dark} />
      <Animated.ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        scrollsToTop={active}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          paddingTop: headerHeight + 14,
          paddingHorizontal: 18,
          paddingBottom: bottom(132),
          gap: 12,
        }}
      >
        <Animated.View
          key={`${tab}-${monthKey}-${range}`}
          entering={FadeIn.duration(260).reduceMotion(ReduceMotion.System)}
          style={{ gap: 12 }}
        >
          {tab === 'month' ? (
            <>
              <View
                style={{
                  backgroundColor: pal.surface,
                  borderWidth: 1,
                  borderColor: pal.line,
                  borderRadius: 8,
                  paddingHorizontal: 16,
                  paddingTop: 22,
                  paddingBottom: 16,
                  boxShadow: pal.shadow,
                }}
              >
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    top: -11,
                    alignSelf: 'center',
                    width: 118,
                    height: 24,
                    backgroundColor: dark ? 'rgba(250,204,21,.22)' : 'rgba(250,204,21,.38)',
                    borderLeftWidth: 1,
                    borderRightWidth: 1,
                    borderStyle: 'dashed',
                    borderColor: 'rgba(180,140,20,.25)',
                    transform: [{ rotate: '-1.2deg' }],
                  }}
                />
                <PressScale
                  scaleTo={0.94}
                  disabled={exporting}
                  accessibilityRole="button"
                  accessibilityLabel={t('v2.report.exportExcel')}
                  onPress={() => void exportExcel()}
                  style={{
                    position: 'absolute',
                    top: 14,
                    right: 14,
                    zIndex: 2,
                    minHeight: 32,
                    borderRadius: 999,
                    borderWidth: 1.5,
                    borderColor: pal.amber,
                    paddingHorizontal: 13,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                    opacity: exporting ? 0.55 : 1,
                  }}
                >
                  <Symbol name="download" size={13} color={pal.amberDeep} />
                  <Text style={{ ...body(12.5, 800), color: pal.amberDeep }}>
                    {exporting ? t('v2.report.exporting') : t('v2.report.excel')}
                  </Text>
                </PressScale>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 }}>
                  <ReportDonutV2
                    pal={pal}
                    rows={rows}
                    total={report.total}
                    onPress={() => {
                      if (topRow) setDetailId(topRow.id);
                      else toast(t('v2.report.noSpendToast'));
                    }}
                  />
                  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
                    <ReportPig width={128} />
                  </View>
                </View>
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: 16,
                    marginTop: 10,
                    paddingHorizontal: 4,
                  }}
                >
                  {report.total > 0 ? (
                    rows
                      .filter((row) => row.total > 0)
                      .sort((a, b) => b.total - a.total)
                      .map((row) => (
                        <View
                          key={row.id}
                          style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
                        >
                          <View
                            style={{
                              width: 9,
                              height: 9,
                              borderRadius: 5,
                              backgroundColor: row.color,
                            }}
                          />
                          <Text style={{ ...body(12, 600), color: pal.ink2 }}>
                            {row.name} · {Math.round(row.share)}%
                          </Text>
                        </View>
                      ))
                  ) : (
                    <Text style={{ ...body(12, 600), color: pal.ink2 }}>
                      {t('v2.report.noSpendMonth')}
                    </Text>
                  )}
                </View>
              </View>

              <View style={{ flexDirection: 'row', gap: 12, marginTop: 2 }}>
                <StatCard
                  pal={pal}
                  label={t('v2.report.statAvgDay')}
                  value={shortMoney(report.averagePerDay)}
                  color={pal.red}
                />
                <StatCard
                  pal={pal}
                  label={t('v2.report.statTop')}
                  value={topRow?.name ?? '—'}
                  size={17}
                  color={dark ? '#5B9BF0' : '#2F7DE1'}
                />
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  marginTop: 10,
                  marginHorizontal: 2,
                }}
              >
                <Text
                  style={{
                    ...body(13, 800),
                    letterSpacing: 0.4,
                    lineHeight: 17,
                    color: pal.ink,
                    flex: 1,
                  }}
                >
                  {t('v2.report.shareTitle')}
                </Text>
                <View
                  style={{
                    width: 132,
                    height: 36,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: pal.line,
                    backgroundColor: pal.surface,
                    paddingHorizontal: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Symbol name="search" size={14} color={pal.ink2} />
                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder={t('v2.report.searchPlaceholder')}
                    accessibilityLabel={t('v2.report.searchCategory')}
                    placeholderTextColor={pal.ink3}
                    returnKeyType="search"
                    style={{
                      flex: 1,
                      minWidth: 0,
                      color: pal.ink,
                      padding: 0,
                      fontSize: 13,
                      fontWeight: '600',
                    }}
                  />
                </View>
              </View>

              {visibleRows.length === 0 ? (
                <Text
                  style={{
                    ...body(13.5, 600),
                    color: pal.ink2,
                    textAlign: 'center',
                    paddingVertical: 22,
                  }}
                >
                  {t('v2.report.noCategoryFound')}
                </Text>
              ) : (
                visibleRows.map((row) => (
                  <CategoryCard
                    key={row.id}
                    pal={pal}
                    dark={dark}
                    row={row}
                    onPress={() => setDetailId(row.id)}
                    onLimit={() => setLimitId(row.id)}
                    onDeleteLimit={() => removeLimit(row)}
                  />
                ))
              )}
            </>
          ) : (
            <TrendSection
              pal={pal}
              range={range}
              onRange={setRange}
              points={trendPoints}
              monthKey={monthKey}
              selectedTotal={selectedTrend}
              onSelect={chooseMonth}
            />
          )}
        </Animated.View>
      </Animated.ScrollView>

      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: headerHeight,
          paddingTop: insets.top + 8,
          paddingHorizontal: 18,
          backgroundColor: pal.bg,
          zIndex: 10,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            style={{
              ...body(21, 800),
              fontWeight: '900',
              letterSpacing: -0.2,
              lineHeight: 25,
              color: pal.ink,
              flex: 1,
            }}
          >
            {t('v2.report.title')}
          </Text>
          <PressScale
            scaleTo={0.9}
            accessibilityRole="button"
            accessibilityLabel={t('v2.common.toggleTheme')}
            onPress={() => {
              haptics.tick();
              setHomeDark(!dark);
            }}
            style={{
              width: 33,
              height: 33,
              borderRadius: 17,
              borderWidth: 1,
              borderColor: pal.line,
              backgroundColor: pal.surface,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Symbol name={dark ? 'light' : 'wb_twilight'} size={16} color={pal.ink} />
          </PressScale>
          <View
            style={{
              height: 33,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: pal.line,
              backgroundColor: pal.surface,
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 2,
              boxShadow: pal.shadow,
            }}
          >
            <MonthArrow
              label={t('v2.common.prevMonth')}
              text="‹"
              pal={pal}
              onPress={() => moveHomeMonth(-1)}
            />
            <PressScale
              scaleTo={0.97}
              accessibilityRole="button"
              accessibilityLabel={t('v2.common.pickMonth', {
                month: monthPill(monthKey, language),
              })}
              onPress={() => setMonthPickerOpen(true)}
              style={{
                height: 26,
                paddingHorizontal: 4,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: '800', color: pal.ink }}>
                {monthPill(monthKey, language)}
              </Text>
            </PressScale>
            <MonthArrow
              label={t('v2.common.nextMonth')}
              text="›"
              pal={pal}
              onPress={() => moveHomeMonth(1)}
            />
          </View>
        </View>
        <View
          style={{
            flexDirection: 'row',
            marginTop: 10,
            backgroundColor: pal.surface2,
            borderWidth: 1,
            borderColor: pal.line,
            borderRadius: 999,
            padding: 4,
          }}
        >
          {(
            [
              ['month', t('v2.report.tabMonth')],
              ['trend', t('v2.report.tabTrend')],
            ] as const
          ).map(([value, label]) => (
            <PressScale
              key={value}
              scaleTo={0.97}
              accessibilityRole="button"
              accessibilityState={{ selected: tab === value }}
              onPress={() => {
                haptics.tick();
                setTab(value);
              }}
              style={{
                flex: 1,
                minHeight: 40,
                borderRadius: 999,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: tab === value ? pal.amber : 'transparent',
                boxShadow: tab === value ? '0 4px 12px rgba(217,119,6,.35)' : 'none',
              }}
            >
              <Text style={{ ...body(14.5, 800), color: tab === value ? '#FFFFFF' : pal.ink2 }}>
                {label}
              </Text>
            </PressScale>
          ))}
        </View>
      </View>

      {monthPickerOpen ? (
        <MonthPickerSheet
          pal={pal}
          dark={dark}
          monthKey={monthKey}
          currentMonth={snap.today.slice(0, 7)}
          bottomPadding={sheetBottom}
          onClose={() => setMonthPickerOpen(false)}
          onSelect={chooseMonth}
        />
      ) : null}
      {detailRow && !limitRow ? (
        <CategoryDetail
          pal={pal}
          dark={dark}
          row={detailRow}
          monthKey={monthKey}
          bottomPadding={sheetBottom}
          onClose={() => setDetailId(null)}
          onLimit={() => setLimitId(detailRow.id)}
        />
      ) : null}
      {limitRow ? (
        <LimitSheet
          pal={pal}
          dark={dark}
          row={limitRow}
          monthKey={monthKey}
          bottomPadding={sheetBottom}
          onClose={() => setLimitId(null)}
          onDelete={() => removeLimit(limitRow)}
          onSave={(amount) => {
            setCategoryLimit(limitRow.id, amount);
            setLimitId(null);
            toast(t('v2.report.limitSaved', { amount: moneyText(amount), name: limitRow.name }));
          }}
        />
      ) : null}
    </View>
  );
}

function MonthArrow({
  label,
  text,
  pal,
  onPress,
}: {
  readonly label: string;
  readonly text: string;
  readonly pal: V2Pal;
  readonly onPress: () => void;
}) {
  return (
    <PressScale
      scaleTo={0.9}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        haptics.tick();
        onPress();
      }}
      style={{ width: 25, height: 26, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text style={{ ...body(14.5, 800), color: pal.ink2 }}>{text}</Text>
    </PressScale>
  );
}
