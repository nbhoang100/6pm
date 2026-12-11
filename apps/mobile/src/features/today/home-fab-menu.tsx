import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  ReduceMotion,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { Symbol } from '../../ui/icons/symbol';
import type { SymbolName } from '../../ui/icons/symbols.generated';
import { PressScale } from '../../ui/primitives/press-scale';
import { body } from '../../ui/type/fonts';
import { useI18n } from '../../i18n/i18n';
import type { V2Pal } from './spendmate-v2-ui';

export interface FabMenuItem {
  readonly key: string;
  readonly label: string;
  readonly icon: SymbolName;
  readonly bg: string;
  readonly fg: string;
  readonly border: string;
  readonly onPress: () => void;
}

/**
 * The sketch's fan-out: the options spring out of the + button one after another, lowest first,
 * 70 ms apart, each rising 18 pt and growing from 40% with an overshoot ease — never a panel
 * popping in or changing size. The scrim fades with them.
 */
const FAN_DELAYS = [230, 160, 90, 20];
const FAN_EASE = Easing.bezier(0.34, 1.45, 0.45, 1);
const FAN_PITCH = 66;
/** How far the lowest option sits above the + button's bottom edge. */
const FAN_FIRST = 72;

function FabOption({
  item,
  delay,
  pal,
}: {
  readonly item: FabMenuItem;
  readonly delay: number;
  readonly pal: V2Pal;
}) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withDelay(
      delay,
      withTiming(1, {
        duration: 380,
        easing: FAN_EASE,
        reduceMotion: ReduceMotion.System,
      }),
    );
    return () => cancelAnimation(progress);
  }, [delay, progress]);
  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: 18 * (1 - progress.value) }, { scale: 0.4 + 0.6 * progress.value }],
  }));
  return (
    <>
      <Animated.View style={style}>
        <View
          style={{
            backgroundColor: pal.surface,
            borderWidth: 1,
            borderColor: pal.line,
            borderRadius: 999,
            paddingHorizontal: 13,
            paddingVertical: 8,
            boxShadow: pal.shadow,
          }}
        >
          <Text style={{ ...body(13, 700), color: pal.ink }}>{item.label}</Text>
        </View>
      </Animated.View>
      <Animated.View style={style}>
        <PressScale
          scaleTo={0.92}
          accessibilityRole="button"
          accessibilityLabel={item.label}
          onPress={item.onPress}
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: item.bg,
            borderWidth: 1.5,
            borderColor: item.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Symbol name={item.icon} size={22} color={item.fg} />
        </PressScale>
      </Animated.View>
    </>
  );
}

export function HomeFabMenu({
  items,
  fabBottom,
  dark,
  pal,
  onClose,
}: {
  readonly items: readonly FabMenuItem[];
  /** The + button's offset from the bottom edge, so the options stack above it. */
  readonly fabBottom: number;
  readonly dark: boolean;
  readonly pal: V2Pal;
  readonly onClose: () => void;
}) {
  const { t } = useI18n();
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', inset: 0, zIndex: 25 }}>
      <Animated.View
        entering={FadeIn.duration(250)}
        exiting={FadeOut.duration(160)}
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: dark ? 'rgba(0,0,0,.42)' : 'rgba(43,29,8,.24)',
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('v2.today.closeMenu')}
          onPress={onClose}
          style={{ position: 'absolute', inset: 0 }}
        />
      </Animated.View>
      {items.map((item, index) => (
        <View
          key={item.key}
          style={{
            position: 'absolute',
            right: 18,
            bottom: fabBottom + FAN_FIRST + (items.length - 1 - index) * FAN_PITCH,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <FabOption item={item} delay={FAN_DELAYS[index] ?? 0} pal={pal} />
        </View>
      ))}
    </View>
  );
}
