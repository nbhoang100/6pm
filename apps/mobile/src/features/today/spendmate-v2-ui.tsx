import { useEffect } from 'react';
import { Text, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  Canvas,
  Circle,
  Group,
  LinearGradient,
  Oval,
  Path,
  Skia,
  Text as SkiaText,
  matchFont,
  vec,
} from '@shopify/react-native-skia';

import type { CategoryRow } from '@6pm/domain';

import { useI18n } from '../../i18n/i18n';
import { Symbol, isSymbolName } from '../../ui/icons/symbol';
import { PressScale } from '../../ui/primitives/press-scale';
import { body } from '../../ui/type/fonts';
import { specForCategory, type AmountKey, type V2CategorySpec } from './home-v2-model';

export const V2_LIGHT = {
  bg: '#FAF5EC',
  surface: '#FFFDF6',
  surface2: '#F1E7D2',
  surface3: '#FBF5E7',
  ink: '#2B1D08',
  ink2: '#7A6748',
  ink3: '#AE9A72',
  line: '#EADFC6',
  track: '#ECE3CB',
  amber: '#dd8a0b',
  amber2: '#f6bd60',
  amberDeep: '#b96e04',
  amberSoft: '#FCEFD2',
  red: '#e5484d',
  chip: '#F3EBD8',
  gradient: 'linear-gradient(140deg,#eda427,#dd8a0b 55%,#b96e04)',
  cardGradient: 'linear-gradient(145deg,#FFF7E0,#FFE9BE 58%,#FFDFA8)',
  shadow: '0 14px 32px rgba(120,80,10,.12)',
};
export const V2_DARK = {
  ...V2_LIGHT,
  bg: '#171106',
  surface: '#241A0D',
  surface2: '#32240F',
  surface3: '#1F1608',
  ink: '#F7EBD2',
  ink2: '#C4A97A',
  ink3: '#8A744C',
  line: '#3A2C15',
  track: '#383126',
  amber: '#f0a832',
  amberDeep: '#f6bd60',
  amberSoft: '#3A2A10',
  chip: '#32240F',
  gradient: 'linear-gradient(140deg,#c07f10,#9a6203 55%,#7c4d02)',
  cardGradient: 'linear-gradient(145deg,#38270E,#2A1D0A 58%,#241A0D)',
  shadow: '0 14px 32px rgba(0,0,0,.35)',
};
export type V2Pal = typeof V2_LIGHT;
export const v2Pal = (dark: boolean): V2Pal => (dark ? V2_DARK : V2_LIGHT);

function pathOf(d: string) {
  return Skia.Path.MakeFromSVGString(d) ?? Skia.Path.Make();
}

/** The orange coin-hugging cat of the sketch: upright ears, pink cheeks, closed eyes. */
export function V2Cat({
  width,
  burstKey = 0,
  openEyes = false,
  smile = false,
  crowned = false,
}: {
  readonly width: number;
  readonly burstKey?: number;
  /** Open eyes (the Pro banner cat) instead of the usual closed happy eyes. */
  readonly openEyes?: boolean;
  /** A smiling open mouth (the 6.0.2 home cat) instead of the usual small mouth. */
  readonly smile?: boolean;
  /** The gold crown with pink/teal/purple gems, worn tilted (the Pro banner cat). */
  readonly crowned?: boolean;
}) {
  const { t } = useI18n();
  const reduce = useReducedMotion();
  const bob = useSharedValue(0);
  const jump = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    bob.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 1300, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1300, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
    );
    return () => cancelAnimation(bob);
  }, [bob, reduce]);
  useEffect(() => {
    if (!burstKey || reduce) return;
    jump.value = withSequence(
      withSpring(-14, { damping: 7, stiffness: 260 }),
      withSpring(0, { damping: 9, stiffness: 220 }),
    );
  }, [burstKey, jump, reduce]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: bob.value + jump.value }],
  }));
  const height = (width * 158) / 128;
  const font = matchFont({ fontFamily: 'System', fontSize: 17, fontWeight: '900' });
  return (
    <Animated.View style={[{ width, height }, style]} accessibilityLabel={t('v2.common.catLabel')}>
      <Canvas style={{ width, height }}>
        <Group transform={[{ scale: width / 128 }]}>
          <Oval x={26} y={141} width={76} height={14} color="rgba(124,77,2,.18)" />
          <Path
            path={pathOf('M92 126 C112 124 118 104 108 92 C118 108 112 134 94 138 Z')}
            color="#f2a93b"
          />
          <Oval x={30} y={74} width={68} height={76} color="#ffbe3d" />
          <Oval x={42} y={90} width={44} height={56} color="#fff0cf" />
          <Path path={pathOf('M34 42 L28 12 L56 28 Z')} color="#ffc93c" />
          <Path path={pathOf('M94 42 L100 12 L72 28 Z')} color="#ffc93c" />
          <Path path={pathOf('M37 36 L34 20 L49 29 Z')} color="#ffb3a7" />
          <Path path={pathOf('M91 36 L94 20 L79 29 Z')} color="#ffb3a7" />
          <Circle cx={64} cy={54} r={36} color="#ffd166" />
          <Path
            path={pathOf('M52 24 q3 7 0 12 M64 20 q3 7 0 12 M76 24 q3 7 0 12')}
            color="#e8890c"
            style="stroke"
            strokeWidth={4}
            strokeCap="round"
          />
          <Oval x={32} y={61} width={16} height={10} color="rgba(255,157,138,.8)" />
          <Oval x={80} y={61} width={16} height={10} color="rgba(255,157,138,.8)" />
          {openEyes ? (
            <>
              <Oval x={42.8} y={50.2} width={10.4} height={13.6} color="#2b1d08" />
              <Oval x={74.8} y={50.2} width={10.4} height={13.6} color="#2b1d08" />
              <Circle cx={49.8} cy={54.2} r={1.9} color="#ffffff" />
              <Circle cx={81.8} cy={54.2} r={1.9} color="#ffffff" />
              <Circle cx={46.4} cy={59.6} r={1} color="#ffffff" opacity={0.85} />
              <Circle cx={78.4} cy={59.6} r={1} color="#ffffff" opacity={0.85} />
            </>
          ) : (
            <Path
              path={pathOf('M42 54 q7 6 14 0 M72 54 q7 6 14 0')}
              color="#59360a"
              style="stroke"
              strokeWidth={3.6}
              strokeCap="round"
            />
          )}
          <Path path={pathOf('M59 63 h10 l-5 6 Z')} color="#e86a7a" />
          {smile ? (
            <Path
              path={pathOf('M57 70 Q64 77 71 70')}
              color="#8a5a12"
              style="stroke"
              strokeWidth={2.7}
              strokeCap="round"
            />
          ) : (
            <Path
              path={pathOf('M64 69 q0 6 -7 6 M64 69 q0 6 7 6')}
              color="#8a5a12"
              style="stroke"
              strokeWidth={2.4}
              strokeCap="round"
            />
          )}
          <Path
            path={pathOf('M24 62 h16 M26 70 l14 -3 M104 62 H88 M102 70 l-14 -3')}
            color="#8a5a12"
            style="stroke"
            strokeWidth={2}
            strokeCap="round"
          />
          <Oval x={29} y={139} width={26} height={14} color="#f2a93b" />
          <Oval x={73} y={139} width={26} height={14} color="#f2a93b" />
          <Circle cx={64} cy={116} r={20} color="#ffe066" />
          <Circle cx={64} cy={116} r={20} color="#e8890c" style="stroke" strokeWidth={3} />
          <Circle cx={64} cy={116} r={15} color="#f2b705" style="stroke" strokeWidth={2} />
          <SkiaText x={58} y={122} text="đ" font={font} color="#a86e00" />
          <Oval x={31} y={96} width={22} height={32} color="#ffd166" />
          <Oval x={75} y={96} width={22} height={32} color="#ffd166" />
          {crowned ? (
            <Group
              transform={[
                { translateX: 64 },
                { translateY: 34 },
                { rotate: -7 },
                { translateX: -64 },
                { translateY: -34 },
              ]}
            >
              <Path
                path={pathOf('M40 46 L36 17 L52 31 L64 9 L76 31 L92 17 L88 46 Q64 54 40 46Z')}
                color="#fbbf24"
              />
              <Path
                path={pathOf('M40 46 L36 17 L52 31 L64 9 L76 31 L92 17 L88 46 Q64 54 40 46Z')}
                color="#b45309"
                style="stroke"
                strokeWidth={2.4}
                strokeJoin="round"
              />
              <Path
                path={pathOf('M64 9 L76 31 L88 46 Q76 50 64 50Z')}
                color="#f59e0b"
                opacity={0.55}
              />
              <Path path={pathOf('M40 46 Q64 54 88 46 L87 52 Q64 60 41 52Z')} color="#f59e0b" />
              <Path
                path={pathOf('M40 46 Q64 54 88 46 L87 52 Q64 60 41 52Z')}
                color="#b45309"
                style="stroke"
                strokeWidth={2.2}
                strokeJoin="round"
              />
              <Circle cx={36} cy={14} r={4.2} color="#fde68a" />
              <Circle cx={36} cy={14} r={4.2} color="#b45309" style="stroke" strokeWidth={2} />
              <Circle cx={64} cy={6.5} r={4.8} color="#fde68a" />
              <Circle cx={64} cy={6.5} r={4.8} color="#b45309" style="stroke" strokeWidth={2} />
              <Circle cx={92} cy={14} r={4.2} color="#fde68a" />
              <Circle cx={92} cy={14} r={4.2} color="#b45309" style="stroke" strokeWidth={2} />
              <Path path={pathOf('M64 30 L70 38 L64 47 L58 38Z')} color="#ec4899" />
              <Path
                path={pathOf('M64 30 L70 38 L64 47 L58 38Z')}
                color="#9d174d"
                style="stroke"
                strokeWidth={1.6}
                strokeJoin="round"
              />
              <Circle cx={49} cy={42} r={3.6} color="#2dd4bf" />
              <Circle cx={49} cy={42} r={3.6} color="#0f766e" style="stroke" strokeWidth={1.5} />
              <Circle cx={79} cy={42} r={3.6} color="#a855f7" />
              <Circle cx={79} cy={42} r={3.6} color="#6b21a8" style="stroke" strokeWidth={1.5} />
              <Circle cx={64} cy={53.5} r={2.2} color="#fff7e6" />
              <Circle cx={50} cy={51.5} r={1.7} color="#fff7e6" opacity={0.9} />
              <Circle cx={78} cy={51.5} r={1.7} color="#fff7e6" opacity={0.9} />
            </Group>
          ) : null}
          <Path path={pathOf('M18 34 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 Z')} color="#f6bd60" />
          <Path
            path={pathOf(
              'M110 26 l2.4 6.4 6.4 2.4 -6.4 2.4 -2.4 6.4 -2.4 -6.4 -6.4 -2.4 6.4 -2.4 Z',
            )}
            color="#f6bd60"
          />
        </Group>
      </Canvas>
    </Animated.View>
  );
}

function Heart({ index }: { readonly index: number }) {
  const reduce = useReducedMotion();
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withTiming(1, {
      duration: reduce ? 1 : 1050 + index * 45,
      easing: Easing.out(Easing.cubic),
    });
  }, [index, progress, reduce]);
  const offsets = [-52, -34, -16, 0, 18, 36, 54, -8];
  const style = useAnimatedStyle(() => ({
    opacity:
      progress.value < 0.12 ? progress.value / 0.12 : 1 - Math.max(0, progress.value - 0.55) / 0.45,
    transform: [
      { translateX: (offsets[index] ?? 0) * progress.value },
      { translateY: -86 * progress.value },
      { scale: 0.65 + progress.value * 0.55 },
      { rotate: `${(index % 2 === 0 ? -1 : 1) * 14 * progress.value}deg` },
    ],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: '50%',
          top: '42%',
          marginLeft: -11,
          zIndex: 5,
        },
        style,
      ]}
    >
      <Symbol name="favorite" size={22} fill={1} color={index % 3 === 0 ? '#f2789f' : '#ef5d8f'} />
    </Animated.View>
  );
}

export function HeartBurst({ burstKey }: { readonly burstKey: number }) {
  if (!burstKey) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0, zIndex: 5 }}>
      {Array.from({ length: 8 }, (_, index) => (
        <Heart key={`${burstKey}-${index}`} index={index} />
      ))}
    </View>
  );
}

/** One of the sketch's twinkling sparks: fades and grows in, then out, on a 2.8 s loop. */
function Spark({
  delay,
  size,
  color,
  style,
}: {
  readonly delay: number;
  readonly size: number;
  readonly color: string;
  readonly style: Pick<ViewStyle, 'top' | 'bottom' | 'left' | 'right'>;
}) {
  const reduce = useReducedMotion();
  const tw = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    tw.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.ease) }), -1, true),
    );
    return () => cancelAnimation(tw);
  }, [delay, reduce, tw]);
  const animated = useAnimatedStyle(() => ({
    opacity: reduce ? 0.85 : tw.value,
    transform: [
      { scale: reduce ? 0.8 : 0.35 + 0.65 * tw.value },
      { rotate: `${reduce ? 0 : 35 * tw.value}deg` },
    ],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', width: size, height: size }, style, animated]}
    >
      <Symbol name="auto_awesome" size={size} color={color} />
    </Animated.View>
  );
}

/**
 * “Đồng hành chi tiêu cùng bạn” in the sketch's amber–orange–pink gradient: the light slides
 * across the words over 7 s each way (the gradient is 2.2× the text wide, so its window travels),
 * the line bobs gently, and three sparks twinkle around it.
 */
export function V2Slogan({
  dark,
  size = 19,
  onAmber = false,
  wrapWidth,
}: {
  readonly dark: boolean;
  readonly size?: number;
  readonly onAmber?: boolean;
  /**
   * When given and the slogan is wider than this, it wraps onto as many lines as it
   * takes (the 6.0.2 home card's big slogan); without it the slogan stays one line.
   */
  readonly wrapWidth?: number;
}) {
  const { t } = useI18n();
  const reduce = useReducedMotion();
  const bob = useSharedValue(0);
  const shine = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    bob.value = withRepeat(
      withSequence(
        withTiming(-2.5, { duration: 1900, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1900, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
    );
    return () => cancelAnimation(bob);
  }, [bob, reduce]);
  useEffect(() => {
    if (reduce) {
      shine.value = 0.5;
      return;
    }
    shine.value = withRepeat(
      withTiming(1, { duration: 7000, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
    return () => cancelAnimation(shine);
  }, [reduce, shine]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value }] }));
  const text = t('v2.slogan');
  const font = matchFont({ fontFamily: 'System', fontSize: size, fontWeight: '900' });
  const singleWidth = Math.ceil(font.measureText(text).width) + 8;
  // One line when it fits; otherwise greedy word wrap at the given width, so the big
  // slogan reads on two or three lines instead of sliding under the cat.
  const lines =
    wrapWidth === undefined || singleWidth <= wrapWidth
      ? [text]
      : (() => {
          const words = text.split(' ');
          const out: string[] = [];
          let current = '';
          for (const word of words) {
            const next = current === '' ? word : `${current} ${word}`;
            if (font.measureText(next).width + 8 <= wrapWidth || current === '') {
              current = next;
            } else {
              out.push(current);
              current = word;
            }
          }
          if (current !== '') out.push(current);
          return out.length === 0 ? [text] : out;
        })();
  const lineHeight = size * 1.26;
  const width = Math.max(
    ...lines.map((line) => Math.ceil(font.measureText(line).width) + 8),
  );
  const height =
    lines.length === 1 ? Math.ceil(size * 1.45) : Math.ceil(size * 1.08 + (lines.length - 1) * lineHeight + size * 0.37);
  const stops = onAmber
    ? {
        colors: dark
          ? ['#FFF3D6', '#FFDF9E', '#FFC98F', '#FFB3C6', '#FFE9B8', '#FFF3D6']
          : ['#5C3A06', '#7A4A08', '#8A4B12', '#7C2D3E', '#6B4208', '#5C3A06'],
        positions: [0, 0.24, 0.46, 0.66, 0.84, 1],
      }
    : {
        colors: dark
          ? ['#f6bd60', '#f0a832', '#f2789f', '#f0a832', '#f6bd60']
          : ['#b96e04', '#dd8a0b', '#e86a7a', '#dd8a0b', '#b96e04'],
        positions: [0, 0.25, 0.5, 0.75, 1],
      };
  const gradientStart = useDerivedValue(() => vec(-1.2 * width * shine.value, 0), [shine, width]);
  const gradientEnd = useDerivedValue(
    () => vec(2.2 * width - 1.2 * width * shine.value, height),
    [height, shine, width],
  );
  const sparkColor = onAmber ? (dark ? '#FFF7E0' : '#7A4A08') : dark ? '#f6bd60' : '#dd8a0b';
  return (
    <Animated.View
      style={[{ width, height, alignItems: lines.length === 1 ? 'center' : 'flex-start' }, style]}
      accessibilityLabel={text}
    >
      <Canvas style={{ width, height }}>
        {lines.map((line, index) => (
          <SkiaText
            key={line}
            x={4}
            y={size * 1.08 + index * lineHeight}
            text={line}
            font={font}
          >
            <LinearGradient
              start={gradientStart}
              end={gradientEnd}
              colors={stops.colors}
              positions={stops.positions}
            />
          </SkiaText>
        ))}
      </Canvas>
      <Spark delay={0} size={11} color={sparkColor} style={{ top: -9, right: 6 }} />
      <Spark delay={900} size={9} color={sparkColor} style={{ bottom: -9, right: 34 }} />
      <Spark delay={1700} size={8} color={sparkColor} style={{ top: '38%', left: -11 }} />
    </Animated.View>
  );
}

export function categoryIconName(category: CategoryRow | undefined) {
  const resolved = specForCategory(category);
  return resolved?.icon ?? (category && isSymbolName(category.icon) ? category.icon : 'grid_view');
}

export function CategoryBadge({
  spec,
  category,
  dark,
  size = 42,
}: {
  readonly spec?: V2CategorySpec | undefined;
  readonly category?: CategoryRow | undefined;
  readonly dark: boolean;
  readonly size?: number;
}) {
  const pal = v2Pal(dark);
  const resolved = spec ?? specForCategory(category);
  const icon =
    resolved?.icon ?? (category && isSymbolName(category.icon) ? category.icon : 'grid_view');
  const bg = resolved ? (dark ? resolved.darkBg : resolved.lightBg) : pal.amberSoft;
  const fg = resolved ? (dark ? resolved.darkFg : resolved.lightFg) : pal.amberDeep;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.34,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Symbol name={icon} size={size * 0.52} color={fg} />
    </View>
  );
}

const KEY_ROWS: readonly (readonly AmountKey[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['000', '0', 'back'],
];

/** Compact 3-column numeric keypad: ~40px keys, no operators, no equals, no XÓA row. */
export function NumericKeypad({
  pal,
  onKey,
  compact = false,
}: {
  readonly pal: V2Pal;
  readonly onKey: (key: AmountKey) => void;
  /** Shorter keys (a photo above leaves less room in the sheet). */
  readonly compact?: boolean;
}) {
  const { t } = useI18n();
  return (
    <View style={{ gap: 6 }}>
      {KEY_ROWS.map((row) => (
        <View key={row.join('-')} style={{ flexDirection: 'row', gap: 6 }}>
          {row.map((key) => (
            <PressScale
              key={key}
              scaleTo={0.96}
              accessibilityRole="button"
              accessibilityLabel={key === 'back' ? t('v2.common.deleteDigit') : key}
              onPress={() => onKey(key)}
              style={{
                flex: 1,
                height: compact ? 33 : 40,
                borderRadius: 12,
                backgroundColor: pal.surface3,
                borderWidth: 1,
                borderColor: pal.line,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {key === 'back' ? (
                <Symbol name="backspace" size={21} color={pal.ink2} />
              ) : (
                <Text style={{ ...body(17, 700), color: pal.ink }}>{key}</Text>
              )}
            </PressScale>
          ))}
        </View>
      ))}
    </View>
  );
}

/** Hủy on the left, Lưu on the right — the synced bottom row of every input sheet. */
export function CancelSaveRow({
  pal,
  saveLabel,
  onCancel,
  onSave,
  saveDisabled = false,
}: {
  readonly pal: V2Pal;
  readonly saveLabel: string;
  readonly onCancel: () => void;
  readonly onSave: () => void;
  readonly saveDisabled?: boolean;
}) {
  const { t } = useI18n();
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <PressScale
        scaleTo={0.97}
        accessibilityRole="button"
        onPress={onCancel}
        style={{
          flex: 1,
          height: 48,
          borderRadius: 16,
          borderWidth: 1.5,
          borderColor: pal.line,
          backgroundColor: pal.surface3,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ ...body(15.5, 800), color: pal.ink }}>{t('v2.common.cancel')}</Text>
      </PressScale>
      <PressScale
        scaleTo={0.97}
        disabled={saveDisabled}
        accessibilityRole="button"
        accessibilityState={{ disabled: saveDisabled }}
        onPress={onSave}
        style={{
          flex: 1.6,
          height: 48,
          borderRadius: 16,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: saveDisabled ? 0.38 : 1,
          experimental_backgroundImage: pal.gradient,
          boxShadow: saveDisabled ? 'none' : '0 10px 22px rgba(185,110,4,.32)',
        }}
      >
        <Text style={{ ...body(15.5, 800), color: '#FFFFFF' }}>{saveLabel}</Text>
      </PressScale>
    </View>
  );
}
