import { useCallback, useMemo, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { readSpendsBetween, useStoreQuery } from '../../data/diary-queries';
import { photoUri } from '../../data/device-photo-files';
import { useMoney } from '../../data/money-provider';
import { useI18n } from '../../i18n/i18n';
import { useScreenActive } from '../../ui/sky/screen-activity';
import { useMoneyFormat } from '../../money/use-money-format';
import { Symbol } from '../../ui/icons/symbol';
import { DashedRule } from '../../ui/dashed-rule';

const EMPTY: Awaited<ReturnType<typeof readSpendsBetween>> = [];
const IN = '#16A34A';
const OUT = '#DC2626';
const INK = '#171717';
const MUTED = '#8E8E93';
const CELL = '#F5F5F7';
const BLUE = '#007AFF';
const IN_BG = '#E8F7ED';
const OUT_BG = '#FDECEC';
const PAPER = '#FFFDF6';
const PAPER_EDGE = '#E9DFC8';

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

export function HomeCalendar(_: {
  readonly targetHeight: number;
}) {
  const router = useRouter();
  const snap = useMoney();
  const { language, t } = useI18n();
  const money = useMoneyFormat();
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

  const selectedTotals = totals.get(selected) ?? {
    income: 0, expense: 0, photos: [], photoCount: 0,
  };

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

  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(language, {
      weekday: 'short',
    }).format(new Date(2024, 0, 1 + i, 12)),
  );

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
          color: MUTED, fontSize: 13, fontWeight: '500',
        }}>{weekday}</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit style={{
          color: INK, fontSize: 24, fontWeight: '700',
        }}>{dateLabel}</Text>
        </View>
        <Pressable onPress={() => setPicked(null)} accessibilityRole="button"
          style={{ backgroundColor: '#EDF5FF', borderRadius: 20, padding: 10 }}>
          <Text style={{ color: '#096AD4', fontWeight: '600' }}>{t('diary.list.today')}</Text>
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        {([
          {
            label: vi ? 'Tiền vào' : 'Income',
            amount: selectedTotals.income,
            color: IN,
            arrow: '↙',
          },
          {
            label: vi ? 'Tiền ra' : 'Expenses',
            amount: selectedTotals.expense,
            color: OUT,
            arrow: '↗',
          },
        ]).map(item => (
          <View key={item.label} style={{
            flex: 1,
            minWidth: 0,
            borderRadius: 12,
            backgroundColor: PAPER,
            borderWidth: 1,
            borderColor: PAPER_EDGE,
            padding: 10,
            gap: 5,
          }}>
            <Text style={{
              color: item.color, fontSize: 13, fontWeight: '600',
            }}>{item.arrow}  {item.label}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{
              color: INK, fontSize: 20, fontWeight: '700',
              fontVariant: ['tabular-nums'],
            }}>{money.full(item.amount)}</Text>
          </View>
        ))}
      </View>

      <View style={{
        flex: 1,
        minHeight: 0,
        gap: 6,
        justifyContent: 'center',
        backgroundColor: PAPER,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: PAPER_EDGE,
        padding: 12,
      }}>
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1, color: INK, fontSize: 17, fontWeight: '600' }}>{monthLabel}</Text>
          {[-1, 1].map(by => (
            <Pressable key={by} onPress={() => moveMonth(by)} accessibilityRole="button"
              accessibilityLabel={by < 0 ? (vi ? 'Tháng trước' : 'Previous month') : (vi ? 'Tháng sau' : 'Next month')}
              style={{ width: 42, height: 38, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: INK, fontSize: 25 }}>{by < 0 ? '‹' : '›'}</Text>
            </Pressable>
          ))}
        </View>

        <DashedRule color={PAPER_EDGE} />

        <View style={{ flexDirection: 'row' }}>
          {weekdays.map((label, i) => (
            <Text key={i} numberOfLines={1} style={{
              flex: 1, textAlign: 'center',
              color: MUTED, fontSize: 11,
            }}>{label}</Text>
          ))}
        </View>

        <View style={{ flex: 1, gap: 5, maxHeight: weeks * 65 }}>
          {Array.from({ length: weeks }, (_, w) => (
            <View key={w} style={{
              flex: 1, flexDirection: 'row', gap: 5,
            }}>
              {Array.from({ length: 7 }, (_, i) => {
                const date = addDays(first, w * 7 + i);
                const day = keyOf(date);
                const inMonth = date.getMonth() === anchor.getMonth();
                const chosen = day === selected;
                const total = totals.get(day);
                const photos = total?.photos ?? [];
                const photo = photos[0];
                const photoCount = total?.photoCount ?? 0;
                const fg = chosen ? BLUE : INK;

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
                      backgroundColor: chosen ? '#EBF4FF' : CELL,
                      overflow: 'hidden',
                      borderWidth: 1.5,
                      borderColor: chosen ? BLUE : 'transparent',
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
                      fontWeight: chosen ? '700' : '500',
                    }}>{date.getDate()}</Text>

                    {!photo && total && (total.income || total.expense) ? (
                      <View style={{ flexDirection: 'row', gap: 3 }}>
                        {total.income > 0 && <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: IN }} />}
                        {total.expense > 0 && <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: OUT }} />}
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          ))}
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
