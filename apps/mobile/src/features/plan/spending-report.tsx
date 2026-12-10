import { selectReportFilter } from '../today/diary-request';
import { ReportDonut } from './report-donut';
import { useI18n } from '../../i18n/i18n';
import {
  useCallback, useEffect, useState,
  type ReactNode,
} from 'react';
import Animated, {
  Easing,
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useHeaderMeasure, type HeaderShape } from '../home/header-measure';
import { useHomeScroll } from '../home/home-scroll';
import { Pressable, Text, View } from 'react-native';
import { readSpendsBetween, useStoreQuery } from '../../data/diary-queries';
import { useMoney } from '../../data/money-provider';
import type { MoneyStore } from '../../data/money-store';
import { useMoneyFormat } from '../../money/use-money-format';
import { body, mono } from '../../ui/type/fonts';
import { Symbol } from '../../ui/icons/symbol';
import { DashedRule } from '../../ui/dashed-rule';
import { PaperEdge } from '../../ui/paper-edge';
import { useTheme } from '../../ui/theme/theme';

import { reportRange, reportTotals, type Period } from './report-view';

const PERIODS = ['week', 'month', 'year'] as const;

const HEADER: HeaderShape = {
  parents: { title: 'block' },
  texts: ['title'],
  title: 'title',
  padRight: 0,
};

const MOTION = {
  duration: 280,
  easing: Easing.out(Easing.cubic),
  reduceMotion: ReduceMotion.System,
} as const;

const GREEN = '#27AD79';
const RED = '#EE8374';
const COLORS = ['#5398d6', '#df9861', '#64aa85', '#a68ad3', '#d77999', '#b4a254'];

export function SpendingReport({
  renderSections,
}: {
  readonly renderSections?: (sections: ReactNode[]) => ReactNode;
}) {
  const { palette } = useTheme();
  const { t, language } = useI18n();
  const snap = useMoney();
  const money = useMoneyFormat();
  const [period, setPeriod] = useState<Period>('month');
  const [offset, setOffset] = useState(0);
  const measure = useHeaderMeasure('plan', HEADER);
  const { pageY } = useHomeScroll();
  const y = pageY[1];
  const selected = useSharedValue(1);
  const [segmentWidth, setSegmentWidth] = useState(0);

  useEffect(() => {
    selected.set(withTiming(PERIODS.indexOf(period), MOTION));
  }, [period, selected]);

  const titleMotion = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - y.value / 70),
    transform: [{
      translateY: Math.min(Math.max(0, y.value), 80) * 0.3,
    }],
  }));

  const segmentMotion = useAnimatedStyle(() => ({
    transform: [{
      translateX: selected.value * segmentWidth,
    }],
  }));

  const current = reportRange(snap.today, period, offset);
  const previous = reportRange(snap.today, period, offset - 1);

  const queryKey = `${current.from}:${current.to}:${previous.from}:${previous.to}`;

  const read = useCallback(async (store: MoneyStore) => {
    const [now, before] = await Promise.all([
      readSpendsBetween(store, current.from, current.to),
      readSpendsBetween(store, previous.from, previous.to),
    ]);
    return {
      queryKey,
      now: now.filter(s => s.status === 'kept'),
      before: before.filter(s => s.status === 'kept'),
    };
  }, [current.from, current.to, previous.from, previous.to, queryKey]);

  const result = useStoreQuery(read);
  const data = result?.queryKey === queryKey ? result : null;
  const {
    income, expense, net, savingsRate, categories,
  } = reportTotals(data?.now ?? []);

  const {
    income: oldIncome,
    expense: oldExpense,
  } = reportTotals(data?.before ?? []);

  const volume = Math.max(income, expense);

  const change = (amount: number, before: number) => {
    if (before <= 0) return t('report.noPrevious');
    const percent = Math.round((amount - before) / before * 100);
    return `${percent > 0 ? '+' : ''}${percent}% ${t('report.comparison')}`;
  };

  const dateLabel = (day: string) =>
    new Intl.DateTimeFormat(language, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(day + 'T12:00:00'));

  const card = { backgroundColor: '#FFFDF6', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#EADFC6' };

  const sections = [
      <Animated.View key="title"
        onLayout={measure.layout('block')}
        style={titleMotion}
      >
        <Text
          accessibilityRole="header"
          onLayout={measure.layout('title')}
          onTextLayout={measure.lines('title')}
          style={{ color: palette.ink, ...body(32, 700) }}
        >
          {t('report.title')}
        </Text>
      </Animated.View>,

      <View key="controls" style={{
        gap: 12,
        backgroundColor: '#FFFDF6',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#EADFC6',
        paddingVertical: 8,
      }}>
      <View
        onLayout={e => setSegmentWidth(
          Math.max(0, (e.nativeEvent.layout.width - 8) / 3)
        )}
        style={{
          flexDirection: 'row',
          height: 48,
          padding: 4,
          backgroundColor: '#F1E9D7',
          borderRadius: 14,
        }}
      >
        {segmentWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[{
              position: 'absolute',
              left: 4,
              top: 4,
              bottom: 4,
              width: segmentWidth,
              borderRadius: 10,
              backgroundColor: '#FFFFFF', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 3,
            }, segmentMotion]}
          />
        ) : null}
        {PERIODS.map((item, i) => (
          <Pressable key={item}
            accessibilityRole="button"
            accessibilityState={{ selected: period === item }}
            onPress={() => { setPeriod(item); setOffset(0); }}
            style={{ flex: 1, height: 40, borderRadius: 10,
              backgroundColor: 'transparent',
              alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: palette.ink,
              ...body(16, period === item ? 800 : 400) }}>
              {[t('report.week'), t('report.month'), t('report.year')][i]}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between', paddingHorizontal: 8 }}>
        <Pressable accessibilityRole="button" hitSlop={12} onPress={() => setOffset(v => v - 1)}>
          <Symbol name="chevron_right" size={26}
            color={palette.ink}
            style={{ transform: [{ rotate: '180deg' }] }} />
        </Pressable>
        <Pressable onPress={() => setOffset(0)}>
          <Text style={{ color: palette.ink, ...body(14, 600) }}>
            {period === 'year' ? current.from.slice(0,4) : period === 'month'
              ? new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric' }).format(new Date(current.from + 'T12:00:00'))
              : dateLabel(current.from) + ' – ' + dateLabel(current.to)}
          </Text>
        </Pressable>
        <Pressable accessibilityRole="button" hitSlop={12} disabled={offset === 0} onPress={() => setOffset(v => Math.min(0, v + 1))}>
          <View style={{ opacity: offset === 0 ? 0.3 : 1 }}>
            <Symbol name="chevron_right" size={26} color={palette.ink} />
          </View>
        </Pressable>
      </View>

      </View>,

      <Animated.View
        key={queryKey}
        entering={FadeIn.duration(220).reduceMotion(ReduceMotion.System)}
        style={{ gap: 12 }}
      >
      <View style={{ ...card, gap: 10 }}>
        <Text style={{ color: palette.inkSoft }}>{net < 0
          ? (language === 'vi' ? 'Chi vượt thu' : 'Expenses over income') : t('report.net')}</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ ...mono(28, 600), color: palette.ink }}>
          {data ? money.full(Math.abs(net)) : '—'}
        </Text>
        {net >= 0 && savingsRate !== null && <Text style={{ color: palette.inkSoft }}>{t('report.savings')}{savingsRate}%</Text>}
        <DashedRule color="#E7DCC3" />
        {[
          { label: t('report.income'), amount: income, before: oldIncome, color: GREEN },
          { label: t('report.expense'), amount: expense, before: oldExpense, color: RED },
        ].map(({label, amount, before, color}, i) => (
          <View key={label} style={{gap: 6}}>
            {i > 0 ? <DashedRule color="#E7DCC3" /> : null}
            <View style={{flexDirection:'row', alignItems:'center', gap:8}}>
              <Text style={{color:palette.inkSoft}}>{label}</Text>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{flex:1,textAlign:'right',color:palette.ink,...body(17,650)}}>
                {data ? money.full(amount) : '—'}
              </Text>
            </View>
            <View style={{height:8,borderRadius:4,backgroundColor:'#EFF1F4'}}>
              <View style={{height:8,borderRadius:4,backgroundColor:color,width:volume ? `${100*amount/volume}%` : '0%'}} />
            </View>
            {before > 0 && <Text style={{color:palette.inkSoft,fontSize:12}}>{change(amount,before)}</Text>}
          </View>
        ))}
      </View>
      <PaperEdge color="#FFFDF6" />

      <View style={{ ...card, gap: 16 }}>
        <Text style={{ color: palette.ink, ...body(19, 700) }}>
          {t('report.categories')}
        </Text>
        <DashedRule color="#E7DCC3" />

        <View style={{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:12}}>
        {expense > 0 ? (
          <ReportDonut
            total={expense}
            label={t('report.expense')}
            formatted={money.short(expense)}
            slices={categories.map(([, amount], i) => ({
              amount,
              color: COLORS[i % COLORS.length]!,
            }))}
          />
        ) : (
          <Text style={{
            color: palette.inkSoft,
            textAlign: 'center',
            padding: 20,
          }}>
            {data === null
              ? t('report.loading')
              : t('report.noExpenses')}
          </Text>
        )}

        <View style={{flex:1,minWidth:126}}>
        {categories.map(([id, amount], i) => (
          <Pressable key={id} accessibilityRole="button"
            onPress={() => selectReportFilter({categoryId:id, from:current.from, to:current.to})}
            style={{paddingVertical:8,gap:3}}>
            <View style={{flexDirection:'row',alignItems:'center',gap:5}}>
              <View style={{width:9,height:9,borderRadius:5,backgroundColor:COLORS[i % COLORS.length]}} />
              <Text numberOfLines={1} style={{flex:1,color:palette.ink,...body(13,600)}}>
                {snap.categories.find(c=>c.id===id)?.name ?? t('report.other')}
              </Text>
              <Text style={{color:palette.inkSoft,fontSize:12}}>{expense ? Math.round(amount/expense*1000)/10 : 0}% ›</Text>
            </View>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{marginLeft:14,color:palette.inkSoft,fontSize:12}}>{money.full(amount)}</Text>
          </Pressable>
        ))}
        </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 28, marginTop: 4 }}>
          {[3, 1, 2, 1, 3, 2, 1, 2, 3, 1, 1, 2, 3, 2, 1, 3, 1, 2, 2, 1, 3, 1, 2, 3].map((w, i) => (
            <View key={i} style={{ width: w, height: 28 - (i % 3) * 4, backgroundColor: '#171717' }} />
          ))}
        </View>
      </View>
      <PaperEdge color="#FFFDF6" />
      </Animated.View>,
  ];

  return renderSections
    ? <>{renderSections(sections)}</>
    : <View style={{ gap: 12 }}>{sections}</View>;
}
