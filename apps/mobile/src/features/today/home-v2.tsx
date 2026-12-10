import { useCallback, useMemo, useRef, useState } from 'react';
import { Image, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  interpolate,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { CategoryRow, SpendRow } from '@6pm/domain';

import { readSpendsBetween, useStoreQuery } from '../../data/diary-queries';
import { photoUri } from '../../data/device-photo-files';
import { setHomeDark, useHomeDark } from '../../data/home-theme';
import { useMoney } from '../../data/money-provider';
import type { MoneyStore } from '../../data/money-store';
import { haptics } from '../../ui/haptics';
import { Symbol } from '../../ui/icons/symbol';
import type { SymbolName } from '../../ui/icons/symbols.generated';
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
import {
  displayCategoryName,
  isExpense,
  isKeptExpense,
  monthExpenseTotal,
  shortTotalChip,
} from './home-v2-model';
import { CategoryBadge, HeartBurst, V2Cat, V2Slogan, v2Pal } from './spendmate-v2-ui';

const pad = (value: number) => String(value).padStart(2, '0');
const dateOfDay = (day: string) => new Date(`${day}T12:00:00`);
const moneyText = (amount: number) => `${Math.abs(amount).toLocaleString('vi-VN')}đ`;
const timeText = (iso: string) => {
  const date = new Date(iso);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
const spendTitle = (spend: SpendRow, category: CategoryRow | undefined) =>
  spend.note?.trim() || spend.merchant?.trim() || displayCategoryName(category);

interface DayTotal {
  total: number;
  photos: string[];
  photoCount: number;
}

export function HomeV2() {
  const router = useRouter();
  const snap = useMoney();
  const toast = useToast();
  const active = useScreenActive();
  const dark = useHomeDark();
  const pal = v2Pal(dark);
  const { bottom, insets } = useDesignInsets();
  const { width: windowWidth } = useWindowDimensions();
  const todayDate = dateOfDay(snap.today);
  const [anchor, setAnchor] = useState(
    () => new Date(todayDate.getFullYear(), todayDate.getMonth(), 1, 12),
  );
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
  const collapsedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [42, 88], [0, 1], 'clamp'),
    transform: [{ translateY: interpolate(scrollY.value, [42, 88], [-10, 0], 'clamp') }],
  }));

  const leading = (anchor.getDay() + 6) % 7;
  const monthDays = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate();
  const weeks = Math.ceil((leading + monthDays) / 7);
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1 - leading, 12);
  const last = new Date(first);
  last.setDate(first.getDate() + weeks * 7 - 1);
  const from = dayKeyOf(first);
  const to = dayKeyOf(last);
  const rangeKey = `${from}:${to}`;
  const monthKey = `${anchor.getFullYear()}-${pad(anchor.getMonth() + 1)}`;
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
  const subtitle = name ? `Chi tiêu của ${name} ✍️` : `Sổ của tháng ${anchor.getMonth() + 1}`;
  const monthLabel =
    anchor.getFullYear() === todayDate.getFullYear()
      ? `Tháng ${anchor.getMonth() + 1}`
      : `Tháng ${anchor.getMonth() + 1}/${anchor.getFullYear()}`;

  const moveMonth = (by: number) => {
    haptics.tick();
    setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() + by, 1, 12));
  };

  const openAdd = (day: string, waitingPhoto?: string) => {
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
      toast(
        error instanceof CameraOff
          ? 'SpendMate chưa được dùng camera — bật lại trong Cài đặt của máy nhé'
          : 'Chưa lấy được ảnh, Boss thử lại nhé',
        4200,
      );
    } finally {
      picking.current = false;
    }
  };

  const menuItems: readonly {
    key: string;
    label: string;
    icon: SymbolName;
    bg: string;
    fg: string;
    onPress: () => void;
  }[] = [
    {
      key: 'qr',
      label: 'Quét QR',
      icon: 'qr_code_scanner',
      bg: dark ? '#38300F' : '#FBF0C8',
      fg: dark ? '#E8C95A' : '#9A7200',
      onPress: () => {
        setMenuOpen(false);
        router.push('/scan');
      },
    },
    {
      key: 'camera',
      label: 'Chụp ảnh',
      icon: 'photo_camera',
      bg: dark ? '#3D2712' : '#FDE8D7',
      fg: dark ? '#F2A65A' : '#C75B12',
      onPress: () => void pickAndAdd('camera', snap.today),
    },
    {
      key: 'photos',
      label: 'Chọn ảnh',
      icon: 'photo_library',
      bg: dark ? '#2B2140' : '#E9E2F7',
      fg: dark ? '#C0AEE8' : '#6D4FA1',
      onPress: () => void pickAndAdd('photos', snap.today),
    },
    {
      key: 'add',
      label: 'Thêm chi tiêu',
      icon: 'add',
      bg: dark ? '#17301F' : '#DFF2E2',
      fg: dark ? '#8FD3A4' : '#2E7D46',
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
          paddingBottom: bottom(150),
          gap: 12,
        }}
        onScrollBeginDrag={() => setMenuOpen(false)}
      >
        <PressScale
          scaleTo={0.99}
          accessibilityRole="button"
          accessibilityLabel="Mèo SpendMate — chạm để mèo thả trái tim"
          onPress={() => {
            haptics.tap();
            setBurstKey((value) => value + 1);
          }}
          style={{
            minHeight: 148,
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
            boxShadow: pal.shadow,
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
              size={Math.min(20, Math.max(15, (windowWidth - 190) / 13))}
            />
          </View>
          <V2Cat width={104} burstKey={burstKey} />
          <HeartBurst burstKey={burstKey} />
        </PressScale>

        <View
          style={{
            backgroundColor: pal.surface,
            borderWidth: 1,
            borderColor: pal.line,
            borderRadius: 26,
            padding: 14,
            gap: 10,
            boxShadow: pal.shadow,
          }}
        >
          <View style={{ flexDirection: 'row' }}>
            {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((label) => (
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
                  return (
                    <PressScale
                      key={day}
                      scaleTo={0.96}
                      accessibilityRole="button"
                      accessibilityLabel={`Ngày ${date.getDate()} tháng ${date.getMonth() + 1}${
                        total ? `, đã chi ${moneyText(total.total)}` : ''
                      }${total?.photoCount ? `, ${total.photoCount} ảnh` : ''}`}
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
                        backgroundColor: isToday ? pal.amberSoft : pal.surface3,
                        borderWidth: isToday ? 1.5 : 1,
                        borderColor: isToday ? pal.amber : pal.line,
                        opacity: inMonth ? 1 : 0.38,
                        padding: 6,
                      }}
                    >
                      <Text
                        style={{
                          ...body(13, isToday ? 800 : 700),
                          color: isToday ? pal.amberDeep : pal.ink,
                        }}
                      >
                        {date.getDate()}
                      </Text>
                      {total && total.total > 0 ? (
                        <Text
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          style={{
                            ...body(9, 800),
                            color: pal.red,
                            position: 'absolute',
                            left: 6,
                            bottom: 5,
                            maxWidth: photos.length > 0 ? '52%' : '86%',
                          }}
                        >
                          {total.total >= 1000
                            ? `${Math.round(total.total / 1000)}k`
                            : moneyText(total.total)}
                        </Text>
                      ) : null}
                      {photos.length > 0 ? (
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
                                width: 27,
                                height: 27,
                                borderRadius: 8,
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
                                backgroundColor: 'rgba(23,17,6,.78)',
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
          <View style={{ minHeight: 32, flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ ...body(11.5, 600), color: pal.ink3, flex: 1 }}>
              Chạm vào ngày để xem chi tiết
            </Text>
            <PressScale
              scaleTo={0.9}
              accessibilityRole="button"
              accessibilityLabel="Cài đặt hiển thị lịch"
              onPress={() => toast('Cài đặt hiển thị lịch — đang cập nhật')}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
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

        <View
          style={{
            backgroundColor: pal.surface,
            borderWidth: 1,
            borderColor: pal.line,
            borderRadius: 24,
            padding: 16,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            boxShadow: pal.shadow,
          }}
        >
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 15,
              backgroundColor: pal.amberSoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Symbol name="trending_up" size={23} color={pal.amberDeep} />
          </View>
          <Text
            style={{
              ...body(14.5, 700),
              lineHeight: 21,
              color: pal.ink,
              flex: 1,
            }}
          >
            Bạn đã chi{' '}
            <Text style={{ ...body(14.5, 800), color: pal.red }}>{moneyText(monthTotal)}</Text>{' '}
            tháng này, hãy tiết kiệm nhé
          </Text>
          <View
            style={{
              backgroundColor: pal.amberSoft,
              borderRadius: 999,
              paddingHorizontal: 10,
              paddingVertical: 6,
            }}
          >
            <Text style={{ ...body(11.5, 800), color: pal.amberDeep }}>
              {shortTotalChip(monthTotal)}
            </Text>
          </View>
        </View>

        <View
          style={{
            backgroundColor: pal.surface,
            borderWidth: 1,
            borderColor: pal.line,
            borderRadius: 24,
            padding: 16,
            gap: 6,
            boxShadow: pal.shadow,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
            <Text style={{ ...body(15, 800), color: pal.ink, flex: 1 }}>Ghi gần nhất</Text>
            <Text style={{ ...body(12, 700), color: pal.ink3 }}>{recent.length} khoản</Text>
          </View>
          {recent.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: 14, gap: 6 }}>
              <V2Cat width={62} />
              <Text style={{ ...body(13.5, 600), color: pal.ink2, textAlign: 'center' }}>
                Tháng này chưa có khoản chi nào
              </Text>
            </View>
          ) : (
            recent.map((spend, index) => {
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
                    accessibilityLabel={`${spendTitle(spend, category)}, ${moneyText(spend.amount)}`}
                    onPress={() => setSelectedDay(spend.day)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 11,
                      paddingVertical: 9,
                    }}
                  >
                    <CategoryBadge category={category} dark={dark} size={42} />
                    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                      <Text numberOfLines={1} style={{ ...body(14.5, 800), color: pal.ink }}>
                        {spendTitle(spend, category)}
                      </Text>
                      <Text numberOfLines={1} style={{ ...body(12, 600), color: pal.ink2 }}>
                        {date.getDate()}/{date.getMonth() + 1} · {timeText(spend.at)} ·{' '}
                        {displayCategoryName(category)}
                      </Text>
                    </View>
                    <Text style={{ ...body(14.5, 800), color: pal.red }}>
                      −{moneyText(spend.amount)}
                    </Text>
                  </PressScale>
                </View>
              );
            })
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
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
            accessibilityLabel="Đổi sáng tối"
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
              accessibilityLabel="Tháng trước"
              onPress={() => moveMonth(-1)}
              style={{ width: 25, height: 26, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ ...body(14.5, 800), color: pal.ink2 }}>‹</Text>
            </PressScale>
            <PressScale
              scaleTo={0.97}
              accessibilityRole="button"
              accessibilityLabel={`Chọn tháng, đang là ${monthLabel}`}
              onPress={() => {
                setPickerYear(anchor.getFullYear());
                setMonthPickerOpen(true);
              }}
              style={{ minWidth: 72, height: 26, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ fontSize: 14, fontWeight: '800', color: pal.ink }}>{monthLabel}</Text>
            </PressScale>
            <PressScale
              scaleTo={0.9}
              accessibilityRole="button"
              accessibilityLabel="Tháng sau"
              onPress={() => moveMonth(1)}
              style={{ width: 25, height: 26, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ ...body(14.5, 800), color: pal.ink2 }}>›</Text>
            </PressScale>
          </View>
        </View>
      </View>

      <Animated.View
        pointerEvents={collapsed ? 'auto' : 'none'}
        style={[
          {
            position: 'absolute',
            top: headerHeight + 2,
            left: 18,
            right: 18,
            zIndex: 9,
          },
          collapsedStyle,
        ]}
      >
        <PressScale
          scaleTo={0.99}
          accessibilityRole="button"
          accessibilityLabel="Mèo SpendMate — chạm để mèo thả trái tim"
          onPress={() => {
            haptics.tap();
            setBurstKey((value) => value + 1);
          }}
          onLayout={() => undefined}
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
          <V2Cat width={30} burstKey={burstKey} />
          <V2Slogan dark={dark} size={14.5} />
          <HeartBurst burstKey={burstKey} />
        </PressScale>
      </Animated.View>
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
            accessibilityLabel="Đóng chọn tháng"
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
                accessibilityLabel="Năm trước"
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
                accessibilityLabel="Năm sau"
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
                          Tháng {month + 1}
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
        <View style={{ position: 'absolute', inset: 0, zIndex: 25 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Đóng menu thêm"
            onPress={() => setMenuOpen(false)}
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: dark ? 'rgba(0,0,0,.42)' : 'rgba(43,29,8,.24)',
            }}
          />
          <View
            style={{
              position: 'absolute',
              right: 18,
              bottom: bottom(176),
              width: 252,
              backgroundColor: pal.surface,
              borderWidth: 1,
              borderColor: pal.line,
              borderRadius: 24,
              padding: 8,
              gap: 2,
              boxShadow: pal.shadow,
            }}
          >
            {menuItems.map((item) => (
              <PressScale
                key={item.key}
                scaleTo={0.98}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                onPress={item.onPress}
                style={{
                  minHeight: 48,
                  borderRadius: 17,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 11,
                  paddingHorizontal: 10,
                }}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 14,
                    backgroundColor: item.bg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Symbol name={item.icon} size={21} color={item.fg} />
                </View>
                <Text style={{ ...body(15, 800), color: pal.ink, flex: 1 }}>{item.label}</Text>
                <Symbol name="chevron_right" size={19} color={pal.ink3} />
              </PressScale>
            ))}
          </View>
        </View>
      ) : null}

      <PressScale
        scaleTo={0.94}
        accessibilityRole="button"
        accessibilityLabel={menuOpen ? 'Đóng menu thêm' : 'Mở menu thêm'}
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
          experimental_backgroundImage: pal.gradient,
          boxShadow: '0 14px 28px rgba(185,110,4,.38)',
          transform: [{ rotate: menuOpen ? '45deg' : '0deg' }],
        }}
      >
        <Symbol name="add" size={30} color="#FFFFFF" />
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
    () => scrollY.get() > 72,
    (next, was) => {
      if (was !== null && next !== was) scheduleOnRN(onChange, next);
    },
    [onChange],
  );
  return null;
}
