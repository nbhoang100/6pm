import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  Easing,
  ReduceMotion,
  interpolate,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import {
  ANALYSIS_DEFAULT_T1,
  ANALYSIS_DEFAULT_T2,
  analysisLevel,
  useAnalysisSettings,
} from '../../data/analysis-settings';
import { readSpendsBetween, useStoreQuery } from '../../data/diary-queries';
import { photoUri } from '../../data/device-photo-files';
import { homeMonthOf, setHomeMonth, useHomeMonth } from '../../data/home-month';
import { setHomeDark, useHomeDark } from '../../data/home-theme';
import { useMoney } from '../../data/money-provider';
import type { MoneyStore } from '../../data/money-store';
import { useI18n } from '../../i18n/i18n';
import { monthAbbrev, monthName, monthPill, weekdayHeaderLabels } from '../../i18n/month-labels';
import { haptics } from '../../ui/haptics';
import { Symbol } from '../../ui/icons/symbol';
import { useDesignInsets } from '../../ui/layout/design-insets';
import { SystemBars } from '../../ui/layout/system-bars';
import { PressScale } from '../../ui/primitives/press-scale';
import { useScreenActive } from '../../ui/sky/screen-activity';
import { useToast } from '../../ui/toast/toast-host';
import { body } from '../../ui/type/fonts';
import {
  CameraOff,
  dropWaitingPhoto,
  photoInto,
  waitingPhotoUri,
  type PhotoSource,
} from '../details/photo-sources';
import { dayKeyOf } from './add-expense-v2';
import { DayDetail } from './day-detail-v2';
import { HomeFabMenu, type FabMenuItem } from './home-fab-menu';
import {
  displayCategoryName,
  isExpense,
  isKeptExpense,
  monthExpenseTotal,
  shortDayTotal,
  shortTotalChip,
  spendTitle,
} from './home-v2-model';
import {
  categoryIconName,
  HeartBurst,
  V2Cat,
  V2Slogan,
  v2Pal,
  type V2Pal,
} from './spendmate-v2-ui';

const pad = (value: number) => String(value).padStart(2, '0');
/** The big cat card open (cat 128 pt + the card's padding) and folded to the mini bar. */
const HERO_OPEN_HEIGHT = 178;
const HERO_MIN_HEIGHT = 54;
const dateOfDay = (day: string) => new Date(`${day}T12:00:00`);
const moneyText = (amount: number) => `${Math.abs(amount).toLocaleString('vi-VN')}đ`;
const timeText = (iso: string) => {
  const date = new Date(iso);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

interface DayTotal {
  total: number;
  photos: string[];
  photoCount: number;
}

function SectionHeading({
  pal,
  title,
  chip,
}: {
  pal: V2Pal;
  title: string;
  chip?: string | undefined;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 2,
        marginTop: 10,
        marginBottom: -2,
      }}
    >
      <Text style={{ ...body(13.5, 800), letterSpacing: 0.8, color: pal.ink, flex: 1 }}>
        {title}
      </Text>
      {chip ? (
        <View
          style={{
            backgroundColor: pal.amberSoft,
            borderWidth: 1,
            borderColor: pal.line,
            borderRadius: 999,
            paddingHorizontal: 11,
            paddingVertical: 5,
          }}
        >
          <Text style={{ ...body(11.5, 800), color: pal.amberDeep }}>{chip}</Text>
        </View>
      ) : null}
    </View>
  );
}

export function HomeV2() {
  const { t, language } = useI18n();
  const router = useRouter();
  const snap = useMoney();
  const toast = useToast();
  const active = useScreenActive();
  const dark = useHomeDark();
  const pal = v2Pal(dark);
  const { bottom, insets } = useDesignInsets();
  const { width: windowWidth } = useWindowDimensions();
  // The month is shared state (item 3's Reports reads the same one); the anchor date the
  // calendar math below uses is derived from its YYYY-MM key.
  const monthKey = useHomeMonth();
  const anchor = new Date(Number(monthKey.slice(0, 4)), Number(monthKey.slice(5, 7)) - 1, 1, 12);
  const setAnchor = (date: Date) => {
    const key = homeMonthOf(date);
    if (key !== null) setHomeMonth(key);
  };
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(anchor.getFullYear());
  const [burstKey, setBurstKey] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const picking = useRef(false);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });
  // The sketch folds the top stack over ~162 pt of scroll: the header row shrinks away,
  // the big card folds from its open height to the mini bar, and the two never read at
  // once — the big card is gone by p≈0.42 while the mini bar only starts in at p≈0.48,
  // so the slogan is never read twice and nothing ghosts over the calendar.
  const [rowH, setRowH] = useState(40);
  const heroWrapStyle = useAnimatedStyle(() => ({
    height: interpolate(scrollY.value, [0, 162], [HERO_OPEN_HEIGHT, HERO_MIN_HEIGHT], 'clamp'),
  }));
  const heroCardStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, 64], [1, 0], 'clamp'),
    transform: [
      { translateY: interpolate(scrollY.value, [0, 162], [0, -178], 'clamp') },
      { scale: interpolate(scrollY.value, [0, 162], [1, 0.97], 'clamp') },
    ],
  }));
  const headerRowStyle = useAnimatedStyle(() => ({
    height: interpolate(scrollY.value, [0, 162], [rowH, 0], 'clamp'),
    opacity: interpolate(scrollY.value, [0, 88], [1, 0], 'clamp'),
    transform: [{ translateY: interpolate(scrollY.value, [0, 162], [0, -8], 'clamp') }],
  }));
  const collapsedStyle = useAnimatedStyle(() => {
    const progress = interpolate(scrollY.value, [70, 110], [0, 1], 'clamp');
    const eased = Easing.out(Easing.cubic)(progress);
    return {
      opacity: eased,
      transform: [
        { translateY: interpolate(eased, [0, 1], [10, 0]) },
        { scale: interpolate(eased, [0, 1], [0.96, 1]) },
      ],
    };
  });
  // The + turns into × while its menu is open, on the sketch's curve.
  const fabSpin = useSharedValue(0);
  useEffect(() => {
    fabSpin.value = withTiming(menuOpen ? 1 : 0, {
      duration: 340,
      easing: Easing.bezier(0.34, 1.3, 0.4, 1),
      reduceMotion: ReduceMotion.System,
    });
  }, [fabSpin, menuOpen]);
  const fabIconStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${fabSpin.value * 45}deg` }],
  }));
  const fabOpenStyle = useAnimatedStyle(() => ({ opacity: fabSpin.value }));

  const leading = (anchor.getDay() + 6) % 7;
  const monthDays = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate();
  const weeks = Math.ceil((leading + monthDays) / 7);
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1 - leading, 12);
  const last = new Date(first);
  last.setDate(first.getDate() + weeks * 7 - 1);
  const from = dayKeyOf(first);
  const to = dayKeyOf(last);
  const rangeKey = `${from}:${to}`;
  const gridHeight = weeks * 56 + (weeks - 1) * 6;

  const query = useCallback(
    async (store: MoneyStore) => ({
      rangeKey,
      spends: await readSpendsBetween(store, from, to),
      photos: await store.db.getAllAsync<{ spend_id: string; name: string }>(
        `SELECT p.spend_id, p.name FROM spend_photos p
         JOIN spends s ON s.id = p.spend_id
         WHERE s.day BETWEEN ? AND ? AND s.status = 'kept'
         ORDER BY p.sort, p.name`,
        [from, to],
      ),
    }),
    [from, rangeKey, to],
  );
  const result = useStoreQuery(query, undefined, active);
  const spends = useMemo(
    () => (result?.rangeKey === rangeKey ? result.spends : []),
    [rangeKey, result],
  );

  const photosBySpend = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const spend of spends) {
      map.set(spend.id, spend.photo ? [spend.photo] : []);
    }
    if (result?.rangeKey === rangeKey) {
      for (const photo of result.photos) {
        const names = map.get(photo.spend_id);
        if (names && !names.includes(photo.name)) names.push(photo.name);
      }
    }
    return map;
  }, [rangeKey, result, spends]);

  const dayTotals = useMemo(() => {
    const map = new Map<string, DayTotal>();
    for (const spend of spends) {
      if (!isKeptExpense(spend)) continue;
      const row = map.get(spend.day) ?? { total: 0, photos: [], photoCount: 0 };
      row.total += Math.abs(spend.amount);
      for (const name of photosBySpend.get(spend.id) ?? []) {
        row.photoCount += 1;
        if (row.photos.length < 3 && !row.photos.includes(name)) row.photos.push(name);
      }
      map.set(spend.day, row);
    }
    return map;
  }, [photosBySpend, spends]);

  const monthTotal = monthExpenseTotal(spends, monthKey);
  // The analysis card reads today's spend, not the month's: its sentence follows the
  // thresholds and wording from Settings > Phân tích chi tiêu (defaults 500.000đ /
  // 1.000.000đ with Boss's three sentences), never a level picker on this screen.
  const todayTotal = dayTotals.get(snap.today)?.total ?? 0;
  const analysisSettings = useAnalysisSettings();
  const analysisT1 = analysisSettings?.t1 ?? ANALYSIS_DEFAULT_T1;
  const analysisT2 = analysisSettings?.t2 ?? ANALYSIS_DEFAULT_T2;
  const analysisTier = analysisLevel(todayTotal, analysisT1, analysisT2);
  const analysisSentence =
    analysisSettings !== null
      ? ([analysisSettings.s1, analysisSettings.s2, analysisSettings.s3][analysisTier - 1] ?? '')
      : analysisTier === 1
        ? t('v2.analysis.sentence1')
        : analysisTier === 2
          ? t('v2.analysis.sentence2')
          : t('v2.analysis.sentence3');
  const analysisColor =
    analysisTier === 3 ? '#d33a3f' : analysisTier === 2 ? pal.amberDeep : pal.ink;
  const monthPhotoCount = useMemo(
    () =>
      spends.filter(
        (spend) => isKeptExpense(spend) && spend.day.startsWith(monthKey) && spend.photo,
      ).length,
    [monthKey, spends],
  );
  const recent = useMemo(
    () =>
      spends
        .filter((spend) => isKeptExpense(spend) && spend.day.startsWith(monthKey))
        .sort((a, b) => b.at.localeCompare(a.at))
        .slice(0, 20),
    [monthKey, spends],
  );
  const categories = useMemo(
    () => new Map(snap.categories.map((category) => [category.id, category])),
    [snap.categories],
  );
  const selectedSpends = useMemo(
    () =>
      selectedDay
        ? spends
            .filter((spend) => spend.day === selectedDay && isKeptExpense(spend))
            .sort((a, b) => a.at.localeCompare(b.at))
        : [],
    [selectedDay, spends],
  );

  const headerHeight = insets.top + 62;
  const name = snap.plan?.displayName?.trim();
  const subtitle = name
    ? t('v2.today.subtitleNamed', { name })
    : t('v2.today.subtitleMonth', { month: anchor.getMonth() + 1 });
  const monthLabel = monthPill(monthKey, language);

  const moveMonth = (by: number) => {
    haptics.tick();
    setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() + by, 1, 12));
  };

  const openAdd = (day: string, waitingPhoto?: string) => {
    const target = dateOfDay(day);
    setAnchor(new Date(target.getFullYear(), target.getMonth(), 1, 12));
    setMenuOpen(false);
    setSelectedDay(null);
    router.push({
      pathname: '/quick-add',
      params: {
        v2: '1',
        face: 'out',
        day,
        ...(waitingPhoto ? { waitingPhoto } : {}),
      },
    });
  };

  const pickAndAdd = async (source: PhotoSource, day: string) => {
    if (picking.current) return;
    picking.current = true;
    setMenuOpen(false);
    const uri = waitingPhotoUri();
    try {
      const got = await photoInto(source, uri);
      if (!got) {
        dropWaitingPhoto(uri);
        return;
      }
      openAdd(day, uri);
    } catch (error) {
      dropWaitingPhoto(uri);
      toast(error instanceof CameraOff ? t('v2.today.cameraOff') : t('v2.today.photoFailed'), 4200);
    } finally {
      picking.current = false;
    }
  };

  // The four options in sketch order, each in its pastel badge from the sketch.
  const menuItems: readonly FabMenuItem[] = [
    {
      key: 'qr',
      label: t('v2.today.menuQr'),
      icon: 'qr_code_scanner',
      bg: dark ? '#38300F' : '#FBF0C8',
      fg: dark ? '#E8C95A' : '#9A7200',
      border: dark ? '#55491A' : '#F0DFA8',
      onPress: () => {
        setMenuOpen(false);
        router.push('/scan');
      },
    },
    {
      key: 'camera',
      label: t('v2.today.menuCamera'),
      icon: 'photo_camera',
      bg: dark ? '#1B2E40' : '#DDEBF7',
      fg: dark ? '#8FC3E8' : '#2F6FA3',
      border: dark ? '#2A465E' : '#C4DDF0',
      onPress: () => void pickAndAdd('camera', snap.today),
    },
    {
      key: 'photos',
      label: t('v2.today.menuPhotos'),
      icon: 'photo_library',
      bg: dark ? '#2B2140' : '#E9E2F7',
      fg: dark ? '#C0AEE8' : '#6D4FA1',
      border: dark ? '#42335E' : '#D8CBF0',
      onPress: () => void pickAndAdd('photos', snap.today),
    },
    {
      key: 'add',
      label: t('v2.today.menuAdd'),
      icon: 'edit',
      bg: dark ? '#3D2712' : '#FDE8D7',
      fg: dark ? '#F2A65A' : '#C75B12',
      border: dark ? '#5A3A1C' : '#F6D3B4',
      onPress: () => openAdd(snap.today),
    },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: pal.bg }}>
      <SystemBars dark={dark} />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: headerHeight + 8,
          paddingHorizontal: 18,
          paddingBottom: bottom(106),
          gap: 12,
          flexGrow: 1,
        }}
        onScrollBeginDrag={() => setMenuOpen(false)}
      >
        <Animated.View
          pointerEvents={collapsed ? 'none' : 'auto'}
          style={[{ overflow: 'hidden', position: 'relative', zIndex: 2 }, heroWrapStyle]}
        >
          <Animated.View style={heroCardStyle}>
            <PressScale
              scaleTo={0.99}
              accessibilityRole="button"
              accessibilityLabel={t('v2.common.catLabel')}
              onPress={() => {
                haptics.tap();
                setBurstKey((value) => value + 1);
              }}
              style={{
                minHeight: 166,
                borderRadius: 28,
                borderWidth: 1,
                borderColor: pal.line,
                overflow: 'hidden',
                flexDirection: 'row',
                alignItems: 'center',
                paddingTop: 16,
                paddingBottom: 14,
                paddingHorizontal: 18,
                experimental_backgroundImage: pal.gradient,
                boxShadow: dark ? '0 18px 40px rgba(0,0,0,.45)' : '0 18px 40px rgba(120,80,10,.18)',
              }}
            >
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  width: 150,
                  height: 150,
                  borderRadius: 75,
                  left: -58,
                  top: -62,
                  backgroundColor: dark ? 'rgba(246,189,96,.10)' : 'rgba(255,255,255,.48)',
                }}
              />
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  width: 118,
                  height: 118,
                  borderRadius: 59,
                  right: -42,
                  bottom: -52,
                  backgroundColor: dark ? 'rgba(242,120,159,.10)' : 'rgba(251,224,230,.72)',
                }}
              />
              <View style={{ flex: 1, minWidth: 0, alignItems: 'flex-start' }}>
                <V2Slogan
                  dark={dark}
                  onAmber
                  size={30}
                  wrapWidth={Math.max(140, windowWidth - 180)}
                />
              </View>
              <V2Cat width={104} burstKey={burstKey} openEyes smile />
              <HeartBurst burstKey={burstKey} />
            </PressScale>
          </Animated.View>
        </Animated.View>

        <SectionHeading
          pal={pal}
          title={t('v2.today.calendarTitle')}
          chip={
            monthPhotoCount > 0 ? t('v2.today.photosChip', { count: monthPhotoCount }) : undefined
          }
        />
        <View
          style={{
            backgroundColor: pal.surface,
            borderWidth: 1,
            borderColor: pal.line,
            borderRadius: 22,
            padding: 14,
            gap: 10,
            boxShadow: pal.shadow,
          }}
        >
          <View style={{ flexDirection: 'row' }}>
            {weekdayHeaderLabels(language).map((label) => (
              <Text
                key={label}
                style={{
                  ...body(11, 800),
                  color: pal.ink3,
                  flex: 1,
                  textAlign: 'center',
                }}
              >
                {label}
              </Text>
            ))}
          </View>
          <View style={{ height: gridHeight, gap: 6 }}>
            {Array.from({ length: weeks }, (_, week) => (
              <View key={week} style={{ height: 56, flexDirection: 'row', gap: 6 }}>
                {Array.from({ length: 7 }, (_, index) => {
                  const date = new Date(first);
                  date.setDate(first.getDate() + week * 7 + index);
                  const day = dayKeyOf(date);
                  const inMonth = date.getMonth() === anchor.getMonth();
                  const isToday = day === snap.today;
                  const total = dayTotals.get(day);
                  const photos = total?.photos ?? [];
                  const level =
                    !total || total.total <= 0
                      ? 0
                      : total.total < 100000
                        ? 1
                        : total.total <= 500000
                          ? 2
                          : 3;
                  const levelBg = dark
                    ? ['transparent', '#3A2C12', '#4A3410', '#472423'][level]
                    : ['transparent', '#FDF0D2', '#FBE3B4', '#FADFD9'][level];
                  const levelInk = dark
                    ? pal.amberDeep
                    : ['#a86e00', '#a86e00', '#b96e04', '#d33a3f'][level];
                  const singlePhoto = total?.photoCount === 1 && photos.length === 1;
                  return (
                    <PressScale
                      key={day}
                      scaleTo={0.96}
                      accessibilityRole="button"
                      accessibilityLabel={`${t('v2.today.dayCell', {
                        day: date.getDate(),
                        month: date.getMonth() + 1,
                      })}${total ? t('v2.today.dayCellSpent', { amount: moneyText(total.total) }) : ''}${
                        total?.photoCount
                          ? t('v2.today.dayCellPhotos', { count: total.photoCount })
                          : ''
                      }`}
                      onPress={() => {
                        haptics.tick();
                        if (!inMonth) {
                          setAnchor(new Date(date.getFullYear(), date.getMonth(), 1, 12));
                        }
                        setSelectedDay(day);
                      }}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        borderRadius: 13,
                        overflow: 'hidden',
                        backgroundColor: level > 0 ? levelBg : pal.surface3,
                        borderWidth: isToday ? 1.5 : 1,
                        borderColor: isToday ? pal.amber : pal.line,
                        opacity: inMonth ? 1 : 0.38,
                        padding: 6,
                      }}
                    >
                      {singlePhoto ? (
                        <Image
                          source={{ uri: photoUri(photos[0] as string) }}
                          resizeMode="cover"
                          style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
                        />
                      ) : null}
                      <Text
                        style={{
                          ...body(12.5, 800),
                          color: singlePhoto ? '#FFFFFF' : isToday ? pal.amberDeep : pal.ink,
                          textShadowColor: singlePhoto ? 'rgba(0,0,0,.65)' : 'transparent',
                          textShadowOffset: { width: 0, height: 1 },
                          textShadowRadius: singlePhoto ? 5 : 0,
                        }}
                      >
                        {date.getDate()}
                      </Text>
                      {isToday ? (
                        <View
                          style={{
                            width: 5,
                            height: 5,
                            borderRadius: 3,
                            backgroundColor: pal.amber,
                            marginTop: 1,
                          }}
                        />
                      ) : null}
                      {total && total.total > 0 && total.photoCount < 2 ? (
                        <Text
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          style={{
                            ...body(9.5, 800),
                            color: singlePhoto ? '#C81E3A' : levelInk,
                            backgroundColor: singlePhoto ? '#FBDCE0' : 'transparent',
                            borderRadius: 999,
                            paddingHorizontal: singlePhoto ? 6 : 0,
                            paddingVertical: singlePhoto ? 2 : 0,
                            overflow: 'hidden',
                            position: 'absolute',
                            left: 5,
                            bottom: 5,
                            maxWidth: '88%',
                          }}
                        >
                          {shortDayTotal(total.total)}
                        </Text>
                      ) : null}
                      {photos.length > 1 ? (
                        <View
                          pointerEvents="none"
                          style={{
                            position: 'absolute',
                            right: 5,
                            bottom: 5,
                            width: 34,
                            height: 34,
                          }}
                        >
                          {photos.map((photo, photoIndex) => (
                            <Image
                              key={photo}
                              source={{ uri: photoUri(photo) }}
                              resizeMode="cover"
                              style={{
                                position: 'absolute',
                                right: photoIndex * 4,
                                bottom: photoIndex * 3,
                                width: 24,
                                height: 24,
                                borderRadius: 7,
                                borderWidth: 1.5,
                                borderColor: pal.surface,
                                transform: [{ rotate: `${(photoIndex - 1) * 4}deg` }],
                              }}
                            />
                          ))}
                          {total && total.photoCount > 3 ? (
                            <View
                              style={{
                                position: 'absolute',
                                right: -2,
                                top: -3,
                                minWidth: 22,
                                height: 17,
                                borderRadius: 9,
                                paddingHorizontal: 4,
                                backgroundColor: pal.amberDeep,
                                borderWidth: 1.5,
                                borderColor: pal.surface,
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <Text style={{ ...body(9, 800), color: '#FFFFFF' }}>
                                +{total.photoCount - 3}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      ) : null}
                    </PressScale>
                  );
                })}
              </View>
            ))}
          </View>
          <View
            style={{
              minHeight: 34,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'flex-end',
            }}
          >
            <PressScale
              scaleTo={0.9}
              accessibilityRole="button"
              accessibilityLabel={t('v2.today.calendarSettingsLabel')}
              onPress={() => toast(t('v2.today.calendarSettingsSoon'))}
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: pal.surface3,
                borderWidth: 1,
                borderColor: pal.line,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Symbol name="settings" size={18} color={pal.ink2} />
            </PressScale>
          </View>
        </View>

        <SectionHeading
          pal={pal}
          title={t('v2.today.analysisTitle')}
          chip={shortTotalChip(monthTotal, language)}
        />
        <View
          style={{
            backgroundColor: pal.surface,
            borderWidth: 1,
            borderColor: pal.line,
            borderRadius: 22,
            paddingHorizontal: 16,
            paddingVertical: 12,
            boxShadow: pal.shadow,
          }}
        >
          <Text style={{ ...body(13.5, 600), lineHeight: 20, color: analysisColor }}>
            {t('v2.today.analysisSpent', { amount: moneyText(todayTotal) })}
            {', '}
            <Text style={{ ...body(13.5, 800), color: analysisColor }}>{analysisSentence}</Text>
          </Text>
        </View>

        <SectionHeading pal={pal} title={t('v2.today.recentTitle')} />
        <View
          style={{
            flex: 1,
            backgroundColor: pal.surface,
            borderWidth: 1,
            borderColor: pal.line,
            borderRadius: 22,
            paddingHorizontal: 16,
            paddingVertical: 6,
            boxShadow: pal.shadow,
          }}
        >
          {recent.length === 0 ? (
            <View
              style={{
                alignItems: 'center',
                justifyContent: 'center',
                paddingVertical: 14,
                gap: 6,
                minHeight: 180,
                flex: 1,
              }}
            >
              <V2Cat width={84} />
              <Text style={{ ...body(13.5, 600), color: pal.ink2, textAlign: 'center' }}>
                {t('v2.today.emptyMonth')}
              </Text>
              <Text style={{ ...body(12.5, 600), color: pal.ink3, textAlign: 'center' }}>
                {t('v2.today.menuAdd')}
              </Text>
            </View>
          ) : (
            <ScrollView
              style={{ height: Math.min(280, recent.length * 56) }}
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled
            >
              {recent.map((spend, index) => {
                const category = categories.get(spend.categoryId);
                const date = dateOfDay(spend.day);
                return (
                  <View key={spend.id}>
                    {index > 0 ? (
                      <View style={{ height: 1, backgroundColor: pal.line, marginLeft: 53 }} />
                    ) : null}
                    <PressScale
                      scaleTo={0.99}
                      accessibilityRole="button"
                      accessibilityLabel={`${spendTitle(spend, category, language)}, ${moneyText(spend.amount)}`}
                      onPress={() => setSelectedDay(spend.day)}
                      style={{
                        height: 56,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 11,
                      }}
                    >
                      <View
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 12,
                          backgroundColor: pal.amberSoft,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Symbol name={categoryIconName(category)} size={18} color={pal.amberDeep} />
                      </View>
                      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                        <Text numberOfLines={1} style={{ ...body(13.5, 700), color: pal.ink }}>
                          {spendTitle(spend, category, language)}
                        </Text>
                        <Text numberOfLines={1} style={{ ...body(11.5, 600), color: pal.ink2 }}>
                          {displayCategoryName(category, language)} · {date.getDate()}{' '}
                          {monthAbbrev(date.getMonth() + 1, language)} · {timeText(spend.at)}
                        </Text>
                      </View>
                      <Text style={{ ...body(13.5, 800), color: pal.red }}>
                        −{moneyText(spend.amount)}
                      </Text>
                    </PressScale>
                  </View>
                );
              })}
            </ScrollView>
          )}
        </View>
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
        <Animated.View style={[{ overflow: 'hidden' }, headerRowStyle]}>
          <View
            onLayout={(e) => {
              if (scrollY.value <= 0) setRowH(e.nativeEvent.layout.height);
            }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
          >
            <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
              <Text
                numberOfLines={1}
                style={{ ...body(20, 800), fontWeight: '900', letterSpacing: -0.4, color: pal.ink }}
              >
                Spend<Text style={{ color: pal.amber }}>Mate</Text>
              </Text>
              <Text numberOfLines={1} style={{ ...body(11.5, 500), color: pal.ink2 }}>
                {subtitle}
              </Text>
            </View>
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
              <Symbol name={dark ? 'light' : 'wb_twilight'} size={18} color={pal.ink} />
            </PressScale>
            <View
              style={{
                height: 33,
                borderRadius: 17,
                borderWidth: 1.5,
                borderColor: pal.line,
                backgroundColor: pal.surface,
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 3,
              }}
            >
              <PressScale
                scaleTo={0.9}
                accessibilityRole="button"
                accessibilityLabel={t('v2.common.prevMonth')}
                onPress={() => moveMonth(-1)}
                style={{ width: 25, height: 26, alignItems: 'center', justifyContent: 'center' }}
              >
                <Text style={{ ...body(14.5, 800), color: pal.ink2 }}>‹</Text>
              </PressScale>
              <PressScale
                scaleTo={0.97}
                accessibilityRole="button"
                accessibilityLabel={t('v2.common.pickMonth', { month: monthLabel })}
                onPress={() => {
                  setPickerYear(anchor.getFullYear());
                  setMonthPickerOpen(true);
                }}
                style={{ minWidth: 72, height: 26, alignItems: 'center', justifyContent: 'center' }}
              >
                <Text style={{ fontSize: 14, fontWeight: '800', color: pal.ink }}>
                  {monthLabel}
                </Text>
              </PressScale>
              <PressScale
                scaleTo={0.9}
                accessibilityRole="button"
                accessibilityLabel={t('v2.common.nextMonth')}
                onPress={() => moveMonth(1)}
                style={{ width: 25, height: 26, alignItems: 'center', justifyContent: 'center' }}
              >
                <Text style={{ ...body(14.5, 800), color: pal.ink2 }}>›</Text>
              </PressScale>
            </View>
          </View>
        </Animated.View>
        <Animated.View
          pointerEvents={collapsed ? 'auto' : 'none'}
          style={[
            {
              position: 'absolute',
              left: 18,
              right: 18,
              bottom: 8,
              height: 48,
            },
            collapsedStyle,
          ]}
        >
          <PressScale
            scaleTo={0.99}
            accessibilityRole="button"
            accessibilityLabel={t('v2.common.catLabel')}
            onPress={() => {
              haptics.tap();
              setBurstKey((value) => value + 1);
            }}
            style={{
              height: 48,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: pal.line,
              backgroundColor: pal.surface,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              overflow: 'hidden',
              boxShadow: pal.shadow,
            }}
          >
            <V2Cat width={30} burstKey={burstKey} openEyes smile />
            <V2Slogan dark={dark} size={18} />
            <HeartBurst burstKey={burstKey} />
          </PressScale>
        </Animated.View>
      </View>
      <ScrollCollapseWatcher scrollY={scrollY} onChange={setCollapsed} />

      {monthPickerOpen ? (
        <View
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 30,
            backgroundColor: dark ? 'rgba(0,0,0,.45)' : 'rgba(43,29,8,.28)',
            paddingHorizontal: 18,
            paddingTop: headerHeight + 8,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('v2.today.closeMonthPicker')}
            onPress={() => setMonthPickerOpen(false)}
            style={{ position: 'absolute', inset: 0 }}
          />
          <View
            style={{
              backgroundColor: pal.surface,
              borderWidth: 1,
              borderColor: pal.line,
              borderRadius: 26,
              padding: 16,
              gap: 12,
              boxShadow: pal.shadow,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <PressScale
                scaleTo={0.9}
                accessibilityRole="button"
                accessibilityLabel={t('v2.common.prevYear')}
                onPress={() => setPickerYear((year) => year - 1)}
                style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}
              >
                <Symbol name="chevron_left" size={24} color={pal.ink2} />
              </PressScale>
              <Text style={{ ...body(16, 800), color: pal.ink, flex: 1, textAlign: 'center' }}>
                {pickerYear}
              </Text>
              <PressScale
                scaleTo={0.9}
                accessibilityRole="button"
                accessibilityLabel={t('v2.common.nextYear')}
                onPress={() => setPickerYear((year) => year + 1)}
                style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}
              >
                <Symbol name="chevron_right" size={24} color={pal.ink2} />
              </PressScale>
            </View>
            <View style={{ gap: 8 }}>
              {[0, 1, 2, 3].map((row) => (
                <View key={row} style={{ flexDirection: 'row', gap: 8 }}>
                  {[0, 1, 2].map((column) => {
                    const month = row * 3 + column;
                    const selected =
                      pickerYear === anchor.getFullYear() && month === anchor.getMonth();
                    return (
                      <PressScale
                        key={month}
                        scaleTo={0.96}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => {
                          setAnchor(new Date(pickerYear, month, 1, 12));
                          setMonthPickerOpen(false);
                        }}
                        style={{
                          flex: 1,
                          height: 42,
                          borderRadius: 14,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: selected ? pal.amberSoft : pal.surface3,
                          borderWidth: selected ? 1.5 : 1,
                          borderColor: selected ? pal.amber : pal.line,
                        }}
                      >
                        <Text
                          style={{
                            ...body(13.5, selected ? 800 : 700),
                            color: selected ? pal.amberDeep : pal.ink,
                          }}
                        >
                          {monthName(month + 1, language)}
                        </Text>
                      </PressScale>
                    );
                  })}
                </View>
              ))}
            </View>
          </View>
        </View>
      ) : null}

      {menuOpen ? (
        <HomeFabMenu
          items={menuItems}
          fabBottom={bottom(108)}
          dark={dark}
          pal={pal}
          onClose={() => setMenuOpen(false)}
        />
      ) : null}

      <PressScale
        scaleTo={0.94}
        accessibilityRole="button"
        accessibilityLabel={menuOpen ? t('v2.today.closeMenu') : t('v2.today.openMenu')}
        accessibilityState={{ expanded: menuOpen }}
        onPress={() => {
          haptics.tap();
          setMenuOpen((open) => !open);
        }}
        style={{
          position: 'absolute',
          right: 18,
          bottom: bottom(108),
          zIndex: 26,
          width: 58,
          height: 58,
          borderRadius: 29,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          experimental_backgroundImage: pal.gradient,
          boxShadow: '0 14px 28px rgba(185,110,4,.38)',
        }}
      >
        <Animated.View
          pointerEvents="none"
          style={[{ position: 'absolute', inset: 0, backgroundColor: '#33270f' }, fabOpenStyle]}
        />
        <Animated.View style={fabIconStyle}>
          <Symbol name="add" size={30} color="#FFFFFF" />
        </Animated.View>
      </PressScale>

      {selectedDay ? (
        <DayDetail
          key={selectedDay}
          day={selectedDay}
          spends={selectedSpends}
          photosBySpend={photosBySpend}
          categories={categories}
          dark={dark}
          gridHeight={gridHeight}
          onClose={() => setSelectedDay(null)}
          onCamera={() => void pickAndAdd('camera', selectedDay)}
          onAdd={() => openAdd(selectedDay)}
        />
      ) : null}
    </View>
  );
}

/** Keeps the collapsed bar tappable only once it has faded in, without re-rendering on scroll. */
function ScrollCollapseWatcher({
  scrollY,
  onChange,
}: {
  readonly scrollY: SharedValue<number>;
  readonly onChange: (collapsed: boolean) => void;
}) {
  useAnimatedReaction(
    () => scrollY.get() > 78,
    (next, was) => {
      if (was !== null && next !== was) scheduleOnRN(onChange, next);
    },
    [onChange],
  );
  return null;
}
