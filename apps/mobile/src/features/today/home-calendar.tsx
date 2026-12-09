import { useCallback, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { readSpendsBetween, useStoreQuery } from '../../data/diary-queries';
import { useMoney } from '../../data/money-provider';
import { useI18n } from '../../i18n/i18n';
import { useScreenActive } from '../../ui/sky/screen-activity';
import { useMoneyFormat } from '../../money/use-money-format';
import { Symbol } from '../../ui/icons/symbol';

const EMPTY: Awaited<ReturnType<typeof readSpendsBetween>> = [];
const IN = '#16A34A';
const OUT = '#DC2626';
const INK = '#171717';
const MUTED = '#8E8E93';
const CELL = '#F5F5F7';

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
    }),
    [from, to, rangeKey],
  );

  const result = useStoreQuery(query, undefined, active);
  const spends = result?.rangeKey === rangeKey
    ? result.spends : EMPTY;

  const totals = useMemo(() => {
    const map = new Map<string, { income: number; expense: number }>();
    for (const spend of spends) {
      if (spend.status !== 'kept') continue;
      const row = map.get(spend.day) ?? { income: 0, expense: 0 };
      if (spend.direction === 'in') row.income += Math.abs(spend.amount);
      else row.expense += Math.abs(spend.amount);
      map.set(spend.day, row);
    }
    return map;
  }, [spends]);

  const selectedTotals = totals.get(selected) ?? {
    income: 0, expense: 0,
  };

  const vi = language === 'vi';
  const weekday = new Intl.DateTimeFormat(language, {
    weekday: 'long',
  }).format(base);
  const dateLabel = new Intl.DateTimeFormat(language, {
    day: 'numeric', month: 'long', year: 'numeric',
  }).format(base);
  const monthLabel = new Intl.DateTimeFormat(language, {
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
      <View style={{ alignItems: 'center', gap: 3 }}>
        <Text style={{
          color: MUTED, fontSize: 13, fontWeight: '500',
        }}>{weekday}</Text>
        <Text style={{
          color: INK, fontSize: 22, fontWeight: '700',
        }}>{dateLabel}</Text>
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
            borderRadius: 18,
            backgroundColor: CELL,
            padding: 13,
            gap: 8,
          }}>
            <Text style={{
              color: item.color, fontSize: 13, fontWeight: '600',
            }}>{item.arrow}  {item.label}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{
              color: INK, fontSize: 25, fontWeight: '700',
              fontVariant: ['tabular-nums'],
            }}>{money.short(item.amount)}</Text>
          </View>
        ))}
      </View>

      <View style={{ flex: 1, minHeight: 0, gap: 6 }}>
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          {[-1, 0, 1].map(by => (
            <Pressable
              key={by}
              accessibilityRole="button"
              accessibilityLabel={by === 0
                ? (vi ? 'Về hôm nay' : 'Back to today')
                : by < 0
                  ? (vi ? 'Tháng trước' : 'Previous month')
                  : (vi ? 'Tháng sau' : 'Next month')}
              onPress={() => by === 0
                ? setPicked(null) : moveMonth(by)}
              style={{
                minWidth: 36, height: 36,
                borderRadius: 18,
                backgroundColor: by === 0 ? '#FFFFFF' : CELL,
                justifyContent: 'center', alignItems: 'center',
              }}
            >
              <Text style={{
                color: INK,
                fontSize: by === 0 ? 16 : 25,
                fontWeight: '600',
              }}>{by === 0 ? monthLabel : by < 0 ? '‹' : '›'}</Text>
            </Pressable>
          ))}
        </View>

        <View style={{ flexDirection: 'row' }}>
          {weekdays.map((label, i) => (
            <Text key={i} numberOfLines={1} style={{
              flex: 1, textAlign: 'center',
              color: MUTED, fontSize: 11,
            }}>{label}</Text>
          ))}
        </View>

        <View style={{ flex: 1, gap: 3 }}>
          {Array.from({ length: weeks }, (_, w) => (
            <View key={w} style={{
              flex: 1, flexDirection: 'row', gap: 3,
            }}>
              {Array.from({ length: 7 }, (_, i) => {
                const date = addDays(first, w * 7 + i);
                const day = keyOf(date);
                const inMonth = date.getMonth() === anchor.getMonth();
                const chosen = day === selected;
                const total = totals.get(day);
                const fg = chosen ? '#FFFFFF' : INK;

                return (
                  <Pressable
                    key={day}
                    disabled={!inMonth}
                    accessibilityRole="button"
                    accessibilityState={{ selected: chosen }}
                    accessibilityLabel={day}
                    onPress={() => setPicked(day)}
                    style={{
                      flex: 1, minWidth: 0,
                      borderRadius: 11,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: chosen ? INK : '#FFFFFF',
                      opacity: inMonth ? 1 : 0,
                      gap: 2,
                    }}
                  >
                    <Text style={{
                      color: fg,
                      fontSize: 13,
                      fontWeight: chosen ? '700' : '500',
                    }}>{date.getDate()}</Text>

                    {total?.income ? (
                      <Text numberOfLines={1} adjustsFontSizeToFit
                        style={{
                          color: chosen ? '#FFFFFF' : IN,
                          fontSize: 9, fontWeight: '600',
                        }}>+{money.short(total.income)}</Text>
                    ) : null}

                    {total?.expense ? (
                      <Text numberOfLines={1} adjustsFontSizeToFit
                        style={{
                          color: chosen ? '#FFFFFF' : OUT,
                          fontSize: 9, fontWeight: '600',
                        }}>{money.short(total.expense)}</Text>
                    ) : null}

                    {!total?.income && !total?.expense ? (
                      <Text style={{
                        color: chosen ? '#FFFFFF' : '#C7C7CC',
                        fontSize: 15,
                      }}>⊕</Text>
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
            label: t('home.quick.expense'),
            icon: 'remove',
            color: OUT,
            face: 'out',
          },
          {
            label: t('home.quick.photo'),
            icon: 'photo_camera',
            color: INK,
            face: 'photo',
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
              minHeight: 62,
              backgroundColor: CELL,
              borderRadius: 15,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              opacity: pressed ? 0.65 : 1,
            })}
          >
            <Symbol name={item.icon} size={25} color={item.color} />
            <Text style={{
              color: INK, fontSize: 12, fontWeight: '600',
            }}>{item.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
