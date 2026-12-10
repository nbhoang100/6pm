import { selectReportFilter, useReportFilter } from '../today/diary-request';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import Animated, {
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  type AnimatedRef,
} from 'react-native-reanimated';
import { localeOf } from '@6pm/i18n';
import { body } from '../../ui/type/fonts';
import { Symbol } from '../../ui/icons/symbol';
import { haptics } from '../../ui/haptics';
import { useHeaderMeasure, type HeaderShape } from '../home/header-measure';
import { useHomeScroll } from '../home/home-scroll';

import { readSpendsBetween, useStoreQuery } from '../../data/diary-queries';
import { useMoney, useMoneyActions } from '../../data/money-provider';
import type { MoneyStore } from '../../data/money-store';
import { workOf } from '../../data/work-money';
import { WorkFilter, WorkDiary } from '../work/work-diary';
import { useWorkDiaryRequest } from '../work/work-diary-request';
import { useI18n } from '../../i18n/i18n';
import { useMoneyFormat } from '../../money/use-money-format';
import { useDesignInsets } from '../../ui/layout/design-insets';
import { useTheme } from '../../ui/theme/theme';
import { useOfferUndo } from '../../ui/undo/undo-host';
import { useRunAction } from '../companion/use-run-action';
import { useHomePageScroll } from '../home/home-scroll';
import { useScreenActive } from '../../ui/sky/screen-activity';
import { useHomePageShown } from '../home/home-page';
import { SpendRow } from '../today/spend-row';
import { useSpendLabels } from '../today/use-spend-rows';
import { toRowViews } from '../today/today-view';
import { PaperEdge } from '../../ui/paper-edge';

type Filter = 'all' | 'in' | 'out' | 'photo';

const FILTERS = ['all', 'in', 'out', 'photo'] as const;

const HEADER: HeaderShape = {
  parents: { title: 'block' },
  texts: ['title'],
  title: 'title',
  padRight: 0,
};

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/đ/g, 'd')
    .trim();
}

/** The empty diary's receipt illustration: a pale circle, a torn paper slip, a blue plus. */
function EmptyDiaryIllustration() {
  return (
    <View
      style={{
        width: 104,
        height: 104,
        borderRadius: 52,
        backgroundColor: '#FBEED3',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View style={{ width: 46 }}>
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderWidth: 2,
            borderColor: '#DCC493',
            borderRadius: 4,
            paddingVertical: 8,
            paddingHorizontal: 7,
            gap: 5,
          }}
        >
          <View style={{ height: 3, borderRadius: 2, backgroundColor: '#D8C491' }} />
          <View style={{ height: 3, borderRadius: 2, backgroundColor: '#D8C491' }} />
          <View
            style={{ height: 3, borderRadius: 2, backgroundColor: '#D8C491', width: '70%' }}
          />
        </View>
        <PaperEdge color="#FFFFFF" height={5} step={7} radius={2} shadow={false} />
      </View>
      <View
        style={{
          position: 'absolute',
          right: 16,
          bottom: 14,
          width: 26,
          height: 26,
          borderRadius: 13,
          backgroundColor: '#0A6CFF',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 2,
          borderColor: '#FBEED3',
        }}
      >
        <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '700', lineHeight: 18 }}>
          +
        </Text>
      </View>
    </View>
  );
}

export function DiaryPage({ scrollRef }: {
  readonly scrollRef: AnimatedRef<Animated.ScrollView>;
}) {
  const router = useRouter();
  const { palette } = useTheme();
  const { t, language } = useI18n();
  const { top, bottom } = useDesignInsets();
  const money = useMoneyFormat();
  const snap = useMoney();
  const actions = useMoneyActions();
  const run = useRunAction();
  const offerUndo = useOfferUndo();
  const labels = useSpendLabels();
  const onScroll = useHomePageScroll('diary');
  const shown = useHomePageShown();


  const workEnabled = workOf(snap) !== null;
  const [work, setWork] = useState(false);
  const workRequest = useWorkDiaryRequest();
  const showWork = workEnabled && work;

  useEffect(() => {
    if (workEnabled && workRequest > 0) setWork(true);
  }, [workEnabled, workRequest]);

  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [limit, setLimit] = useState(60);
  const report = useReportFilter();
  useEffect(() => {
    if (!report) return;
    setWork(false);
    setSearch('');
    setFilter('out');
    setLimit(60);
    scrollRef.current?.scrollTo({y:0,animated:false});
  }, [report, scrollRef]);
  const measure = useHeaderMeasure('diary', HEADER);
  const { pageY } = useHomeScroll();
  const y = pageY[2];

  const titleMotion = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, 1 - y.value / 70)),
    transform: [{
      translateY: Math.min(Math.max(0, y.value), 80) * 0.3,
    }],
  }));

  const read = useCallback(
    (store: MoneyStore) =>
      readSpendsBetween(store, report?.from ?? '1900-01-01', report?.to ?? snap.today),
    [snap.today, report],
  );

  const active = useScreenActive();
  const data = useStoreQuery(read, undefined, active);
  const query = normalize(search);
  const numericQuery = query.replace(/[.,\s]/g, '');

  const categoryNames = useMemo(
    () => new Map(snap.categories.map(c => [c.id, c.name])),
    [snap.categories],
  );

  const allRows = useMemo(
    () => [...(data ?? [])]
      .filter(s =>
        s.status === 'kept' ||
        s.status === 'caught' ||
        s.status === 'pending' ||
        s.status === 'skipped')
      .sort((a, b) =>
        b.day.localeCompare(a.day) ||
        b.at.localeCompare(a.at)),
    [data],
  );

  const rows = allRows
    .filter(s => !report || (s.status === 'kept' && s.direction !== 'in' &&
      s.categoryId === report.categoryId && s.day >= report.from && s.day <= report.to))
    .filter(s =>
      filter === 'all' ||
      (filter === 'photo' && Boolean(s.photo)) ||
      (filter === 'in' && s.direction === 'in') ||
      (filter === 'out' && s.direction !== 'in'))
    .filter(s => {
      if (!query) return true;

      const content = normalize([
        s.merchant,
        s.note,
        categoryNames.get(s.categoryId),
        money.full(s.amount),
      ].filter(Boolean).join(' '));

      return content.includes(query) ||
        (/^\d+$/.test(numericQuery) &&
          money.full(s.amount)
            .replace(/[^\d]/g, '')
            .includes(numericQuery));
    });

  const visible = rows.slice(0, limit);
  const grouped = new Map<string, typeof visible>();

  for (const spend of visible) {
    const group = grouped.get(spend.day);
    if (group) group.push(spend);
    else grouped.set(spend.day, [spend]);
  }

  const totals = new Map<string, { income: number; expense: number }>();

  for (const s of rows) {
    if (s.status !== 'kept') continue;

    const total = totals.get(s.day) ?? {
      income: 0,
      expense: 0,
    };

    if (s.direction === 'in') {
      total.income += Math.abs(s.amount);
    } else {
      total.expense += Math.abs(s.amount);
    }

    totals.set(s.day, total);
  }

  const open = (id: string) => {
    router.push(`/spend/${id}`);
  };

  const confirm = (id: string) => {
    void run(() => actions.setStatus(id, 'kept'));
  };

  const remove = (id: string) => {
    const name = allRows.find(s => s.id === id)?.merchant ?? '';

    void run(() => actions.setStatus(id, 'deleted'))
      .then(saved => {
        if (!saved) return;

        offerUndo(
          t('undo.deleted', { name }),
          t('undo.action'),
          () => void run(() => actions.undo(id)),
        );
      });
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#FAF5EC' }}>
      <View pointerEvents="none" style={{
        height: Math.max(0, top(62)),
        backgroundColor: palette.st[0],
      }} />
    <Animated.ScrollView
      ref={scrollRef}
      stickyHeaderIndices={showWork ? [] : [workEnabled ? 2 : 1]}
      onScroll={onScroll}
      scrollEventThrottle={16}
      scrollsToTop={shown}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentInsetAdjustmentBehavior="never"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingTop: 6,
        paddingHorizontal: 16,
        paddingBottom: bottom(124),
        gap: 16,
      }}
    >
      <Animated.View
        onLayout={measure.layout('block')}
        style={titleMotion}
      >
        <Text
          accessibilityRole="header"
          onLayout={measure.layout('title')}
          onTextLayout={measure.lines('title')}
          style={{ ...body(32, 700), color: palette.ink }}
        >
          {t('tabs.diary')}
        </Text>
      </Animated.View>

      {workEnabled ? (
        <WorkFilter work={showWork} onChange={setWork} />
      ) : null}

      {showWork ? <View /> : (
      <View style={{
        gap: 12,
        backgroundColor: '#FAF5EC',
        paddingTop: 6,
        paddingBottom: 10,
        flexShrink: 0,
      }}>

      {report && (
        <Pressable accessibilityRole="button" onPress={() => {
          selectReportFilter(null);
          setFilter('all');
          setLimit(60);
        }} style={{backgroundColor:'#EDF5FF',padding:10,borderRadius:12}}>
          <Text style={{color:'#096AD4'}}>{categoryNames.get(report.categoryId) ?? t('report.other')} · {report.from} – {report.to}  ×</Text>
        </Pressable>
      )}
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFDF6',
        borderWidth: 1.5,
        borderColor: searchFocused ? '#0A6CFF' : '#D5C9AB',
        borderRadius: 15,
        paddingHorizontal: 14,
        minHeight: 50,
        flexShrink: 0,
        gap: 8,
        shadowColor: searchFocused ? '#0A6CFF' : '#000000',
        shadowOpacity: searchFocused ? 0.16 : 0.06,
        shadowRadius: searchFocused ? 8 : 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
      }}>
        <Symbol
          name="search"
          size={20}
          color="#8A8F98"
        />

        <TextInput
          value={search}
          onChangeText={value => {
            setSearch(value);
            setLimit(60);
          }}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
          placeholder={t('diary.list.search')}
          placeholderTextColor="#A89D85"
          autoCorrect={false}
          returnKeyType="search"
          style={{
            flex: 1,
            minHeight: 50,
            color: palette.ink,
            fontSize: 16,
          }}
        />

        {search.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('diary.list.clear')}
            hitSlop={10}
            onPress={() => {
              setSearch('');
              setLimit(60);
            }}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: '#EFE8D5',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Symbol
              name="close"
              size={16}
              color="#6F675A"
            />
          </Pressable>
        ) : null}
      </View>

      <View style={{
        flexDirection: 'row',
        gap: 8,
        flexShrink: 0,
      }}>
        {FILTERS.map((item, i) => {
          const active = filter === item;
          return (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (filter !== item) haptics.tap();
                if (report && (item === 'all' || item === 'in')) selectReportFilter(null);
                setFilter(item);
                setLimit(60);
              }}
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                height: 44,
                paddingHorizontal: 8,
                borderRadius: 999,
                borderWidth: 1.5,
                borderColor: active ? '#1C1C1E' : '#E3DCCB',
                backgroundColor: active ? '#1C1C1E' : '#FFFDF6',
              }}
            >
              {item === 'in' ? (
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#1FA055' }} />
              ) : null}
              {item === 'out' ? (
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#E5484D' }} />
              ) : null}
              <Text numberOfLines={1} style={{
                color: active ? '#FFFFFF' : '#4C463C',
                ...body(15, 600),
              }}>
                {[
                  t('diary.list.all'),
                  t('diary.list.in'),
                  t('diary.list.out'),
                  language === 'vi' ? 'Có ảnh' : 'With photos',
                ][i]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      </View>
      )}

      {showWork ? <WorkDiary /> : (
      <Animated.View
        key={filter}
        entering={FadeIn.duration(220).reduceMotion(ReduceMotion.System)}
        style={{ gap: 16 }}
      >
      {data != null ? (
        <Text style={{
          ...body(15),
          color: '#7D7462',
          paddingHorizontal: 4,
        }}>
          {t('diary.list.count', { count: rows.length })}
        </Text>
      ) : null}

      {[...grouped.entries()].map(([day, dayRows]) => {
        const views = toRowViews(dayRows, snap.categories, labels);
        const total = totals.get(day) ?? {
          income: 0,
          expense: 0,
        };

        const dateLabel = new Intl.DateTimeFormat(
          localeOf(language),
          {
            weekday: 'long',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
          },
        ).format(new Date(`${day}T12:00:00`));

        return (
          <View key={day} style={{
            gap: 10,
          }}>
            <View style={{flexDirection:'row',alignItems:'center',gap:6}}>
              <Text style={{flex:1,color:palette.inkSoft,...body(13,600)}}>
                {day === snap.today ? t('diary.list.today') : dateLabel}
              </Text>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{maxWidth:'52%',color:palette.ink,...body(14,600)}}>
                {total.income > total.expense ? '+' : ''}{money.full(total.income-total.expense)}
              </Text>
            </View>
            <View style={{
              backgroundColor: '#FFFDF6',
              borderRadius: 14,
              overflow: 'hidden',
            }}>
              {views.map((row, index) => (
                <SpendRow
                  key={row.id}
                  row={row}
                  diaryDirection={dayRows[index]?.direction === 'in' ? 'in' : 'out'}
                  confirmLabel={t('today.row.confirm')}
                  deleteLabel={t('today.row.delete')}
                  editLabel={t('details.edit')}
                  photoLabel={t('photo.kept')}
                  onConfirm={confirm}
                  onDelete={remove}
                  onOpen={open}
                />
              ))}
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({
                pathname: '/day',
                params: { day },
              })}
              style={({ pressed }) => ({
                borderTopWidth: 1,
                borderTopColor: '#E5E5EA',
                paddingTop: 12,
                paddingBottom: 3,
                alignItems: 'center',
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Text style={{
                color: '#007AFF',
                ...body(13, 600),
              }}>
                {t('diary.list.viewDay')} ›
              </Text>
            </Pressable>
          </View>
        );
      })}

      {rows.length === 0 ? (
        data == null ? (
          <View style={{
            alignItems: 'center',
            paddingVertical: 26,
            paddingHorizontal: 10,
          }}>
            <Text style={{
              color: palette.inkSoft,
              textAlign: 'center',
            }}>
              {t('diary.list.loading')}
            </Text>
          </View>
        ) : search || allRows.length > 0 ? (
          <View style={{
            alignItems: 'center',
            paddingVertical: 26,
            paddingHorizontal: 10,
          }}>
            <Text style={{
              color: palette.inkSoft,
              textAlign: 'center',
            }}>
              {t('diary.list.noMatch')}
            </Text>
          </View>
        ) : (
          <View style={{
            alignItems: 'center',
            paddingTop: 26,
            paddingHorizontal: 10,
            paddingBottom: 8,
            gap: 12,
          }}>
            <EmptyDiaryIllustration />
            <Text style={{
              ...body(19, 700),
              color: palette.ink,
              textAlign: 'center',
            }}>
              {language === 'vi' ? 'Chưa có giao dịch nào' : 'No transactions yet'}
            </Text>
            <Text style={{
              ...body(15),
              color: '#7D7462',
              textAlign: 'center',
              maxWidth: 200,
            }}>
              {language === 'vi'
                ? 'Ghi lại khoản thu chi đầu tiên để bắt đầu theo dõi chi tiêu nhé.'
                : 'Record your first income or expense to start tracking your spending.'}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/quick-add')}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                backgroundColor: '#14161A',
                borderRadius: 999,
                paddingVertical: 13,
                paddingHorizontal: 22,
                minHeight: 50,
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <Symbol name="add" size={18} color="#FFFFFF" />
              <Text style={{ ...body(16, 700), color: '#FFFFFF' }}>
                {language === 'vi' ? 'Thêm giao dịch đầu tiên' : 'Add your first transaction'}
              </Text>
            </Pressable>
          </View>
        )
      ) : null}

      {rows.length > limit ? (
        <Pressable
          onPress={() => setLimit(v => v + 60)}
          style={{
            padding: 16,
            alignItems: 'center',
            borderRadius: 18,
            backgroundColor: palette.cell,
          }}
        >
          <Text style={{
            color: palette.ink,
            fontWeight: '600',
          }}>
            {t('diary.list.more')}
          </Text>
        </Pressable>
      ) : null}

      </Animated.View>
      )}
    </Animated.ScrollView>
    </View>
  );
}
