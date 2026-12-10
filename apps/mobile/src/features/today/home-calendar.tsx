import { useCallback, useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { readSpendsBetween, useStoreQuery } from '../../data/diary-queries';
import { photoUri } from '../../data/device-photo-files';
import { useMoney } from '../../data/money-provider';
import { useI18n } from '../../i18n/i18n';
import { useDesignInsets } from '../../ui/layout/design-insets';
import { useScreenActive } from '../../ui/sky/screen-activity';
import { useMoneyFormat } from '../../money/use-money-format';
import { Symbol } from '../../ui/icons/symbol';
import { DashedRule } from '../../ui/dashed-rule';
import { PaperEdge } from '../../ui/paper-edge';
import { CategoryTile } from '../../ui/category-tile';
import { mono } from '../../ui/type/fonts';
import { billViews } from '../plan/plan-view';
import { useSpendLabels, useSpendRows } from './use-spend-rows';

const EMPTY: Awaited<ReturnType<typeof readSpendsBetween>> = [];
const IN = '#16A34A';
const OUT = '#DC2626';
const INK = '#171717';
const MUTED = '#8E8E93';
const BLUE = '#007AFF';
const IN_BG = '#E8F7ED';
const OUT_BG = '#FDECEC';
const PAPER = '#FFFDF6';
const PAPER_EDGE = '#E9DFC8';
/** The receipt's own palette, as the approved sketch draws it. */
const RCPT_INK = '#16150F';
const RCPT_MUTED = '#8A877E';
const RCPT_GREEN = '#1A9E54';
const RCPT_RED = '#D93A3A';
const RCPT_RULE = '#DDD6C2';
const RCPT_AMBER = '#E8930C';
const RCPT_AMBER_BG = '#FFF6DA';
const RCPT_AMBER_INK = '#8A5A00';
const CELL_BORDER = '#EEE7D2';
const SELECTED_BG = '#F0E9D6';
const SELECTED_BORDER = '#B9AC8D';

function dateOf(day: string) {
  return new Date(day + 'T12:00:00');
}

function keyOf(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function addDays(date: Date, by: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + by);
  return next;
}

/** One mono row of the receipt, with its dashed rule underneath. */
function ReceiptRow({
  label,
  value,
  color,
}: {
  readonly label: string;
  readonly value: string;
  readonly color?: string;
}) {
  return (
    <View>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingVertical: 6,
        }}
      >
        <Text style={{ ...mono(12.5, 500, 0.04), color: RCPT_INK }}>{label}</Text>
        <Text style={{ ...mono(12.5, 600, 0.04), color: color ?? RCPT_INK }}>{value}</Text>
      </View>
      <DashedRule color={RCPT_RULE} />
    </View>
  );
}

export function HomeCalendar({
  targetHeight: _targetHeight,
  onOpenDiary,
}: {
  readonly targetHeight: number;
  readonly onOpenDiary?: () => void;
}) {
  const router = useRouter();
  const snap = useMoney();
  const { language, t } = useI18n();
  const money = useMoneyFormat();
  const labels = useSpendLabels();
  const active = useScreenActive();
  const [picked, setPicked] = useState<string | null>(null);
  const selected = picked ?? snap.today;
  const base = dateOf(selected);
  const anchor = new Date(
    base.getFullYear(), base.getMonth(), 1, 12
  );

  const leading = (anchor.getDay() + 6) % 7;
  const monthDays = new Date(
    anchor.getFullYear(), anchor.getMonth() + 1, 0
  ).getDate();
  const weeks = Math.ceil((leading + monthDays) / 7);
  // The calendar's height is fixed from the week's count alone, never from how many recent
  // entries there are. The screen's fixed budget (header + receipt at its tallest + the
  // recent frame + the quick-add buttons + the root gaps) leaves this much room; 40 px cells
  // are the sketch's target, but the real screen only affords ~18 (5-week months) / ~14
  // (6-week months) once receipt, recent frame and buttons are all visible.
  const { height: windowH } = useWindowDimensions();
  const { top: topInset, bottom: bottomInset } = useDesignInsets();
  const calendarAvail = Math.max(0, windowH - topInset(68) - bottomInset(110) - 504);
  const gridAvail = Math.max(0, calendarAvail - 63);
  const cellH = Math.max(14, Math.min(40, Math.floor((gridAvail - (weeks - 1) * 5) / weeks)));
  const gridH = weeks * cellH + (weeks - 1) * 5;

  // Whether the recent frame can scroll further down: drives the fade + hint pill.
  const recentScroll = useRef({ y: 0, h: 0 });
  const [recentCanScroll, setRecentCanScroll] = useState(false);
  const updateRecentHint = () => {
    const { y, h } = recentScroll.current;
    const next = h > 120 && h - y - 120 > 8;
    setRecentCanScroll((prev) => (prev === next ? prev : next));
  };
  const first = addDays(anchor, -leading);
  const from = keyOf(first);
  const to = keyOf(addDays(first, weeks * 7 - 1));
  const rangeKey = from + ':' + to;

  const query = useCallback(
    async (store: Parameters<typeof readSpendsBetween>[0]) => ({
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
    [from, to, rangeKey],
  );

  const result = useStoreQuery(query, undefined, active);
  const spends = result?.rangeKey === rangeKey
    ? result.spends : EMPTY;

  const totals = useMemo(() => {
    const photosBySpend = new Map<string, string[]>();
    for (const photo of result?.rangeKey === rangeKey ? result.photos : []) {
      const names = photosBySpend.get(photo.spend_id) ?? [];
      names.push(photo.name);
      photosBySpend.set(photo.spend_id, names);
    }
    const map = new Map<string, {
      income: number;
      expense: number;
      photos: { name: string; spendId: string }[];
      photoCount: number;
    }>();
    for (const spend of spends) {
      if (spend.status !== 'kept') continue;
      const row = map.get(spend.day) ?? { income: 0, expense: 0, photos: [], photoCount: 0 };
      const names = photosBySpend.get(spend.id) ?? [];
      // Up to three photos pop in the corner of the day cell; the count keeps them all.
      const distinct = [...new Set([spend.photo, ...names].filter((n): n is string => Boolean(n)))];
      row.photoCount += distinct.length;
      for (const name of distinct) {
        if (row.photos.length >= 3) break;
        if (row.photos.some((p) => p.name === name)) continue;
        row.photos.push({ name, spendId: spend.id });
      }
      if (spend.direction === 'in') row.income += Math.abs(spend.amount);
      else row.expense += Math.abs(spend.amount);
      map.set(spend.day, row);
    }
    return map;
  }, [rangeKey, result, spends]);

  /** The visible month's kept totals: what the receipt's TIỀN VÀO / TIỀN RA show. */
  const monthKey = `${anchor.getFullYear()}-${String(anchor.getMonth() + 1).padStart(2, '0')}`;
  const monthTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const spend of spends) {
      if (spend.status !== 'kept') continue;
      if (!spend.day.startsWith(monthKey)) continue;
      if (spend.direction === 'in') income += Math.abs(spend.amount);
      else expense += Math.abs(spend.amount);
    }
    return { income, expense };
  }, [spends, monthKey]);

  /** The nearest unpaid fixed bill, if one is coming. */
  const nextBill = useMemo(() => {
    const coming = billViews(snap)
      .filter((view) => !view.paid && view.inDays >= 0 && view.bill.amount > 0)
      .sort((a, b) => a.inDays - b.inDays);
    return coming[0] ?? null;
  }, [snap]);
  const nextBillDate = useMemo(() => {
    if (!nextBill) return null;
    const date = dateOf(snap.today);
    date.setDate(date.getDate() + nextBill.inDays);
    return date;
  }, [nextBill, snap.today]);

  /** The newest kept, caught or pending entries, for "Ghi gần nhất" — all of them scroll
      inside a fixed frame, so the calendar never deforms. */
  const recentSpends = useMemo(
    () => [...spends]
      .filter((s) => s.status === 'kept' || s.status === 'caught' || s.status === 'pending')
      .sort((a, b) => b.day.localeCompare(a.day) || b.at.localeCompare(a.at)),
    [spends],
  );
  const recentViews = useSpendRows(recentSpends);
  const categoryNames = useMemo(
    () => new Map(snap.categories.map((c) => [c.id, c.name])),
    [snap.categories],
  );

  const vi = language === 'vi';
  const weekday = new Intl.DateTimeFormat(language, {
    weekday: 'long',
  }).format(base);
  const dateLabel = vi ? `${base.getDate()} tháng ${base.getMonth()+1}` : new Intl.DateTimeFormat(language, {
    day: 'numeric', month: 'long',
  }).format(base);
  const monthLabel = vi ? `Tháng ${anchor.getMonth()+1}, ${anchor.getFullYear()}` : new Intl.DateTimeFormat(language, {
    month: 'long', year: 'numeric',
  }).format(anchor);
  const monthName = new Intl.DateTimeFormat(language, {
    month: 'long',
  }).format(anchor);
  const receiptMonth = vi
    ? `THÁNG ${anchor.getMonth() + 1}/${anchor.getFullYear()}`
    : `${monthName} ${anchor.getFullYear()}`.toUpperCase();

  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(language, {
      weekday: 'short',
    }).format(new Date(2024, 0, 1 + i, 12)),
  );

  /** The month's net, and what it leaves for each day left in the month, if this is this month. */
  const net = monthTotals.income - monthTotals.expense;
  const hasMonthData = monthTotals.income > 0 || monthTotals.expense > 0;
  const todayDate = dateOf(snap.today);
  const isCurrentMonth =
    anchor.getFullYear() === todayDate.getFullYear() &&
    anchor.getMonth() === todayDate.getMonth();
  const daysLeft = isCurrentMonth ? monthDays - todayDate.getDate() : 0;
  const perDay =
    isCurrentMonth && net > 0 && daysLeft > 0
      ? Math.round(net / daysLeft / 1000) * 1000
      : null;

  function moveMonth(by: number) {
    const next = new Date(
      anchor.getFullYear(), anchor.getMonth() + by, 1, 12
    );
    const last = new Date(
      next.getFullYear(), next.getMonth() + 1, 0
    ).getDate();
    next.setDate(Math.min(base.getDate(), last));
    setPicked(keyOf(next));
  }

  return (
    <View style={{ flex: 1, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{
            color: RCPT_MUTED, fontSize: 12, fontWeight: '600',
          }}>{weekday} · {dateLabel}</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{
            color: INK, fontSize: 19, fontWeight: '800',
          }}>
            {vi
              ? snap.plan?.displayName
                ? `Chi tiêu của ${snap.plan.displayName} ✍️`
                : `Sổ của tháng ${anchor.getMonth() + 1} ✍️`
              : snap.plan?.displayName
                ? `${snap.plan.displayName}'s spending ✍️`
                : `${monthName}'s book ✍️`}
          </Text>
        </View>
        <View
          style={{
            width: 38,
            height: 38,
            borderRadius: 19,
            experimental_backgroundImage: 'linear-gradient(135deg,#ffd98a,#ff9d76)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: 20 }}>🧾</Text>
        </View>
      </View>

      {/* One receipt sheet for the whole month: in, out, the next bill, what's left. */}
      <View style={{ marginTop: 10, transform: [{ rotate: '-0.6deg' }] }}>
        <View
          style={{
            backgroundColor: PAPER,
            borderRadius: 6,
            paddingTop: 14,
            paddingHorizontal: 15,
            paddingBottom: 16,
            shadowColor: '#5A4614',
            shadowOpacity: 0.16,
            shadowRadius: 26,
            shadowOffset: { width: 0, height: 10 },
            elevation: 4,
          }}
        >
          <View
            style={{
              position: 'absolute',
              top: -10,
              left: '50%',
              marginLeft: -46,
              width: 92,
              height: 20,
              backgroundColor: 'rgba(255,233,168,0.8)',
              borderRadius: 2,
              transform: [{ rotate: '-2deg' }],
            }}
          />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ ...mono(11, 600, 0.04), color: RCPT_MUTED }}>SPENDMATE</Text>
            <Text style={{ ...mono(11, 600, 0.04), color: RCPT_MUTED }}>{receiptMonth}</Text>
          </View>
          <DashedRule color={RCPT_RULE} style={{ marginTop: 8 }} />
          <ReceiptRow
            label={vi ? 'TIỀN VÀO' : 'INCOME'}
            value={hasMonthData ? `+ ${money.full(monthTotals.income)}` : (vi ? 'CHƯA CÓ' : 'NONE YET')}
            {...(hasMonthData ? { color: RCPT_GREEN } : {})}
          />
          <ReceiptRow
            label={vi ? 'TIỀN RA' : 'EXPENSES'}
            value={hasMonthData ? `− ${money.full(monthTotals.expense)}` : (vi ? 'CHƯA CÓ' : 'NONE YET')}
            {...(hasMonthData ? { color: RCPT_RED } : {})}
          />
          <ReceiptRow
            label={vi ? 'HOÁ ĐƠN SẮP TỚI' : 'NEXT BILL'}
            value={
              nextBill && nextBillDate
                ? `${nextBillDate.getDate()}/${nextBillDate.getMonth() + 1} · ${money.full(nextBill.bill.amount)}`
                : '—'
            }
          />
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTopWidth: 2.5,
              borderTopColor: RCPT_INK,
              marginTop: 5,
              paddingTop: 10,
            }}
          >
            <Text style={{ ...mono(15, 600, 0.04), color: RCPT_INK }}>
              {vi ? 'CÒN LẠI' : 'LEFT'}
            </Text>
            <Text style={{ ...mono(15, 600, 0.04), color: RCPT_INK }}>
              {money.full(net)}
            </Text>
          </View>
          {perDay !== null ? (
            <Text style={{ ...mono(11, 500, 0.04), color: RCPT_MUTED, marginTop: 8 }}>
              {vi
                ? `≈ ${money.full(perDay)} / ngày cho ${daysLeft} ngày còn lại`
                : `≈ ${money.full(perDay)} / day for ${daysLeft} days left`}
            </Text>
          ) : null}
          {!hasMonthData ? (
            <Text style={{ ...mono(11, 500, 0.04), color: RCPT_MUTED, marginTop: 8 }}>
              {vi
                ? 'Hoá đơn còn trống — ghi khoản đầu tiên là nó bắt đầu đầy lên liền.'
                : 'Receipt is empty — add your first entry and it will start filling up.'}
            </Text>
          ) : null}
        </View>
        <PaperEdge color={PAPER} height={8} step={14} />
      </View>

      {/* The month's calendar, straight on the warm paper: no frame around it. */}
      <View style={{
        flex: 1,
        minHeight: 0,
        gap: 6,
        justifyContent: 'center',
      }}>
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1, color: INK, fontSize: 15, fontWeight: '800' }}>{monthLabel}</Text>
          {[-1, 1].map(by => (
            <Pressable key={by} onPress={() => moveMonth(by)} accessibilityRole="button"
              accessibilityLabel={by < 0 ? (vi ? 'Tháng trước' : 'Previous month') : (vi ? 'Tháng sau' : 'Next month')}
              style={{ width: 42, height: 38, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#9A978C', fontSize: 25, fontWeight: '900' }}>{by < 0 ? '‹' : '›'}</Text>
            </Pressable>
          ))}
        </View>

        <View style={{ flexDirection: 'row' }}>
          {weekdays.map((label, i) => (
            <Text key={i} numberOfLines={1} style={{
              flex: 1, textAlign: 'center',
              color: '#A09D92', fontSize: 10.5, fontWeight: '600',
            }}>{label}</Text>
          ))}
        </View>

        <View style={{ height: gridH, gap: 5 }}>
          {Array.from({ length: weeks }, (_, w) => (
            <View key={w} style={{
              height: cellH, flexDirection: 'row', gap: 5,
            }}>
              {Array.from({ length: 7 }, (_, i) => {
                const date = addDays(first, w * 7 + i);
                const day = keyOf(date);
                const inMonth = date.getMonth() === anchor.getMonth();
                const chosen = day === selected;
                const isToday = day === snap.today;
                const total = totals.get(day);
                const photos = total?.photos ?? [];
                const photo = photos[0];
                const photoCount = total?.photoCount ?? 0;
                const fg = isToday ? RCPT_AMBER_INK : INK;

                return (
                  <Pressable
                    key={day}
                    disabled={!inMonth}
                    accessibilityRole="button"
                    accessibilityState={{ selected: chosen }}
                    accessibilityLabel={photo
                      ? `${day}, ${photoCount} ${vi ? 'ảnh' : 'photos'}`
                      : day}
                    onPress={() => {
                      if (chosen && photo) {
                        router.push({ pathname: '/spend/[id]', params: { id: photo.spendId } });
                      } else {
                        setPicked(day);
                      }
                    }}
                    style={{
                      flex: 1, minWidth: 0,
                      borderRadius: 11,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isToday
                        ? RCPT_AMBER_BG
                        : chosen
                          ? SELECTED_BG
                          : '#FFFFFF',
                      overflow: 'hidden',
                      borderWidth: isToday || chosen ? 2 : 1,
                      borderColor: isToday
                        ? RCPT_AMBER
                        : chosen
                          ? SELECTED_BORDER
                          : CELL_BORDER,
                      opacity: inMonth ? 1 : 0,
                      gap: 2,
                    }}
                  >
                    {photos.length > 0 ? (
                      <View style={{
                        position: 'absolute',
                        right: 3,
                        bottom: 3,
                        flexDirection: 'row',
                        alignItems: 'flex-end',
                      }}>
                        {photos.map((p, i) => (
                          <Image
                            key={p.name}
                            source={{ uri: photoUri(p.name) }}
                            resizeMode="cover"
                            style={{
                              width: 16,
                              height: 16,
                              borderRadius: 6,
                              borderWidth: 1.5,
                              borderColor: '#FFFFFF',
                              marginLeft: i === 0 ? 0 : -8,
                            }}
                          />
                        ))}
                        {photoCount > 3 ? (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={vi ? `Xem hết ${photoCount} ảnh` : `See all ${photoCount} photos`}
                            onPress={() => router.push({ pathname: '/day', params: { day } })}
                            style={{
                              marginLeft: -8,
                              backgroundColor: 'rgba(23,23,23,0.75)',
                              borderRadius: 8,
                              paddingHorizontal: 3,
                              paddingVertical: 1,
                              borderWidth: 1.5,
                              borderColor: '#FFFFFF',
                            }}
                          >
                            <Text style={{ color: '#FFFFFF', fontSize: 8, fontWeight: '700' }}>+{photoCount - 3}</Text>
                          </Pressable>
                        ) : null}
                      </View>
                    ) : null}
                    <Text style={{
                      color: fg,
                      fontSize: 13,
                      fontWeight: isToday || chosen ? '800' : '500',
                    }}>{date.getDate()}</Text>

                    {!photo && total && (total.income || total.expense) ? (
                      <View style={{ flexDirection: 'row', gap: 3 }}>
                        {total.income > 0 && <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: RCPT_GREEN }} />}
                        {total.expense > 0 && <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: RCPT_RED }} />}
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </View>

      {/* The newest entries, right under the calendar. */}
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: INK, fontSize: 13.5, fontWeight: '800' }}>
            {vi ? 'Ghi gần nhất' : 'Recent entries'}
          </Text>
          {onOpenDiary ? (
            <Pressable
              accessibilityRole="button"
              onPress={onOpenDiary}
              style={{ paddingVertical: 2, paddingHorizontal: 4 }}
            >
              <Text style={{ color: '#1A73E8', fontSize: 11.5, fontWeight: '700' }}>
                {vi ? 'Xem hết' : 'See all'}
              </Text>
            </Pressable>
          ) : null}
        </View>
        <View
          style={{
            backgroundColor: PAPER,
            borderWidth: 1.5,
            borderColor: '#E7DFCA',
            borderRadius: 18,
            overflow: 'hidden',
            paddingHorizontal: 10,
          }}
        >
          {recentSpends.length === 0 ? (
            <View style={{ height: 120, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: RCPT_MUTED, fontSize: 13, lineHeight: 19, textAlign: 'center' }}>
                {vi
                  ? '📸 Chưa ghi khoản nào. Bấm Chụp ảnh hoặc Thêm chi để ghi khoản đầu tiên — nó sẽ hiện ngay ở mục “Ghi gần nhất”.'
                  : '📸 Nothing recorded yet. Tap Take a photo or Add expense to record the first one — it will show up here under “Recent entries”.'}
              </Text>
            </View>
          ) : (
            <ScrollView
              style={{ height: 120 }}
              showsVerticalScrollIndicator
              scrollEventThrottle={16}
              onScroll={(e) => {
                recentScroll.current.y = e.nativeEvent.contentOffset.y;
                updateRecentHint();
              }}
              onContentSizeChange={(_, h) => {
                recentScroll.current.h = h;
                updateRecentHint();
              }}
            >
              {recentSpends.map((spend, index) => {
            const view = recentViews[index];
            if (!view) return null;
            const dayLabel = spend.day === snap.today
              ? t('diary.list.today')
              : `${spend.day.slice(8, 10)}/${spend.day.slice(5, 7)}`;
            const categoryPart = view.meta.split(' · ')[1] ?? '';
            const meta = [dayLabel, labels.time(spend.at), categoryPart]
              .filter((part) => part !== '')
              .join(' · ');
            return (
              <View key={spend.id}>
                {index > 0 ? <DashedRule color="#E7DFC8" style={{ marginBottom: 8 }} /> : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={[view.name, meta, view.amount].filter(Boolean).join(', ')}
                  onPress={() => router.push({ pathname: '/spend/[id]', params: { id: spend.id } })}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
                >
                  <CategoryTile icon={view.icon} hue={view.hue} size={34} radius={11} glyph={19} />
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <Text numberOfLines={1} style={{ color: INK, fontSize: 14, fontWeight: '600' }}>
                      {view.name}
                    </Text>
                    <Text numberOfLines={1} style={{ color: RCPT_MUTED, fontSize: 12 }}>
                      {meta}
                    </Text>
                  </View>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={{
                      color: spend.direction === 'in' ? RCPT_GREEN : RCPT_RED,
                      fontSize: 14,
                      fontWeight: '800',
                    }}
                  >
                    {spend.direction === 'in' ? view.amount : `−${view.amount}`}
                  </Text>
                </Pressable>
              </View>
            );
              })}
            </ScrollView>
          )}
          {recentCanScroll ? (
            <View
              pointerEvents="none"
              style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 44 }}
            >
              <View
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 0,
                  bottom: 0,
                  experimental_backgroundImage:
                    'linear-gradient(180deg, rgba(255,253,246,0), #FFFDF6)',
                }}
              />
              <View style={{ position: 'absolute', left: 0, right: 0, bottom: 8, alignItems: 'center' }}>
                <View
                  style={{
                    backgroundColor: 'rgba(23,23,23,0.75)',
                    borderRadius: 8,
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '600' }}>
                    {vi ? 'Cuộn trong khung này ⌄' : 'Scroll inside this frame ⌄'}
                  </Text>
                </View>
              </View>
            </View>
          ) : null}
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {([
          {
            label: t('home.quick.income'),
            icon: 'add',
            color: IN,
            face: 'in',
          },
          {
            label: t('home.quick.photo'),
            icon: 'photo_camera',
            color: INK,
            face: 'photo',
          },
          {
            label: t('home.quick.expense'),
            icon: 'remove',
            color: OUT,
            face: 'out',
          },
        ] as const).map(item => (
          <Pressable
            key={item.face}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            onPress={() => {
              if (item.face === 'photo') {
                router.push('/photo-menu');
              } else {
                router.push({
                  pathname: '/quick-add',
                  params: { day: selected, face: item.face },
                });
              }
            }}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: 56,
              backgroundColor: item.face === 'photo'
                ? INK : item.face === 'in' ? IN_BG : OUT_BG,
              borderRadius: 15,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              opacity: pressed ? 0.65 : 1,
            })}
          >
            <Symbol name={item.icon} size={25} color={item.face === 'photo' ? '#FFFFFF' : item.color} />
            <Text style={{
              color: item.face === 'photo' ? '#FFFFFF' : INK, fontSize: 12, fontWeight: '600',
            }}>{item.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
