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
import { Canvas, Circle, Group, Oval, Path, Skia } from '@shopify/react-native-skia';

function pathOf(d: string) {
  return Skia.Path.MakeFromSVGString(d) ?? Skia.Path.Make();
}

/** The yellow piggy bank holding a receipt from the original item 3 sketch. */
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
  const height = (width * 112) / 128;
  return (
    <Animated.View
      style={[{ width, height }, style]}
      accessibilityLabel="Heo vàng SpendMate cầm hóa đơn"
    >
      <Canvas style={{ width, height }}>
        <Group transform={[{ scale: width / 128 }]}>
          <Oval x={24} y={98} width={82} height={12} color="rgba(124,77,2,.16)" />
          <Path
            path={pathOf('M18 58 C4 52 4 38 15 35 C7 42 10 51 20 52')}
            color="#e8890c"
            style="stroke"
            strokeWidth={5}
            strokeCap="round"
          />
          <Oval x={28} y={34} width={76} height={66} color="#ffd166" />
          <Oval x={42} y={58} width={50} height={38} color="#fff0cf" />
          <Path path={pathOf('M42 40 L34 18 L58 29 Z')} color="#ffc93c" />
          <Path path={pathOf('M88 40 L96 18 L72 29 Z')} color="#ffc93c" />
          <Path path={pathOf('M44 36 L40 25 L52 31 Z')} color="#ffb3a7" />
          <Path path={pathOf('M86 36 L90 25 L78 31 Z')} color="#ffb3a7" />
          <Circle cx={65} cy={52} r={31} color="#ffe08a" />
          <Oval x={40} y={58} width={15} height={9} color="rgba(255,157,138,.75)" />
          <Oval x={76} y={58} width={15} height={9} color="rgba(255,157,138,.75)" />
          <Circle cx={54} cy={48} r={3.4} color="#59360a" />
          <Circle cx={77} cy={48} r={3.4} color="#59360a" />
          <Oval x={56} y={54} width={19} height={14} color="#ffb3a7" />
          <Circle cx={61} cy={61} r={2.2} color="#c75b6b" />
          <Circle cx={70} cy={61} r={2.2} color="#c75b6b" />
          <Path
            path={pathOf('M58 30 h15')}
            color="#a86e00"
            style="stroke"
            strokeWidth={4}
            strokeCap="round"
          />
          <Circle cx={65} cy={18} r={11} color="#ffe066" />
          <Circle cx={65} cy={18} r={11} color="#e8890c" style="stroke" strokeWidth={2.5} />
          <Path
            path={pathOf('M61 13 q4 -3 8 0 M61 23 q4 3 8 0')}
            color="#a86e00"
            style="stroke"
            strokeWidth={2}
            strokeCap="round"
          />
          <Oval x={38} y={94} width={20} height={12} color="#f2a93b" />
          <Oval x={74} y={94} width={20} height={12} color="#f2a93b" />
          <Path
            path={pathOf('M88 62 h28 v38 l-5 -4 -5 4 -5 -4 -5 4 -4 -4 -4 4 Z')}
            color="#fffdf6"
          />
          <Path
            path={pathOf('M88 62 h28 v38 l-5 -4 -5 4 -5 -4 -5 4 -4 -4 -4 4 Z')}
            color="#eadfc6"
            style="stroke"
            strokeWidth={2}
          />
          <Path
            path={pathOf('M94 72 h16 M94 80 h16 M94 88 h10')}
            color="#c9a86a"
            style="stroke"
            strokeWidth={3}
            strokeCap="round"
          />
          <Oval x={82} y={72} width={18} height={24} color="#ffd166" />
          <Path path={pathOf('M91 27 L105 18 L104 34 Z')} color="#22A35A" />
          <Path path={pathOf('M91 27 L79 17 L79 34 Z')} color="#178A49" />
          <Circle cx={91} cy={27} r={5} color="#22A35A" />
          <Path
            path={pathOf(
              'M12 24 l2.4 6.4 6.4 2.4 -6.4 2.4 -2.4 6.4 -2.4 -6.4 -6.4 -2.4 6.4 -2.4 Z',
            )}
            color="#f6bd60"
          />
        </Group>
      </Canvas>
    </Animated.View>
  );
}
