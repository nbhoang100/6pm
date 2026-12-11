import { useEffect } from 'react';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import {
  Canvas,
  Circle,
  Group,
  Oval,
  Path,
  Rect,
  RoundedRect,
  Skia,
  Text as SkiaText,
  matchFont,
} from '@shopify/react-native-skia';

function pathOf(d: string) {
  return Skia.Path.MakeFromSVGString(d) ?? Skia.Path.Make();
}

const DEG = Math.PI / 180;

/**
 * The yellow piggy bank holding a receipt from the item 3 sketch (128×158): coin dropping
 * into the slot, green bow on the ear, waving arm, receipt in the other hand.
 */
export function ReportPig({ width = 92 }: { readonly width?: number }) {
  const reduce = useReducedMotion();
  const bob = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    bob.value = withRepeat(
      withSequence(
        withTiming(-3, { duration: 1400, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
    );
    return () => cancelAnimation(bob);
  }, [bob, reduce]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value }] }));
  const height = (width * 158) / 128;
  const font = matchFont({ fontFamily: 'System', fontSize: 10, fontWeight: '800' });
  return (
    <Animated.View
      style={[{ width, height }, style]}
      accessibilityLabel="Heo vàng SpendMate cầm hóa đơn"
    >
      <Canvas style={{ width, height }}>
        <Group transform={[{ scale: width / 128 }]}>
          <Oval x={26} y={145.5} width={72} height={9} color="#16241a" opacity={0.1} />
          <Path
            path={pathOf('M104 92 q11 -1 9 -10 q-1 -6 -7 -5')}
            color="#f0a92e"
            style="stroke"
            strokeWidth={4}
            strokeCap="round"
          />
          <Circle cx={64} cy={25} r={11} color="#ffc93c" />
          <Circle cx={64} cy={25} r={7.8} color="#ffd964" />
          <SkiaText x={61} y={29} text="đ" font={font} color="#a86e00" />
          <Path path={pathOf('M34 62 Q25 43 40 39 Q51 43 48 58 Q41 66 34 62Z')} color="#f0a92e" />
          <Path path={pathOf('M37 58 Q33 47 40 45 Q46 48 44 56 Q40 60 37 58Z')} color="#ffd964" />
          <Path path={pathOf('M94 62 Q103 43 88 39 Q77 43 80 58 Q87 66 94 62Z')} color="#f0a92e" />
          <Path path={pathOf('M91 58 Q95 47 88 45 Q82 48 84 56 Q88 60 91 58Z')} color="#ffd964" />
          <Oval x={21} y={56} width={86} height={84} color="#ffc93c" />
          <Oval x={32} y={74} width={64} height={62} color="#ffd964" />
          <RoundedRect x={53} y={55} width={22} height={5.5} r={2.75} color="#a86e00" />
          <Group transform={[{ rotate: 14 * DEG }]} origin={{ x: 95, y: 54 }}>
            <Path path={pathOf('M95 54 L85 48.5 L85 59.5 Z')} color="#22a35a" />
            <Path path={pathOf('M95 54 L105 48.5 L105 59.5 Z')} color="#22a35a" />
            <Circle cx={95} cy={54} r={3.2} color="#178a49" />
          </Group>
          <Path
            path={pathOf('M26 96 Q8 88 11 65')}
            color="#f0a92e"
            style="stroke"
            strokeWidth={10}
            strokeCap="round"
          />
          <Circle cx={11} cy={62} r={6.5} color="#ffc93c" />
          <Circle cx={49} cy={90} r={3.6} color="#20301f" />
          <Circle cx={79} cy={90} r={3.6} color="#20301f" />
          <Circle cx={50.3} cy={88.6} r={1.25} color="#ffffff" />
          <Circle cx={80.3} cy={88.6} r={1.25} color="#ffffff" />
          <Oval x={52} y={93.5} width={24} height={17} color="#ffdf8e" />
          <Oval
            x={52}
            y={93.5}
            width={24}
            height={17}
            color="#f0a92e"
            style="stroke"
            strokeWidth={1.5}
          />
          <Oval x={57.7} y={99.3} width={3.6} height={5.4} color="#b97e10" />
          <Oval x={66.7} y={99.3} width={3.6} height={5.4} color="#b97e10" />
          <Path
            path={pathOf('M57 116 Q64 121.5 71 116')}
            color="#a86e00"
            style="stroke"
            strokeWidth={2.4}
            strokeCap="round"
          />
          <Oval x={33.5} y={101.6} width={11} height={6.8} color="#ff9d7a" opacity={0.65} />
          <Oval x={83.5} y={101.6} width={11} height={6.8} color="#ff9d7a" opacity={0.65} />
          <Path
            path={pathOf('M100 104 Q108 106 106 114')}
            color="#f0a92e"
            style="stroke"
            strokeWidth={9}
            strokeCap="round"
          />
          <Group transform={[{ rotate: 7 * DEG }]} origin={{ x: 106, y: 120 }}>
            <Path
              path={pathOf(
                'M92 100 h28 v36 l-3.5 -2.8 L113 136 l-3.5 -2.8 L106 136 l-3.5 -2.8 L99 136 l-3.5 -2.8 L92 136 Z',
              )}
              color="#ffffff"
            />
            <Path
              path={pathOf(
                'M92 100 h28 v36 l-3.5 -2.8 L113 136 l-3.5 -2.8 L106 136 l-3.5 -2.8 L99 136 l-3.5 -2.8 L92 136 Z',
              )}
              color="#e0d9c4"
              style="stroke"
              strokeWidth={1.2}
            />
            <Rect x={97} y={107} width={18} height={3} color="#c9cfc4" />
            <Rect x={97} y={114} width={13} height={3} color="#c9cfc4" />
            <RoundedRect x={97} y={121} width={18} height={3.4} r={1.7} color="#e5484d" />
          </Group>
          <Circle cx={103} cy={105} r={6} color="#ffc93c" />
          <Oval x={35} y={136.5} width={22} height={11} color="#f0a92e" />
          <Oval x={71} y={136.5} width={22} height={11} color="#f0a92e" />
        </Group>
      </Canvas>
    </Animated.View>
  );
}
