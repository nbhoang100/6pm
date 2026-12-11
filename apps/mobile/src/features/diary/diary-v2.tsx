import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Text, TextInput, View } from 'react-native';
import Animated, {
  FadeIn,
  ReduceMotion,
  SlideInLeft,
  SlideInRight,
  type AnimatedRef,
} from 'react-native-reanimated';

import type { SpendRow } from '@6pm/domain';

import { readSpendsBetween, useStoreQuery } from '../../data/diary-queries';
import { moveHomeMonth, setHomeMonth, useHomeMonth } from '../../data/home-month';
import { setHomeDark, useHomeDark } from '../../data/home-theme';
import { useMoney } from '../../data/money-provider';
import type { MoneyStore } from '../../data/money-store';
import { haptics } from '../../ui/haptics';
import { Symbol } from '../../ui/icons/symbol';
import { useDesignInsets } from '../../ui/layout/design-insets';
import { SystemBars } from '../../ui/layout/system-bars';
import { PressScale } from '../../ui/primitives/press-scale';
import { body } from '../../ui/type/fonts';
import { useI18n } from '../../i18n/i18n';
import { monthPill } from '../../i18n/month-labels';
import { useHomePageScroll } from '../home/home-scroll';
import { MonthPickerSheet } from '../plan/report-v2-sheets';
import { monthRange } from '../plan/report-v2-model';
import { isKeptExpense } from '../today/home-v2-model';
import { V2Cat, v2Pal, type V2Pal } from '../today/spendmate-v2-ui';
import {
  diaryDayLabel,
  diaryMoneyText,
  filterDiarySpends,
  groupDiarySpends,
  type DiaryPhotoSelection,
  type DiaryV2Filter,
} from './diary-v2-model';
import { DiarySpendRow } from './diary-v2-parts';
import { DiaryOverlay } from './diary-v2-sheets';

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
      scaleTo={0.86}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        width: 25,
        height: 26,
        borderRadius: 13,
        backgroundColor: pal.amberSoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ ...body(14.5, 700), color: pal.amberDeep, lineHeight: 17 }}>{text}</Text>
    </PressScale>
  );
}

export function DiaryV2({
  scrollRef,
  active = true,
}: {
  readonly scrollRef: AnimatedRef<Animated.ScrollView>;
  readonly active?: boolean;
}) {
  const { t, language } = useI18n();
  const snap = useMoney();
  const dark = useHomeDark();
  const pal = v2Pal(dark);
  const monthKey = useHomeMonth();
  const { bottom, insets } = useDesignInsets();
  const onScroll = useHomePageScroll('diary');
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [filter, setFilter] = useState<DiaryV2Filter>('chi');
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [monthDirection, setMonthDirection] = useState(0);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedSpendId, setSelectedSpendId] = useState<string | null>(null);
  const [photo, setPhoto] = useState<DiaryPhotoSelection | null>(null);
  const previousMonth = useRef(monthKey);

  useEffect(() => {
    if (previousMonth.current === monthKey) return;
    setMonthDirection(monthKey > previousMonth.current ? 1 : -1);
    previousMonth.current = monthKey;
    setSelectedDay(null);
    setSelectedSpendId(null);
    setPhoto(null);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [monthKey, scrollRef]);

  const { from, to } = monthRange(monthKey);
  const queryKey = `${from}:${to}`;
  const query = useCallback(
    async (store: MoneyStore) => ({
      queryKey,
      spends: await readSpendsBetween(store, from, to),
      photos: await store.db.getAllAsync<{ spend_id: string; name: string }>(
        `SELECT p.spend_id, p.name
         FROM spend_photos p
         JOIN spends s ON s.id = p.spend_id
         WHERE s.day BETWEEN ? AND ? AND s.status = 'kept' AND (s.direction IS NULL OR s.direction != 'in')
         ORDER BY p.spend_id, p.sort, p.name`,
        [from, to],
      ),
    }),
    [from, queryKey, to],
  );
  const result = useStoreQuery(query, undefined, active);
  const spends = useMemo(
    () => (result?.queryKey === queryKey ? result.spends : []),
    [queryKey, result],
  );
  const photosBySpend = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const spend of spends) {
      map.set(spend.id, spend.photo ? [spend.photo] : []);
    }
    if (result?.queryKey === queryKey) {
      for (const item of result.photos) {
        const names = map.get(item.spend_id);
        if (names && !names.includes(item.name)) names.push(item.name);
      }
    }
    return map;
  }, [queryKey, result, spends]);
  const categories = useMemo(
    () => new Map(snap.categories.map((category) => [category.id, category])),
    [snap.categories],
  );
  const visible = useMemo(
    () =>
      filterDiarySpends({
        spends,
        categories,
        photosBySpend,
        filter,
        query: search,
      }),
    [categories, filter, photosBySpend, search, spends],
  );
  const groups = useMemo(() => groupDiarySpends(visible), [visible]);
  const daySpends = useMemo(
    () =>
      selectedDay
        ? spends
            .filter((spend) => spend.day === selectedDay && isKeptExpense(spend))
            .sort((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id))
        : [],
    [selectedDay, spends],
  );
  const selectedSpend = spends.find((spend) => spend.id === selectedSpendId) ?? null;
  const headerHeight = insets.top + 157;
  const loading = result?.queryKey !== queryKey;

  const openSpend = (spend: SpendRow) => {
    haptics.tap();
    setSelectedSpendId(spend.id);
  };
  const resetFilters = () => {
    haptics.tick();
    setSearch('');
    setFilter('chi');
  };
  const chooseMonth = (next: string) => {
    haptics.tick();
    setHomeMonth(next);
    setMonthPickerOpen(false);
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
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          paddingTop: headerHeight + 2,
          paddingHorizontal: 18,
          paddingBottom: bottom(108),
        }}
      >
        <Animated.View
          key={monthKey}
          {...(monthDirection === 0
            ? {}
            : {
                entering: (monthDirection < 0 ? SlideInLeft : SlideInRight)
                  .duration(380)
                  .reduceMotion(ReduceMotion.System),
              })}
        >
          <Text
            style={{
              ...body(13, 600),
              color: pal.ink2,
              marginTop: 10,
              marginHorizontal: 2,
              marginBottom: 2,
            }}
          >
            {loading
              ? t('v2.diary.loading')
              : t('v2.diary.countTransactions', { count: visible.length })}
          </Text>
          {groups.map((group) => (
            <View key={group.day} style={{ marginTop: 16 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  gap: 10,
                  marginHorizontal: 2,
                  marginBottom: 8,
                }}
              >
                <Text style={{ ...body(14, 700), color: pal.ink2 }}>
                  {diaryDayLabel(group.day, language)}
                </Text>
                <Text numberOfLines={1} style={{ ...body(14.5, 800), color: pal.ink }}>
                  −{diaryMoneyText(group.total)}
                </Text>
              </View>
              <View
                style={{
                  backgroundColor: pal.surface,
                  borderWidth: 1,
                  borderColor: pal.line,
                  borderRadius: 24,
                  overflow: 'hidden',
                  boxShadow: '0 4px 16px rgba(120,80,10,.05)',
                }}
              >
                {group.spends.map((spend, index) => (
                  <DiarySpendRow
                    key={spend.id}
                    spend={spend}
                    category={categories.get(spend.categoryId)}
                    photo={photosBySpend.get(spend.id)?.[0]}
                    pal={pal}
                    dark={dark}
                    last={index === group.spends.length - 1}
                    onPress={() => openSpend(spend)}
                  />
                ))}
              </View>
              <PressScale
                scaleTo={0.97}
                accessibilityRole="button"
                accessibilityLabel={t('v2.diary.viewDay', {
                  day: diaryDayLabel(group.day, language),
                })}
                onPress={() => {
                  haptics.tap();
                  setSelectedDay(group.day);
                }}
                style={{ paddingTop: 11, paddingBottom: 2, alignItems: 'center' }}
              >
                <Text style={{ ...body(14, 700), color: pal.amberDeep }}>
                  {t('v2.diary.viewDayLink')}
                </Text>
              </PressScale>
            </View>
          ))}
          {!loading && visible.length === 0 ? (
            <Animated.View
              entering={FadeIn.duration(260).reduceMotion(ReduceMotion.System)}
              style={{
                alignItems: 'center',
                paddingTop: 44,
                paddingHorizontal: 24,
                paddingBottom: 20,
              }}
            >
              <V2Cat width={92} />
              <Text
                style={{
                  ...body(16, 800),
                  color: pal.ink,
                  textAlign: 'center',
                  marginTop: 14,
                  marginBottom: 5,
                }}
              >
                {t('v2.diary.noResults')}
              </Text>
              <Text
                style={{
                  ...body(13, 500),
                  color: pal.ink2,
                  textAlign: 'center',
                  lineHeight: 20,
                }}
              >
                {t('v2.diary.noResultsHint')}
              </Text>
              <PressScale
                scaleTo={0.95}
                accessibilityRole="button"
                onPress={resetFilters}
                style={{
                  marginTop: 16,
                  borderWidth: 1.5,
                  borderColor: pal.amber,
                  backgroundColor: pal.amberSoft,
                  borderRadius: 999,
                  paddingHorizontal: 20,
                  paddingVertical: 10,
                }}
              >
                <Text style={{ ...body(14, 800), color: pal.amberDeep }}>
                  {t('v2.diary.clearFilters')}
                </Text>
              </PressScale>
            </Animated.View>
          ) : null}
        </Animated.View>
      </Animated.ScrollView>

      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: headerHeight,
          paddingTop: insets.top + 6,
          paddingHorizontal: 18,
          paddingBottom: 10,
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
              letterSpacing: -0.3,
              lineHeight: 25,
              color: pal.ink,
              flex: 1,
            }}
          >
            {t('v2.diary.title')}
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
              borderWidth: 1.5,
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
              borderWidth: 1.5,
              borderColor: pal.line,
              backgroundColor: pal.surface,
              flexDirection: 'row',
              alignItems: 'center',
              padding: 2,
              gap: 1,
              boxShadow: '0 2px 8px rgba(90,55,0,.06)',
            }}
          >
            <MonthArrow
              label={t('v2.common.prevMonth')}
              text="‹"
              pal={pal}
              onPress={() => {
                haptics.tick();
                moveHomeMonth(-1);
              }}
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
              onPress={() => {
                haptics.tick();
                moveHomeMonth(1);
              }}
            />
          </View>
        </View>

        <View
          style={{
            height: 48,
            marginTop: 12,
            paddingLeft: 15,
            paddingRight: 8,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 9,
            backgroundColor: pal.surface,
            borderWidth: 1.5,
            borderColor: searchFocused ? pal.amber : pal.line,
            borderRadius: 16,
            boxShadow: '0 4px 16px rgba(120,80,10,.05)',
          }}
        >
          <Symbol name="search" size={19} color={pal.ink3} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            placeholder={t('v2.diary.searchPlaceholder')}
            placeholderTextColor={pal.ink3}
            accessibilityLabel={t('v2.diary.searchA11y')}
            autoCorrect={false}
            returnKeyType="search"
            style={{
              flex: 1,
              minWidth: 0,
              height: 48,
              padding: 0,
              color: pal.ink,
              fontSize: 16,
              fontWeight: '500',
            }}
          />
          {search.length > 0 ? (
            <PressScale
              scaleTo={0.88}
              accessibilityRole="button"
              accessibilityLabel={t('v2.diary.clearSearch')}
              onPress={() => setSearch('')}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: pal.surface2,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Symbol name="close" size={14} color={pal.ink2} />
            </PressScale>
          ) : null}
        </View>

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          {(
            [
              ['chi', t('v2.diary.filterSpent')],
              ['photo', t('v2.diary.filterPhoto')],
            ] as const
          ).map(([value, label]) => {
            const selected = filter === value;
            return (
              <PressScale
                key={value}
                scaleTo={0.94}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => {
                  haptics.tick();
                  setFilter(value);
                }}
                style={{
                  flex: 1,
                  height: 38,
                  borderRadius: 999,
                  borderWidth: 1.5,
                  borderColor: selected ? 'transparent' : pal.line,
                  backgroundColor: selected ? undefined : pal.surface,
                  experimental_backgroundImage: selected ? pal.gradient : undefined,
                  boxShadow: selected ? '0 10px 22px rgba(185,110,4,.3)' : 'none',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 7,
                  paddingHorizontal: 6,
                }}
              >
                {value === 'chi' ? (
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: selected ? '#FFFFFF' : pal.red,
                    }}
                  />
                ) : null}
                <Text
                  numberOfLines={1}
                  style={{ ...body(14, 700), color: selected ? '#FFFFFF' : pal.ink }}
                >
                  {label}
                </Text>
              </PressScale>
            );
          })}
        </View>
      </View>

      <DiaryOverlay
        day={selectedDay}
        daySpends={daySpends}
        spend={selectedSpend}
        photo={photo}
        pal={pal}
        dark={dark}
        categories={categories}
        photosBySpend={photosBySpend}
        onCloseDay={() => setSelectedDay(null)}
        onCloseSpend={() => setSelectedSpendId(null)}
        onClosePhoto={() => setPhoto(null)}
        onOpenSpend={openSpend}
        onOpenPhoto={(selection) => {
          haptics.tap();
          setPhoto(selection);
        }}
      />
      <Modal
        transparent
        visible={monthPickerOpen}
        animationType="none"
        statusBarTranslucent
        onRequestClose={() => setMonthPickerOpen(false)}
      >
        <View style={{ flex: 1 }}>
          <MonthPickerSheet
            pal={pal}
            dark={dark}
            monthKey={monthKey}
            currentMonth={snap.today.slice(0, 7)}
            bottomPadding={bottom(16)}
            onClose={() => setMonthPickerOpen(false)}
            onSelect={chooseMonth}
          />
        </View>
      </Modal>
    </View>
  );
}
