import { Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';

import { useI18n } from '../../i18n/i18n';
import { Symbol } from '../../ui/icons/symbol';
import type { SymbolName } from '../../ui/icons/symbols.generated';
import { PressScale } from '../../ui/primitives/press-scale';
import { body } from '../../ui/type/fonts';
import type { OnboardingPalette } from './onboarding-palette';
import { shownIndex, SHOWN_STEPS } from './use-onboarding';

function Dot({
  current,
  filled,
  pal,
}: {
  readonly current: boolean;
  readonly filled: boolean;
  readonly pal: OnboardingPalette;
}) {
  const dot = useAnimatedStyle(() => ({
    width: withTiming(current ? 20 : 7, { duration: 250 }),
    backgroundColor: withTiming(filled ? pal.ink : '#D8CFBA', {
      duration: 250,
    }),
  }));
  return <Animated.View style={[{ height: 7, borderRadius: 999 }, dot]} />;
}

/**
 * Back, a dot per step and Skip, in one 44 pt row. Hidden controls keep their place. `ahead`
 * fills that many more dots (the first catch landing fills the next step's).
 */
export function OnboardingHeader({
  step,
  pal,
  showSkip,
  onBack,
  onSkip,
  ahead = 0,
}: {
  readonly step: number;
  readonly pal: OnboardingPalette;
  readonly showSkip: boolean;
  readonly onBack: () => void;
  readonly onSkip: () => void;
  readonly ahead?: number;
}) {
  const { t } = useI18n();
  const canGoBack = step > 0;
  const back = useAnimatedStyle(() => ({
    opacity: withTiming(canGoBack ? 1 : 0, { duration: 300 }),
  }));
  const skip = useAnimatedStyle(() => ({
    opacity: withTiming(showSkip ? 1 : 0, { duration: 300 }),
  }));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}>
      <Animated.View style={back} pointerEvents={canGoBack ? 'auto' : 'none'}>
        <PressScale
          scaleTo={0.92}
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={t('onboarding.back')}
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: '#FFFDF6',
            borderWidth: 1,
            borderColor: '#E7DDC8',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Symbol name="arrow_back" size={22} color={pal.ink} />
        </PressScale>
      </Animated.View>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t('onboarding.progress', {
          step: shownIndex(step) + 1,
          total: SHOWN_STEPS,
        })}
        style={{
          flex: 1,
          flexDirection: 'row',
          gap: 8,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        {Array.from({ length: SHOWN_STEPS }, (_, k) => (
          <Dot
            key={k}
            current={k === shownIndex(step)}
            filled={k <= shownIndex(step) + ahead}
            pal={pal}
          />
        ))}
      </View>
      <Animated.View style={skip} pointerEvents={showSkip ? 'auto' : 'none'}>
        <PressScale
          scaleTo={0.92}
          onPress={onSkip}
          accessibilityRole="button"
          style={{ minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={{ ...body(15, 600), color: pal.inkSoft }}>{t('onboarding.skip')}</Text>
        </PressScale>
      </Animated.View>
    </View>
  );
}

/** The wide button at the foot of each step. The last step's is the warm accent. */
export function OnboardingCta({
  label,
  icon,
  hot,
  pal,
  onPress,
  dim = false,
}: {
  readonly label: string;
  readonly icon: SymbolName;
  readonly hot: boolean;
  readonly pal: OnboardingPalette;
  readonly onPress: () => void;
  /** Nothing to go on with yet: the button is dim and does nothing. */
  readonly dim?: boolean;
}) {
  const bg = hot ? pal.accent : pal.btnBg;
  const fg = hot ? pal.onAccent : pal.btnFg;
  const fill = useAnimatedStyle(() => ({
    backgroundColor: withTiming(bg, { duration: 400 }),
    opacity: withTiming(dim ? 0.35 : 1, { duration: 200 }),
  }));
  return (
    <PressScale
      scaleTo={dim ? 1 : 0.97}
      onPress={dim ? () => undefined : onPress}
      accessibilityRole="button"
      accessibilityState={{ disabled: dim }}
      style={{ marginTop: 16, flexShrink: 0 }}
    >
      <Animated.View
        style={[
          {
            height: 58,
            borderRadius: 99,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            boxShadow: hot ? pal.accentShadow : 'none',
          },
          fill,
        ]}
      >
        <Text style={{ ...body(17, 700), color: fg }}>{label}</Text>
        <Symbol name={icon} size={20} color={fg} />
      </Animated.View>
    </PressScale>
  );
}
