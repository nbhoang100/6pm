import { useEffect } from 'react';
import { Text, View } from 'react-native';
import {
  Easing,
  ReduceMotion,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Canvas, Circle, Path, Skia } from '@shopify/react-native-skia';

import { Symbol } from '../../ui/icons/symbol';
import { PressScale } from '../../ui/primitives/press-scale';
import { body, mono } from '../../ui/type/fonts';
import { useI18n } from '../../i18n/i18n';
import { monthNarrow, monthTitle } from '../../i18n/month-labels';
import { CategoryBadge, type V2Pal } from '../today/spendmate-v2-ui';
import { limitProgress, type TrendPoint } from './report-v2-model';

export const moneyText = (amount: number) =>
  `${Math.abs(Math.round(amount)).toLocaleString('vi-VN')}đ`;
export const shortMoney = (amount: number) => {
  const value = Math.abs(amount);
  if (value >= 1_000_000) {
    return `${(value / 1_000_000)
      .toFixed(value >= 10_000_000 ? 0 : 1)
      .replace(/\.0$/, '')
      .replace('.', ',')}M`;
  }
  if (value >= 1_000) return `${Math.round(value / 1_000)}k`;
  return `${Math.round(value)}đ`;
};
export interface ReportCategoryRow {
  readonly id: string;
  readonly name: string;
  readonly total: number;
  readonly share: number;
  readonly color: string;
  readonly spec?: Parameters<typeof CategoryBadge>[0]['spec'];
  readonly category?: Parameters<typeof CategoryBadge>[0]['category'];
  readonly limit?: number | undefined;
}

function DonutSlice({
  start,
  sweep,
  color,
  progress,
}: {
  readonly start: number;
  readonly sweep: number;
  readonly color: string;
  readonly progress: ReturnType<typeof useSharedValue<number>>;
}) {
  const path = useDerivedValue(() => {
    const next = Skia.Path.Make();
    const visible = Math.max(0, Math.min(sweep, progress.value * 360 - (start + 90)));
    if (visible <= 0) return next;
    if (visible >= 359.999) next.addCircle(84, 84, 66);
    else next.addArc(Skia.XYWHRect(18, 18, 132, 132), start, visible);
    return next;
  });
  return <Path path={path} color={color} style="stroke" strokeWidth={21} />;
}

export function ReportDonutV2({
  pal,
  rows,
  total,
  onPress,
}: {
  readonly pal: V2Pal;
  readonly rows: readonly ReportCategoryRow[];
  readonly total: number;
  readonly onPress: () => void;
}) {
  const { t } = useI18n();
  const progress = useSharedValue(0);
  const signature = rows.map((row) => `${row.id}:${row.total}`).join('|');
  useEffect(() => {
    progress.set(0);
    progress.set(
      withTiming(1, {
        duration: 650,
        easing: Easing.out(Easing.cubic),
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [progress, signature]);
  let angle = -90;
  return (
    <PressScale
      scaleTo={0.98}
      accessibilityRole="button"
      accessibilityLabel={t('v2.report.donutA11y', { amount: moneyText(total) })}
      onPress={onPress}
      style={{ width: 168, height: 168, alignItems: 'center', justifyContent: 'center' }}
    >
      <Canvas style={{ position: 'absolute', width: 168, height: 168 }}>
        <Circle cx={84} cy={84} r={66} color={pal.track} style="stroke" strokeWidth={21} />
        {total > 0
          ? rows
              .filter((row) => row.total > 0)
              .map((row) => {
                const sweep = (row.total / total) * 360;
                const start = angle;
                angle += sweep;
                return (
                  <DonutSlice
                    key={row.id}
                    start={start}
                    sweep={sweep}
                    color={row.color}
                    progress={progress}
                  />
                );
              })
          : null}
      </Canvas>
      <View pointerEvents="none" style={{ width: 104, alignItems: 'center', paddingHorizontal: 8 }}>
        <Text
          style={{
            ...body(8.5, 800),
            letterSpacing: 0.2,
            lineHeight: 12,
            color: pal.ink2,
            textAlign: 'center',
          }}
        >
          {t('v2.report.donutTotal')}
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{ ...mono(27, 600), color: pal.ink, marginVertical: 2 }}
        >
          {shortMoney(total)}
        </Text>
        <Text style={{ ...body(11, 600), color: pal.ink2 }}>
          {total > 0 ? t('v2.report.donutTap') : t('v2.report.donutEmpty')}
        </Text>
      </View>
    </PressScale>
  );
}

export function TrendChart({
  pal,
  points,
  selectedMonth,
  onSelect,
}: {
  readonly pal: V2Pal;
  readonly points: readonly TrendPoint[];
  readonly selectedMonth: string;
  readonly onSelect: (monthKey: string) => void;
}) {
  const { t, language } = useI18n();
  const max = Math.max(0, ...points.map((point) => point.total));
  return (
    <View>
      <View
        style={{
          height: 168,
          flexDirection: 'row',
          alignItems: 'flex-end',
          gap: 3,
          paddingHorizontal: 4,
          borderBottomWidth: 1.5,
          borderBottomColor: pal.line,
        }}
      >
        {points.map((point) => {
          const selected = point.monthKey === selectedMonth;
          const height =
            point.total <= 0 ? 3 : Math.max(6, max > 0 ? (point.total / max) * 128 : 6);
          return (
            <PressScale
              key={point.monthKey}
              scaleTo={0.96}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={t('v2.report.trendBarA11y', {
                month: monthTitle(point.monthKey, language),
                amount: moneyText(point.total),
              })}
              onPress={() => onSelect(point.monthKey)}
              style={{ flex: 1, height: 168, alignItems: 'center', justifyContent: 'flex-end' }}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{ ...mono(9.5, 600), color: pal.ink, marginBottom: 4, minHeight: 13 }}
              >
                {point.total > 0 ? shortMoney(point.total) : ' '}
              </Text>
              <View
                style={{
                  width: '74%',
                  maxWidth: 24,
                  minWidth: 6,
                  height,
                  borderTopLeftRadius: 5,
                  borderTopRightRadius: 5,
                  borderBottomLeftRadius: 2,
                  borderBottomRightRadius: 2,
                  backgroundColor: pal.red,
                  boxShadow: selected ? `0 0 0 2px ${pal.amber}` : 'none',
                }}
              />
            </PressScale>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: 3, paddingHorizontal: 4, marginTop: 8 }}>
        {points.map((point) => (
          <Text
            key={point.monthKey}
            style={{
              flex: 1,
              textAlign: 'center',
              ...body(10.5, point.monthKey === selectedMonth ? 800 : 600),
              color: point.monthKey === selectedMonth ? pal.amberDeep : pal.ink2,
            }}
          >
            {monthNarrow(point.month, language)}
          </Text>
        ))}
      </View>
    </View>
  );
}

export function StatCard({
  pal,
  label,
  value,
  color,
  size = 19,
}: {
  readonly pal: V2Pal;
  readonly label: string;
  readonly value: string;
  readonly color: string;
  readonly size?: number;
}) {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: pal.surface,
        borderWidth: 1,
        borderColor: pal.line,
        borderRadius: 12,
        paddingHorizontal: 15,
        paddingVertical: 13,
        boxShadow: pal.shadow,
      }}
    >
      <Text style={{ ...body(10.5, 800), letterSpacing: 0.5, color: pal.ink2 }}>{label}</Text>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{ ...mono(size, 600), color, marginTop: 3 }}
      >
        {value}
      </Text>
    </View>
  );
}

export function CategoryCard({
  pal,
  dark,
  row,
  onPress,
  onLimit,
  onDeleteLimit,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly row: ReportCategoryRow;
  readonly onPress: () => void;
  readonly onLimit: () => void;
  readonly onDeleteLimit: () => void;
}) {
  const { t } = useI18n();
  const progress = limitProgress(row.total, row.limit);
  const barPercent = row.limit ? Math.min(100, progress.percent ?? 100) : row.share;
  const barColor = progress.over ? pal.red : row.color;
  return (
    <PressScale
      scaleTo={0.985}
      accessibilityRole="button"
      accessibilityLabel={t('v2.report.categoryA11y', {
        name: row.name,
        amount: moneyText(row.total),
        share: Math.round(row.share),
      })}
      onPress={onPress}
      style={{
        backgroundColor: pal.surface,
        borderWidth: 1,
        borderColor: pal.line,
        borderRadius: 12,
        paddingHorizontal: 15,
        paddingTop: 13,
        paddingBottom: 11,
        boxShadow: pal.shadow,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
        <CategoryBadge spec={row.spec} category={row.category} dark={dark} size={42} />
        <Text numberOfLines={1} style={{ ...body(15, 800), color: pal.ink, flex: 1 }}>
          {row.name}
        </Text>
        <Text numberOfLines={1} style={{ ...mono(15, 600), color: pal.ink }}>
          {moneyText(row.total)}
        </Text>
        <Text style={{ ...body(12.5, 800), color: pal.ink2, width: 38, textAlign: 'right' }}>
          {Math.round(row.share)}%
        </Text>
      </View>
      <View
        style={{
          height: 7,
          borderRadius: 99,
          backgroundColor: pal.track,
          marginTop: 11,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            height: 7,
            borderRadius: 99,
            width: `${Math.max(0, Math.min(100, barPercent))}%`,
            backgroundColor: barColor,
          }}
        />
      </View>
      {row.limit ? (
        <Text
          style={{
            ...body(12, 600),
            color: progress.over ? pal.red : pal.ink2,
            marginTop: 8,
          }}
        >
          {t('v2.report.limitLabel')}{' '}
          <Text style={{ ...mono(12, 600), color: progress.over ? pal.red : pal.ink }}>
            {moneyText(row.limit)}
          </Text>
          {t('v2.report.limitSpent', { percent: Math.round(progress.percent ?? 0) })}
        </Text>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 9 }}>
        <LimitChip
          pal={pal}
          label={row.limit ? t('v2.report.editLimit') : t('v2.report.setLimit')}
          icon={row.limit ? 'edit' : 'sell'}
          active={Boolean(row.limit)}
          onPress={onLimit}
        />
        {row.limit ? (
          <LimitChip
            pal={pal}
            label={t('v2.report.deleteLimit')}
            icon="delete"
            danger
            dark={dark}
            onPress={onDeleteLimit}
          />
        ) : null}
        <View style={{ marginLeft: 'auto' }}>
          <Symbol name="chevron_right" size={16} color={pal.ink2} />
        </View>
      </View>
    </PressScale>
  );
}

function LimitChip({
  pal,
  label,
  icon,
  active = false,
  danger = false,
  dark = false,
  onPress,
}: {
  readonly pal: V2Pal;
  readonly label: string;
  readonly icon: 'sell' | 'edit' | 'delete';
  readonly active?: boolean;
  readonly danger?: boolean;
  readonly dark?: boolean;
  readonly onPress: () => void;
}) {
  const color = danger ? pal.red : active ? pal.amberDeep : pal.ink2;
  return (
    <PressScale
      scaleTo={0.94}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        minHeight: 30,
        borderRadius: 999,
        borderWidth: active || danger ? 0 : 1,
        borderColor: pal.line,
        backgroundColor: danger
          ? dark
            ? '#3A2222'
            : '#FDECEC'
          : active
            ? pal.amberSoft
            : pal.surface3,
        paddingHorizontal: 11,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
      }}
    >
      <Symbol name={icon} size={12} color={color} />
      <Text style={{ ...body(11.5, active || danger ? 800 : 600), color }}>{label}</Text>
    </PressScale>
  );
}

export function TrendSection({
  pal,
  range,
  onRange,
  points,
  monthKey,
  selectedTotal,
  onSelect,
}: {
  readonly pal: V2Pal;
  readonly range: 'six' | 'year';
  readonly onRange: (range: 'six' | 'year') => void;
  readonly points: readonly TrendPoint[];
  readonly monthKey: string;
  readonly selectedTotal: number;
  readonly onSelect: (monthKey: string) => void;
}) {
  const { t, language } = useI18n();
  const trendPoints = points;
  const setRange = onRange;
  const chooseMonth = onSelect;
  const selectedTrend = selectedTotal;
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: pal.surface2,
            borderWidth: 1,
            borderColor: pal.line,
            borderRadius: 999,
            padding: 3,
          }}
        >
          {(
            [
              ['six', t('v2.report.rangeSix')],
              ['year', t('v2.report.rangeYear')],
            ] as const
          ).map(([value, label]) => (
            <PressScale
              key={value}
              scaleTo={0.96}
              accessibilityRole="button"
              accessibilityState={{ selected: range === value }}
              onPress={() => setRange(value)}
              style={{
                minHeight: 34,
                paddingHorizontal: 14,
                borderRadius: 999,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: range === value ? pal.surface : 'transparent',
                boxShadow: range === value ? '0 2px 8px rgba(0,0,0,.12)' : 'none',
              }}
            >
              <Text
                style={{
                  ...body(13, 800),
                  color: range === value ? pal.ink : pal.ink2,
                }}
              >
                {label}
              </Text>
            </PressScale>
          ))}
        </View>
        <View
          style={{
            marginLeft: 'auto',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: pal.red }} />
          <Text style={{ ...body(12.5, 600), color: pal.ink2 }}>{t('v2.report.spendLegend')}</Text>
        </View>
      </View>

      <View style={{ ...cardStyle(pal, 8), paddingTop: 18, marginTop: 2 }}>
        <Text style={{ ...body(12, 800), letterSpacing: 0.5, color: pal.ink, marginBottom: 6 }}>
          {t('v2.report.trendTitle')}
        </Text>
        <TrendChart
          pal={pal}
          points={trendPoints}
          selectedMonth={monthKey}
          onSelect={chooseMonth}
        />
      </View>

      <View
        style={{
          ...cardStyle(pal, 8),
          paddingHorizontal: 18,
          paddingTop: 17,
          paddingBottom: 15,
          marginTop: 2,
        }}
      >
        <Text style={{ ...body(15.5, 800), color: pal.ink, marginBottom: 12 }}>
          {monthTitle(monthKey, language)}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 }}>
            <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: pal.red }} />
            <Text style={{ ...body(14, 600), color: pal.ink2 }}>{t('v2.report.spendLegend')}</Text>
          </View>
          <Text style={{ ...mono(14, 600), color: pal.red }}>{shortMoney(selectedTrend)}</Text>
        </View>
      </View>

      <Text
        style={{
          ...body(13, 800),
          letterSpacing: 0.4,
          color: pal.ink,
          marginTop: 10,
          marginHorizontal: 2,
        }}
      >
        {t('v2.report.historyTitle')}
      </Text>
      <View style={{ gap: 10 }}>
        {trendPoints
          .slice()
          .reverse()
          .map((point) => (
            <PressScale
              key={point.monthKey}
              scaleTo={0.985}
              accessibilityRole="button"
              accessibilityState={{ selected: point.monthKey === monthKey }}
              onPress={() => chooseMonth(point.monthKey)}
              style={{
                backgroundColor: pal.surface,
                borderWidth: 1,
                borderColor: point.monthKey === monthKey ? pal.amber : pal.line,
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                boxShadow: pal.shadow,
              }}
            >
              <Text style={{ ...body(14.5, 800), color: pal.ink, flex: 1 }}>
                {monthTitle(point.monthKey, language)}
              </Text>
              <Text style={{ ...mono(14, 600), color: pal.ink }}>{moneyText(point.total)}</Text>
            </PressScale>
          ))}
      </View>
    </>
  );
}

const cardStyle = (pal: V2Pal, radius: number) =>
  ({
    backgroundColor: pal.surface,
    borderWidth: 1,
    borderColor: pal.line,
    borderRadius: radius,
    paddingHorizontal: 14,
    paddingVertical: 14,
    boxShadow: pal.shadow,
  }) as const;
