import { Text } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';

import { Symbol } from '../../ui/icons/symbol';
import { PressScale } from '../../ui/primitives/press-scale';
import { useTheme } from '../../ui/theme/theme';
import { body, display } from '../../ui/type/fonts';
import { HEADING_BREAKS, headingWords } from '../../ui/type/word-fit-text';

/** The bubble pops with the design's springy `cubic-bezier(.2,1.6,.4,1)`. */
const pop = ZoomIn.springify().damping(9).stiffness(220);

export function SortedStep({
  title,
  sub,
  undoLabel,
  canUndo,
  onUndo,
}: {
  readonly title: string;
  readonly sub: string;
  readonly undoLabel: string;
  readonly canUndo: boolean;
  readonly onUndo: () => void;
}) {
  const { palette } = useTheme();
  return (
    <Animated.View
      entering={FadeIn.duration(300)}
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 14,
        paddingBottom: 40,
      }}
    >
      <Animated.View
        entering={pop}
        style={{
          width: 104,
          height: 104,
          borderRadius: 52,
          backgroundColor: palette.accent,
          boxShadow: `0 18px 40px ${palette.accentGlow}, inset 0 1px 0 rgba(255,255,255,.5)`,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Symbol name="check" size={56} weight={600} color={palette.accentFg} />
      </Animated.View>
      <Animated.Text
        {...HEADING_BREAKS}
        entering={FadeInDown.delay(150).duration(400)}
        style={{ ...display(42, 500, -0.01), color: palette.ink, paddingTop: 8 }}
      >
        {headingWords(title)}
      </Animated.Text>
      <Animated.Text
        entering={FadeInDown.delay(250).duration(400)}
        style={{ ...body(15), color: palette.inkSoft }}
      >
        {sub}
      </Animated.Text>
      {canUndo ? (
        <PressScale
          onPress={onUndo}
          style={{
            marginTop: 10,
            height: 36,
            paddingLeft: 10,
            paddingRight: 14,
            borderRadius: 99,
            backgroundColor: palette.glass,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <Symbol name="undo" size={18} color={palette.ink} />
          <Text style={{ ...body(14, 600), color: palette.ink }}>{undoLabel}</Text>
        </PressScale>
      ) : null}
    </Animated.View>
  );
}
