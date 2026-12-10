import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import type { MoneyParts } from '@6pm/domain';
import { moneyInInk } from '@6pm/theme';

import { DashedRule } from '../../ui/dashed-rule';
import { FitWidth } from '../../ui/layout/fit-width';
import { easeOut } from '../../ui/motion/curves';
import { useTheme } from '../../ui/theme/theme';
import { display, leading, mono, tabular } from '../../ui/type/fonts';
import { AmountText } from './amount-text';

export const TICKET_PAPER = '#fbf7ef';
/** The hint leaves as the first digit lands. */
const HINT_OUT_MS = 120;

/**
 * One face of the ticket at the top of Quick add: a little receipt being written as you type —
 * number and time on one line, the amount and a mono line under it. The category is picked
 * from the icon row below the ticket, not on it.
 */
export function QuickTicket({
  heading,
  stamp,
  onStamp,
  amount,
  typed,
  hint,
  line,
  incoming = false,
  onPhoto = false,
}: {
  readonly onPhoto?: boolean;
  readonly heading: string;
  readonly stamp: string;
  readonly onStamp?: () => void;
  readonly amount: number;
  /** The amount as typed: "45.000₫", "$12.5", or abroad "฿640" with home in the line. */
  readonly typed: MoneyParts;
  /** Under the amount while nothing is typed; it fades as the first digit lands. */
  readonly hint: string;
  /** Under the amount once something is typed. */
  readonly line: string;
  /** Money in: the amount prints green, with its "+". */
  readonly incoming?: boolean;
}) {
  const { palette } = useTheme();
  const INK = onPhoto ? '#ffffff' : palette.ink;
  const SOFT = onPhoto ? '#ffffffbb' : palette.inkSoft;
  const LINE = SOFT;
  const typing = amount > 0;
  const hinted = useSharedValue(typing ? 0 : 1);
  useEffect(() => {
    hinted.set(
      withTiming(typing ? 0 : 1, {
        duration: HINT_OUT_MS,
        easing: easeOut,
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [typing, hinted]);
  const hintStyle = useAnimatedStyle(() => ({ opacity: hinted.get() }));
  const mono11 = { ...mono(11.5), color: LINE, textAlign: 'center' as const };

  return (
    <View>
      <View
        style={{
          // The paper casts the shadow, not its torn edges, which would show it between the teeth.

          backgroundColor: onPhoto ? 'transparent' : palette.chipBg,
          borderRadius: 20,
          paddingTop: 14,
          paddingHorizontal: 18,
          paddingBottom: 12,
          gap: 10,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <Text
            numberOfLines={1}
            style={{
              ...mono(10.5, 400, 0.14),
              color: SOFT,
              textTransform: 'uppercase',
              flexShrink: 1,
            }}
          >
            {heading}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={onStamp}
            hitSlop={8}
          >
          <Text
            numberOfLines={1}
            style={{
              ...mono(10.5, 400, 0.14),
              color: SOFT,
              textTransform: 'uppercase',
              flexShrink: 0,
              textAlign: 'right',
            }}
          >
            {stamp} ▾
          </Text>
          </Pressable>
        </View>
        <View style={{ alignItems: 'center', gap: 3, paddingVertical: 2 }}>
          <FitWidth height={60} align="center">
            <AmountText
              parts={typed}
              numberOfLines={1}
              style={{
                ...leading(display(60 * palette.numK, 500, -0.02), 60, true),
                ...tabular,
                color: onPhoto ? INK : incoming ? moneyInInk.paper : INK,
                opacity: amount > 0 ? 1 : 0.35,
              }}
            />
          </FitWidth>
          {/* The hint and the line share one row of one line, so typing never moves the sheet. */}
          <View style={{ alignSelf: 'stretch', minHeight: 16, justifyContent: 'center' }}>
            <Text numberOfLines={1} style={{ ...mono11, opacity: typing ? 1 : 0 }}>
              {line}
            </Text>
            <Animated.View
              pointerEvents="none"
              style={[{ position: 'absolute', left: 0, right: 0 }, hintStyle]}
            >
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={mono11}>
                {hint}
              </Text>
            </Animated.View>
          </View>
        </View>
        <DashedRule color={onPhoto ? "#ffffff44" : "rgba(35,26,36,.18)"} width={1.5} />
      </View>
    </View>
  );
}
