import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  ReduceMotion,
  SlideInDown,
  SlideOutDown,
} from 'react-native-reanimated';

import { haptics } from '../../ui/haptics';
import { Symbol } from '../../ui/icons/symbol';
import { PressScale } from '../../ui/primitives/press-scale';
import { body, mono } from '../../ui/type/fonts';
import { useI18n } from '../../i18n/i18n';
import { monthName, monthPill, monthTitleSentence } from '../../i18n/month-labels';
import {
  amountOfDigits,
  digitsOfAmount,
  pressAmountKey,
  type AmountKey,
} from '../today/home-v2-model';
import { CancelSaveRow, CategoryBadge, NumericKeypad, type V2Pal } from '../today/spendmate-v2-ui';
import { limitProgress } from './report-v2-model';
import { moneyText, type ReportCategoryRow } from './report-v2-parts';

export function SheetShell({
  pal,
  dark,
  bottomPadding,
  onClose,
  maxHeight = '92%',
  children,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly bottomPadding: number;
  readonly onClose: () => void;
  readonly maxHeight?: string;
  readonly children: React.ReactNode;
}) {
  const { t } = useI18n();
  return (
    <View style={{ position: 'absolute', inset: 0, zIndex: 40, justifyContent: 'flex-end' }}>
      <Animated.View
        entering={FadeIn.duration(220).reduceMotion(ReduceMotion.System)}
        exiting={FadeOut.duration(180).reduceMotion(ReduceMotion.System)}
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: dark ? 'rgba(0,0,0,.5)' : 'rgba(10,18,12,.45)',
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('v2.common.close')}
          onPress={onClose}
          style={{ flex: 1 }}
        />
      </Animated.View>
      <Animated.View
        entering={SlideInDown.duration(320).reduceMotion(ReduceMotion.System)}
        exiting={SlideOutDown.duration(240).reduceMotion(ReduceMotion.System)}
        accessibilityViewIsModal
        style={{
          maxHeight,
          backgroundColor: pal.surface,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          borderWidth: 1,
          borderColor: pal.line,
          paddingHorizontal: 20,
          paddingTop: 10,
          paddingBottom: bottomPadding,
          boxShadow: pal.shadow,
        }}
      >
        <View
          style={{
            width: 42,
            height: 5,
            borderRadius: 99,
            backgroundColor: pal.line,
            alignSelf: 'center',
            marginBottom: 14,
          }}
        />
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

export function LimitSheet({
  pal,
  dark,
  row,
  monthKey,
  bottomPadding,
  onClose,
  onSave,
  onDelete,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly row: ReportCategoryRow;
  readonly monthKey: string;
  readonly bottomPadding: number;
  readonly onClose: () => void;
  readonly onSave: (amount: number) => void;
  readonly onDelete: () => void;
}) {
  const { t, language } = useI18n();
  const [digits, setDigits] = useState(() => digitsOfAmount(row.limit ?? 0));
  const amount = amountOfDigits(digits);
  const onKey = (key: AmountKey) => {
    haptics.tick();
    setDigits((value) => pressAmountKey(value, key));
  };
  return (
    <SheetShell
      pal={pal}
      dark={dark}
      bottomPadding={bottomPadding}
      maxHeight="94%"
      onClose={onClose}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ ...body(17, 800), color: pal.ink, flex: 1 }}>{t('v2.report.setLimit')}</Text>
        <PressScale
          scaleTo={0.9}
          accessibilityRole="button"
          accessibilityLabel={t('v2.report.closeLimitSheet')}
          onPress={onClose}
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: pal.line,
            backgroundColor: pal.surface3,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Symbol name="close" size={14} color={pal.ink2} />
        </PressScale>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 14 }}>
        <CategoryBadge spec={row.spec} category={row.category} dark={dark} size={42} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ ...body(16, 800), color: pal.ink }}>{row.name}</Text>
          <Text style={{ ...body(12.5, 600), color: pal.ink2 }}>
            {t('v2.report.spentInMonth', { month: monthPill(monthKey, language) })}
            <Text style={{ ...mono(12.5, 600), color: pal.ink }}>{moneyText(row.total)}</Text>
          </Text>
        </View>
      </View>
      <View
        style={{
          marginTop: 14,
          backgroundColor: pal.surface3,
          borderWidth: 1.5,
          borderColor: pal.line,
          borderRadius: 16,
          paddingHorizontal: 16,
          paddingVertical: 14,
          alignItems: 'flex-end',
        }}
      >
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{
            ...mono(30, 600),
            color: amount > 0 ? pal.ink : pal.ink2,
            opacity: amount > 0 ? 1 : 0.55,
          }}
        >
          {moneyText(amount)}
        </Text>
      </View>
      <View style={{ marginTop: 12 }}>
        <NumericKeypad pal={pal} onKey={onKey} />
      </View>
      {row.limit ? (
        <PressScale
          scaleTo={0.97}
          accessibilityRole="button"
          onPress={onDelete}
          style={{
            minHeight: 48,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: pal.line,
            backgroundColor: dark ? '#3A2222' : '#FDECEC',
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 12,
          }}
        >
          <Text style={{ ...body(15, 800), color: pal.red }}>{t('v2.report.deleteLimit')}</Text>
        </PressScale>
      ) : null}
      <View style={{ marginTop: 12 }}>
        <CancelSaveRow
          pal={pal}
          saveLabel={t('v2.report.saveLimit')}
          saveDisabled={amount <= 0}
          onCancel={onClose}
          onSave={() => onSave(amount)}
        />
      </View>
    </SheetShell>
  );
}

export function MonthPickerSheet({
  pal,
  dark,
  monthKey,
  currentMonth,
  bottomPadding,
  onClose,
  onSelect,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly monthKey: string;
  readonly currentMonth: string;
  readonly bottomPadding: number;
  readonly onClose: () => void;
  readonly onSelect: (monthKey: string) => void;
}) {
  const { t, language } = useI18n();
  const [year, setYear] = useState(() => Number(monthKey.slice(0, 4)));
  return (
    <SheetShell pal={pal} dark={dark} bottomPadding={bottomPadding} onClose={onClose}>
      <Text style={{ ...body(17, 800), color: pal.ink, textAlign: 'center' }}>
        {t('v2.report.pickMonthYear')}
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 18,
          marginTop: 12,
          marginBottom: 14,
        }}
      >
        {[-1, 1].map((by) =>
          by < 0 ? (
            <PressScale
              key="prev"
              scaleTo={0.9}
              accessibilityRole="button"
              accessibilityLabel={t('v2.common.prevYear')}
              onPress={() => setYear((value) => value - 1)}
              style={yearButton(pal)}
            >
              <Text style={{ ...body(17, 800), color: pal.ink2 }}>‹</Text>
            </PressScale>
          ) : (
            <View key="year" style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
              <Text style={{ ...body(19, 800), color: pal.ink, minWidth: 64, textAlign: 'center' }}>
                {year}
              </Text>
              <PressScale
                scaleTo={0.9}
                accessibilityRole="button"
                accessibilityLabel={t('v2.common.nextYear')}
                onPress={() => setYear((value) => value + 1)}
                style={yearButton(pal)}
              >
                <Text style={{ ...body(17, 800), color: pal.ink2 }}>›</Text>
              </PressScale>
            </View>
          ),
        )}
      </View>
      <View style={{ gap: 9 }}>
        {[0, 1, 2].map((row) => (
          <View key={row} style={{ flexDirection: 'row', gap: 9 }}>
            {[0, 1, 2, 3].map((column) => {
              const month = row * 4 + column + 1;
              const key = `${year}-${String(month).padStart(2, '0')}`;
              const selected = key === monthKey;
              const current = key === currentMonth;
              return (
                <PressScale
                  key={key}
                  scaleTo={0.96}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => onSelect(key)}
                  style={{
                    flex: 1,
                    minHeight: 44,
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: selected || current ? pal.amber : pal.line,
                    backgroundColor: selected ? pal.amber : pal.surface3,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text
                    style={{
                      ...body(13.5, selected || current ? 800 : 600),
                      color: selected ? '#FFFFFF' : current ? pal.amberDeep : pal.ink,
                    }}
                  >
                    {monthName(month, language)}
                  </Text>
                </PressScale>
              );
            })}
          </View>
        ))}
      </View>
      <PressScale
        scaleTo={0.97}
        accessibilityRole="button"
        onPress={() => onSelect(currentMonth)}
        style={{
          minHeight: 48,
          borderRadius: 16,
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: 16,
          experimental_backgroundImage: pal.gradient,
        }}
      >
        <Text style={{ ...body(15, 800), color: '#FFFFFF' }}>{t('v2.report.currentMonth')}</Text>
      </PressScale>
      <PressScale
        scaleTo={0.97}
        accessibilityRole="button"
        onPress={onClose}
        style={{
          minHeight: 48,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: pal.line,
          backgroundColor: pal.surface3,
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: 16,
        }}
      >
        <Text style={{ ...body(15, 800), color: pal.ink }}>{t('v2.common.close')}</Text>
      </PressScale>
    </SheetShell>
  );
}

const yearButton = (pal: V2Pal) =>
  ({
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: pal.line,
    backgroundColor: pal.surface3,
    alignItems: 'center',
    justifyContent: 'center',
  }) as const;

export function CategoryDetail({
  pal,
  dark,
  row,
  monthKey,
  bottomPadding,
  onClose,
  onLimit,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly row: ReportCategoryRow;
  readonly monthKey: string;
  readonly bottomPadding: number;
  readonly onClose: () => void;
  readonly onLimit: () => void;
}) {
  const { t, language } = useI18n();
  const progress = limitProgress(row.total, row.limit);
  const barPercent = row.limit ? Math.min(100, progress.percent ?? 100) : row.share;
  return (
    <SheetShell pal={pal} dark={dark} bottomPadding={bottomPadding} onClose={onClose}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
        <CategoryBadge spec={row.spec} category={row.category} dark={dark} size={42} />
        <Text style={{ ...body(17, 800), color: pal.ink, flex: 1 }}>{row.name}</Text>
      </View>
      <Text style={{ ...mono(24, 600), color: pal.ink, marginTop: 14 }}>
        {moneyText(row.total)}
      </Text>
      <Text style={{ ...body(13, 600), color: pal.ink2, marginTop: 2 }}>
        {row.total > 0
          ? t('v2.report.detailShare', {
              share: Math.round(row.share),
              month: monthTitleSentence(monthKey, language),
            })
          : t('v2.report.detailEmpty', { month: monthTitleSentence(monthKey, language) })}
      </Text>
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
            width: `${Math.max(0, Math.min(100, barPercent))}%`,
            backgroundColor: progress.over ? pal.red : row.color,
          }}
        />
      </View>
      <PressScale
        scaleTo={0.97}
        accessibilityRole="button"
        onPress={onLimit}
        style={{
          minHeight: 48,
          borderRadius: 16,
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: 16,
          experimental_backgroundImage: pal.gradient,
        }}
      >
        <Text style={{ ...body(15, 800), color: '#FFFFFF' }}>
          {row.limit ? t('v2.report.editLimit') : t('v2.report.setLimit')}
        </Text>
      </PressScale>
      <Text
        style={{
          ...body(12.5, 600),
          lineHeight: 19,
          color: progress.over ? pal.red : pal.ink2,
          marginTop: 10,
        }}
      >
        {row.limit
          ? t('v2.report.limitCurrent', {
              limit: moneyText(row.limit),
              percent: Math.round(progress.percent ?? 0),
            })
          : t('v2.report.limitHint')}
      </Text>
      <PressScale
        scaleTo={0.97}
        accessibilityRole="button"
        onPress={onClose}
        style={{
          minHeight: 48,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: pal.line,
          backgroundColor: pal.surface3,
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: 16,
        }}
      >
        <Text style={{ ...body(15, 800), color: pal.ink }}>{t('v2.common.close')}</Text>
      </PressScale>
    </SheetShell>
  );
}
