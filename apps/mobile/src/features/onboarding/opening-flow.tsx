import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import {
  Canvas,
  Circle,
  Oval,
  Group,
  Path,
  Skia,
  Text as SkiaText,
  matchFont,
} from '@shopify/react-native-skia';
import { useRouter } from 'expo-router';
import { DEFAULT_CLOSE_AT } from '@6pm/domain';

import { completeOnboarding } from '../../data/onboarding';
import { useMoney, useMoneyStore } from '../../data/money-provider';
import { saveOpeningState, type OpeningNotificationState } from '../../data/opening-state';
import {
  markProfileNamePrompted,
  normalizeProfileName,
  saveProfileName,
} from '../../data/profile-name';
import { useI18n } from '../../i18n/i18n';
import { monthPill } from '../../i18n/month-labels';
import { Symbol } from '../../ui/icons/symbol';
import type { SymbolName } from '../../ui/icons/symbols.generated';
import { useDesignInsets } from '../../ui/layout/design-insets';
import { usePhoneColumn } from '../../ui/layout/phone-column';
import { SystemBars } from '../../ui/layout/system-bars';
import { PressScale } from '../../ui/primitives/press-scale';
import { useToast } from '../../ui/toast/toast-host';
import { useClock } from '../../ui/theme/clock';
import { body } from '../../ui/type/fonts';
import { BackupConfirmSheet } from '../backup/backup-confirm-sheet';
import { useBackupFileActions } from '../backup/use-backup-file-actions';
import { v2Pal } from '../today/spendmate-v2-ui';
import { askForReminders } from './close-reminder';
import { stepEntering } from './onboarding-motion';

type Step = 0 | 1 | 2 | 3;

const LIGHT = {
  bg: '#FAF5EC',
  surface: '#FFFDF6',
  surface2: '#F1E7D2',
  surface3: '#FBF5E7',
  ink: '#2B1D08',
  ink2: '#7A6748',
  ink3: '#AE9A72',
  line: '#EADFC6',
  amber: '#dd8a0b',
  amber2: '#f6bd60',
  amberDeep: '#b96e04',
  amberSoft: '#FCEFD2',
  red: '#e5484d',
  chip: '#F3EBD8',
  gradient: 'linear-gradient(140deg,#eda427,#dd8a0b 55%,#b96e04)',
};
const DARK = {
  ...LIGHT,
  bg: '#171106',
  surface: '#241A0D',
  surface2: '#32240F',
  surface3: '#1F1608',
  ink: '#F7EBD2',
  ink2: '#C4A97A',
  ink3: '#8A744C',
  line: '#3A2C15',
  amber: '#f0a832',
  amberDeep: '#f6bd60',
  amberSoft: '#3A2A10',
  chip: '#32240F',
  gradient: 'linear-gradient(140deg,#c07f10,#9a6203 55%,#7c4d02)',
};
type Pal = typeof LIGHT;

const PASTEL = {
  food: ['#FDE8D7', '#C75B12', '#3D2712', '#F2A65A'],
  shop: ['#FBE0E6', '#B83A5E', '#3A1E28', '#F19AB4'],
  fun: ['#E9E2F7', '#6D4FA1', '#2B2140', '#C0AEE8'],
  bill: ['#FBF0C8', '#9A7200', '#38300F', '#E8C95A'],
  water: ['#DCEFF7', '#1E7FA8', '#14303E', '#7CC4E4'],
  home: ['#DFF2E2', '#2E7D46', '#17301F', '#8FD3A4'],
} as const;
type Pastel = keyof typeof PASTEL;

function tile(kind: Pastel, dark: boolean) {
  const p = PASTEL[kind];
  return dark ? { bg: p[2], fg: p[3] } : { bg: p[0], fg: p[1] };
}

function pathOf(d: string) {
  return Skia.Path.MakeFromSVGString(d) ?? Skia.Path.Make();
}

/** One twinkling four-point star, on the same curve as the home slogan's sparks. */
function Twinkle({
  delay,
  size,
  color,
  style,
}: {
  readonly delay: number;
  readonly size: number;
  readonly color: string;
  readonly style: { top?: number; bottom?: number; left?: number; right?: number };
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

/** The orange coin-hugging cat from the sketch (viewBox 128x158), drawn with Skia. */
function Cat({
  width,
  wave = false,
  openEyes = false,
  lively = false,
}: {
  readonly width: number;
  readonly wave?: boolean;
  /** Open eyes and a smile (the 6.0.2 welcome cat) instead of the usual closed eyes. */
  readonly openEyes?: boolean;
  /** A lively cat: it blinks, smiles wide, bounces a touch higher, and sparkles. */
  readonly lively?: boolean;
}) {
  const { t } = useI18n();
  const reduce = useReducedMotion();
  const bob = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    bob.value = withRepeat(
      withSequence(
        withTiming(lively ? -7 : -5, { duration: 1300, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1300, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
    );
  }, [bob, lively, reduce]);
  // A blink every ~3.2 s, eyes shut for 160 ms: state, not a shared value, so the
  // Skia eyes swap without any Reanimated/Skia interop.
  const [blinking, setBlinking] = useState(false);
  useEffect(() => {
    if (!lively || reduce) return;
    let closed: ReturnType<typeof setTimeout> | undefined;
    const id = setInterval(() => {
      setBlinking(true);
      closed = setTimeout(() => setBlinking(false), 160);
    }, 3200);
    return () => {
      clearInterval(id);
      if (closed !== undefined) clearTimeout(closed);
    };
  }, [lively, reduce]);
  const eyesOpen = openEyes && !blinking;
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value }] }));
  const height = (width * 158) / 128;
  const font = matchFont({ fontFamily: 'System', fontSize: 17, fontWeight: '900' });
  return (
    <Animated.View style={[{ width, height }, style]} accessibilityLabel={t('v2.common.catLabel')}>
      <Canvas style={{ width, height }}>
        <Group transform={[{ scale: width / 128 }]}>
          <Oval x={26.0} y={141.0} width={76.0} height={14.0} color="rgba(124,77,2,.18)" />
          <Path
            path={pathOf('M92 126 C112 124 118 104 108 92 C118 108 112 134 94 138 Z')}
            color="#f2a93b"
          />
          <Oval x={30.0} y={74.0} width={68.0} height={76.0} color="#ffbe3d" />
          <Oval x={42.0} y={90.0} width={44.0} height={56.0} color="#fff0cf" />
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
          <Oval x={32.0} y={61.0} width={16.0} height={10.0} color="rgba(255,157,138,.8)" />
          <Oval x={80.0} y={61.0} width={16.0} height={10.0} color="rgba(255,157,138,.8)" />
          {eyesOpen ? (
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
          {openEyes ? (
            <Path
              path={pathOf(lively ? 'M55 69 Q64 79 73 69' : 'M57 70 Q64 77 71 70')}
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
          <Oval x={29.0} y={139.0} width={26.0} height={14.0} color="#f2a93b" />
          <Oval x={73.0} y={139.0} width={26.0} height={14.0} color="#f2a93b" />
          {wave ? (
            <>
              <Path
                path={pathOf('M88 104 C104 92 110 72 104 54')}
                color="#ffd166"
                style="stroke"
                strokeWidth={15}
                strokeCap="round"
              />
              <Circle cx={103} cy={50} r={11} color="#ffd166" />
              <Oval x={27.0} y={96.0} width={22.0} height={32.0} color="#ffd166" />
            </>
          ) : (
            <>
              <Circle cx={64} cy={116} r={20} color="#ffe066" />
              <Circle cx={64} cy={116} r={20} color="#e8890c" style="stroke" strokeWidth={3} />
              <Circle cx={64} cy={116} r={15} color="#f2b705" style="stroke" strokeWidth={2} />
              <SkiaText x={58} y={122} text="đ" font={font} color="#a86e00" />
              <Oval x={31.0} y={96.0} width={22.0} height={32.0} color="#ffd166" />
              <Oval x={75.0} y={96.0} width={22.0} height={32.0} color="#ffd166" />
            </>
          )}
          <Path path={pathOf('M18 34 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 Z')} color="#f6bd60" />
          <Path
            path={pathOf(
              'M110 26 l2.4 6.4 6.4 2.4 -6.4 2.4 -2.4 6.4 -2.4 -6.4 -6.4 -2.4 6.4 -2.4 Z',
            )}
            color="#f6bd60"
          />
        </Group>
      </Canvas>
      {lively ? (
        <>
          <Twinkle delay={0} size={16} color="#f6bd60" style={{ right: -8, top: 4 }} />
          <Twinkle delay={500} size={13} color="#eda427" style={{ left: -6, top: 74 }} />
          <Twinkle delay={900} size={14} color="#f2a93b" style={{ right: 4, bottom: 2 }} />
        </>
      ) : null}
    </Animated.View>
  );
}

function Primary({
  pal,
  label,
  onPress,
  disabled = false,
}: {
  readonly pal: Pal;
  readonly label: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
}) {
  return (
    <PressScale
      scaleTo={0.98}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      onPress={onPress}
      style={{
        height: 56,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.38 : 1,
        experimental_backgroundImage: pal.gradient,
        boxShadow: disabled ? 'none' : '0 12px 26px rgba(185,110,4,.35)',
      }}
    >
      <Text style={{ ...body(16.5, 800), color: '#FFFFFF' }}>{label}</Text>
    </PressScale>
  );
}

function Ghost({
  pal,
  label,
  onPress,
  disabled = false,
}: {
  readonly pal: Pal;
  readonly label: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
}) {
  return (
    <PressScale
      scaleTo={0.97}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      onPress={onPress}
      style={{
        height: 46,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.45 : 1,
      }}
    >
      <Text style={{ ...body(15, 700), color: pal.ink2 }}>{label}</Text>
    </PressScale>
  );
}

/**
 * Bar-chart mark drawn with plain Views. The stock Material Symbols font in
 * this repo has no bar-chart glyph (only `trending_up`, the up-arrow Boss
 * already rejected for this row), so the sketch's three-bar icon is drawn
 * instead of shipping a rebuilt binary font for one glyph.
 */
function BarChartMark({ color, size }: { readonly color: string; readonly size: number }) {
  const bar = size * 0.09;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: size * 0.07 }}>
      {[0.34, 0.58, 0.82].map((h) => (
        <View
          key={h}
          style={{
            width: bar,
            height: size * h * 0.62,
            borderRadius: bar / 2,
            backgroundColor: color,
          }}
        />
      ))}
    </View>
  );
}

function IconBox({
  kind,
  icon,
  dark,
  size = 42,
}: {
  readonly kind: Pastel;
  readonly icon: SymbolName | 'bar_chart';
  readonly dark: boolean;
  readonly size?: number;
}) {
  const t = tile(kind, dark);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.34,
        backgroundColor: t.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {icon === 'bar_chart' ? (
        <BarChartMark color={t.fg} size={size} />
      ) : (
        <Symbol name={icon} size={size * 0.5} color={t.fg} />
      )}
    </View>
  );
}

/** The welcome cat's greeting by the real hour: morning 5–11, afternoon 11–18, evening else. */
export function greetingKeyForHour(
  hour: number,
): 'v2.opening.greetingMorning' | 'v2.opening.greetingAfternoon' | 'v2.opening.greetingEvening' {
  if (hour >= 5 && hour < 11) return 'v2.opening.greetingMorning';
  if (hour >= 11 && hour < 18) return 'v2.opening.greetingAfternoon';
  return 'v2.opening.greetingEvening';
}

/** Top padding shared by the name, bills and ready steps so all three start level. */
const STEP_TOP = 16;

export function OpeningFlow({ startStep = 0 }: { readonly startStep?: number }) {
  const router = useRouter();
  const store = useMoneyStore();
  const snap = useMoney();
  const { t, language } = useI18n();
  const toast = useToast();
  const reduce = useReducedMotion();
  const { now } = useClock();
  const { top, bottom } = useDesignInsets();
  const column = usePhoneColumn();
  const [dark, setDark] = useState(false);
  const pal = dark ? DARK : LIGHT;
  const [step, setStep] = useState<Step>(
    () => Math.max(0, Math.min(3, Math.trunc(startStep))) as Step,
  );
  const [direction, setDirection] = useState<1 | -1>(1);
  const [permissionOpen, setPermissionOpen] = useState(startStep <= 0);
  const [asking, setAsking] = useState(false);
  const [notification, setNotification] = useState<OpeningNotificationState | 'none'>('none');
  const [name, setName] = useState('');
  const [finishing, setFinishing] = useState(false);
  const busy = useRef(false);
  const backup = useBackupFileActions({
    onRestored: async (settings) => {
      let restoredName = '';
      try {
        const plan = settings.plan
          ? (JSON.parse(settings.plan) as { displayName?: unknown })
          : null;
        if (typeof plan?.displayName === 'string') {
          restoredName = normalizeProfileName(plan.displayName);
        }
      } catch {
        restoredName = '';
      }
      await markProfileNamePrompted();
      await saveOpeningState({ done: true, name: restoredName, notification: 'later' });
      router.replace('/');
    },
  });
  const trimmed = normalizeProfileName(name);
  const month = new Date().getMonth() + 1;
  const monthKey = `${now.getFullYear()}-${String(month).padStart(2, '0')}`;
  // The demo card on the welcome step bobs gently, on the same curve as the
  // home cat (V2Cat): ±4pt, ~3.5s cycle, still when reduced motion is on.
  const demoBob = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    demoBob.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 1750, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1750, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
    );
    return () => cancelAnimation(demoBob);
  }, [demoBob, reduce]);
  const demoBobStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: demoBob.value }],
  }));

  const go = (next: Step) => {
    setDirection(next >= step ? 1 : -1);
    setStep(next);
  };

  const enableNotifications = async () => {
    if (asking) return;
    setAsking(true);
    try {
      const granted = await askForReminders();
      if (granted) {
        setNotification('granted');
        try {
          const Notifications = await import('expo-notifications');
          await Notifications.scheduleNotificationAsync({
            identifier: 'spendmate-opening-test',
            content: {
              title: 'SpendMate',
              body: t('v2.opening.testNotifBody'),
            },
            trigger: null,
          });
        } catch {
          /* Permission is real even if the test banner cannot be posted. */
        }
        toast(t('v2.opening.notifEnabled'));
      } else {
        setNotification('denied');
        toast(t('v2.opening.notifDenied'), 4600);
      }
    } catch {
      setNotification('denied');
      toast(t('v2.opening.notifDenied'), 4600);
    } finally {
      setAsking(false);
      setPermissionOpen(false);
    }
  };

  const finish = async () => {
    if (busy.current) return;
    busy.current = true;
    setFinishing(true);
    const finalName = trimmed;
    const finalNotification: OpeningNotificationState =
      notification === 'none' ? 'later' : notification;
    try {
      if (snap.plan === null) {
        await completeOnboarding(
          store,
          {
            income: 0,
            payday: { kind: 'sameDay', day: 1 },
            futureYou: 0,
            bills: [],
            wallets: [],
            closeAt: DEFAULT_CLOSE_AT,
            ...(finalName ? { name: finalName } : {}),
          },
          { today: snap.today, language },
        );
      } else if (finalName) {
        await saveProfileName(store, snap.today, finalName);
      }
      await markProfileNamePrompted();
      await saveOpeningState({ done: true, name: finalName, notification: finalNotification });
      router.replace('/');
    } catch {
      busy.current = false;
      setFinishing(false);
      toast(t('v2.common.saveFailed'));
    }
  };

  const header = (
    <View
      style={{
        height: 46,
        paddingHorizontal: 18,
        paddingTop: 2,
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      <View style={{ width: 33, height: 33 }}>
        {step > 0 ? (
          <PressScale
            scaleTo={0.9}
            accessibilityRole="button"
            accessibilityLabel={t('v2.opening.back')}
            onPress={() => go((step - 1) as Step)}
            style={{
              width: 33,
              height: 33,
              borderRadius: 17,
              borderWidth: 1.5,
              borderColor: pal.line,
              backgroundColor: pal.surface,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Symbol name="arrow_back" size={18} color={pal.ink} />
          </PressScale>
        ) : null}
      </View>
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          gap: 8,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={{
              width: i === step ? 24 : 8,
              height: 8,
              borderRadius: 4,
              backgroundColor:
                i === step ? pal.amber : i < step ? pal.amber2 : dark ? '#32240F' : '#F1E7D2',
            }}
          />
        ))}
      </View>
      <PressScale
        scaleTo={0.9}
        accessibilityRole="button"
        accessibilityLabel={t('v2.common.toggleTheme')}
        onPress={() => setDark((v) => !v)}
        style={{
          width: 33,
          height: 33,
          borderRadius: 17,
          borderWidth: 1.5,
          borderColor: pal.line,
          backgroundColor: pal.surface,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Symbol name={dark ? 'light' : 'wb_twilight'} size={18} color={pal.ink} />
      </PressScale>
    </View>
  );

  const welcome = (
    <View style={{ flex: 1 }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 12,
        }}
      >
        <Text style={{ ...body(12, 800), letterSpacing: 2.2, color: pal.ink2 }}>
          SPEND<Text style={{ color: pal.amber }}>MATE</Text>
        </Text>
        <Text style={{ ...body(12, 800), letterSpacing: 1.6, color: pal.ink3 }}>
          {monthPill(monthKey, language)}
        </Text>
      </View>
      <View style={{ height: 256, position: 'relative' }}>
        <View
          style={{
            position: 'absolute',
            width: 190,
            height: 190,
            borderRadius: 95,
            backgroundColor: pal.amberSoft,
            left: -58,
            top: -34,
          }}
        />
        <View
          style={{
            position: 'absolute',
            width: 150,
            height: 150,
            borderRadius: 75,
            backgroundColor: dark ? '#2B2140' : '#E9E2F7',
            opacity: 0.75,
            right: -46,
            bottom: -6,
          }}
        />
        <View
          style={{
            position: 'absolute',
            width: 92,
            height: 92,
            borderRadius: 46,
            backgroundColor: dark ? '#3A1E28' : '#FBE0E6',
            opacity: 0.8,
            left: -26,
            bottom: 16,
          }}
        />
        <Animated.View
          style={[
            {
              position: 'absolute',
              left: 2,
              top: 34,
              width: 296,
              backgroundColor: pal.surface,
              borderWidth: 1,
              borderColor: pal.line,
              borderRadius: 24,
              paddingTop: 15,
              paddingHorizontal: 17,
              paddingBottom: 13,
              boxShadow: '0 14px 32px rgba(120,80,10,.12)',
            },
            demoBobStyle,
          ]}
        >
          <Text style={{ ...body(12.5, 600), color: pal.ink2 }}>
            {t('v2.opening.demoMonthSpend')}
          </Text>
          <Text
            style={{ ...body(32, 800), fontWeight: '900', color: pal.ink, letterSpacing: -0.4 }}
          >
            2.450.000đ
          </Text>
          <View
            style={{
              height: 56,
              flexDirection: 'row',
              alignItems: 'flex-end',
              gap: 7,
              marginTop: 12,
            }}
          >
            {[
              ['#F2C184', 36],
              ['#F2A9BC', 50],
              ['#C4B2EA', 32],
              ['#F0A24A', 46],
              ['#F19A8A', 38],
              ['#A98BDB', 56],
            ].map(([color, height], i) => (
              <View
                key={i}
                style={{
                  flex: 1,
                  height: height as number,
                  borderRadius: 7,
                  backgroundColor: color as string,
                }}
              />
            ))}
          </View>
          <View
            style={{
              flexDirection: 'row',
              gap: 14,
              borderTopWidth: 1,
              borderTopColor: pal.line,
              paddingTop: 10,
              marginTop: 11,
            }}
          >
            {(
              [
                ['#F0A24A', `${t('v2.today.category.food')} · 850k`],
                ['#A98BDB', `${t('v2.today.category.transport')} · 420k`],
              ] as const
            ).map(([dot, label]) => (
              <View key={label} style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: dot,
                    marginRight: 5,
                  }}
                />
                <Text style={{ ...body(12, 600), color: pal.ink2 }}>{label}</Text>
              </View>
            ))}
          </View>
        </Animated.View>
        <View style={{ position: 'absolute', right: -2, top: 6, zIndex: 3 }}>
          <Cat width={140} openEyes />
        </View>
        <View
          style={{
            position: 'absolute',
            right: 84,
            top: 2,
            zIndex: 4,
            backgroundColor: pal.surface,
            borderWidth: 1.5,
            borderColor: pal.line,
            borderRadius: 16,
            borderBottomLeftRadius: 5,
            paddingVertical: 8,
            paddingHorizontal: 13,
            boxShadow: '0 8px 20px rgba(120,80,10,.14)',
          }}
        >
          <Text style={{ ...body(13.5, 800), color: pal.ink }}>
            {t(greetingKeyForHour(now.getHours()))}
          </Text>
          <View
            style={{
              position: 'absolute',
              right: 20,
              bottom: -6.5,
              width: 11,
              height: 11,
              backgroundColor: pal.surface,
              borderRightWidth: 1.5,
              borderBottomWidth: 1.5,
              borderColor: pal.line,
              transform: [{ rotate: '45deg' }],
            }}
          />
        </View>
        <View
          style={{
            position: 'absolute',
            left: 6,
            bottom: 2,
            flexDirection: 'row',
            gap: 7,
            alignItems: 'center',
            backgroundColor: pal.surface,
            borderWidth: 1,
            borderColor: pal.line,
            borderRadius: 999,
            paddingVertical: 7,
            paddingHorizontal: 13,
          }}
        >
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: pal.red }} />
          <Text style={{ ...body(12.5, 700), color: pal.ink }}>{t('v2.opening.demoBill')}</Text>
          <Text style={{ ...body(12.5, 600), color: pal.ink2 }}>320k</Text>
        </View>
        {[
          { left: 0, top: 2 },
          { right: 8, bottom: 8 },
        ].map((pos, i) => (
          <View
            key={i}
            style={{
              position: 'absolute',
              ...pos,
              width: 30,
              height: 30,
              borderRadius: 15,
              alignItems: 'center',
              justifyContent: 'center',
              experimental_backgroundImage:
                'radial-gradient(circle at 35% 30%,#ffe066,#f6bd60 55%,#eda427)',
            }}
          >
            <Text style={{ ...body(14, 800), fontWeight: '900', color: '#8a5a00' }}>đ</Text>
          </View>
        ))}
      </View>
      <Text
        style={{
          ...body(31, 800),
          fontWeight: '900',
          lineHeight: 36,
          letterSpacing: -0.5,
          color: pal.ink,
          marginTop: 14,
        }}
      >
        {t('v2.opening.welcomeTitle').split('SpendMate')[0]}Spend
        <Text style={{ color: pal.amber }}>Mate</Text>
      </Text>
      <Text style={{ ...body(15, 500), color: pal.ink2, marginTop: 6 }}>
        {t('v2.opening.welcomeSub')}
      </Text>
      <View style={{ gap: 11, marginTop: 16 }}>
        {(
          [
            ['food', 'bolt', t('v2.opening.featLog')],
            ['shop', 'receipt_long', t('v2.opening.featBills')],
            ['fun', 'bar_chart', t('v2.opening.featUnderstand')],
          ] as const
        ).map(([kind, icon, label]) => (
          <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconBox kind={kind} icon={icon} dark={dark} />
            <Text style={{ ...body(15.5, 700), color: pal.ink }}>{label}</Text>
          </View>
        ))}
      </View>
      <View style={{ marginTop: 'auto', paddingTop: 16 }}>
        {backup.error !== null ? (
          <View
            style={{
              marginBottom: 10,
              borderRadius: 16,
              backgroundColor: pal.amberSoft,
              paddingHorizontal: 14,
              paddingVertical: 10,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <Text style={{ ...body(13, 600), color: pal.ink, lineHeight: 19, flex: 1 }}>
              {t(backup.error.key)}
            </Text>
            <PressScale
              scaleTo={0.97}
              accessibilityRole="button"
              onPress={backup.retry}
              style={{ paddingHorizontal: 4, paddingVertical: 6 }}
            >
              <Text style={{ ...body(13, 800), color: pal.amberDeep }}>{t('backup.retry')}</Text>
            </PressScale>
          </View>
        ) : null}
        <Primary pal={pal} label={t('v2.opening.start')} onPress={() => go(1)} />
        <Ghost
          pal={pal}
          label={
            backup.busy === 'pick' ? t('backup.local.opening') : t('backup.local.openingRestore')
          }
          disabled={backup.busy !== null}
          onPress={() => void backup.pickRestore()}
        />
      </View>
    </View>
  );

  const nameStep = (
    <View style={{ flex: 1 }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 12 }}
      >
        <View
          style={{
            backgroundColor: pal.surface,
            borderWidth: 1,
            borderColor: pal.line,
            borderTopLeftRadius: 18,
            borderTopRightRadius: 18,
            padding: 20,
            paddingBottom: 22,
          }}
        >
          <View
            style={{
              position: 'absolute',
              top: -11,
              alignSelf: 'center',
              width: 118,
              height: 24,
              borderRadius: 3,
              backgroundColor: dark ? 'rgba(246,189,96,.32)' : 'rgba(246,189,96,.55)',
              transform: [{ rotate: '-1.2deg' }],
            }}
          />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ ...body(12, 800), letterSpacing: 2.2, color: pal.ink2 }}>
              SPEND<Text style={{ color: pal.amber }}>MATE</Text>
            </Text>
            <Text style={{ ...body(12, 800), letterSpacing: 1.6, color: pal.ink3 }}>
              {t('v2.opening.stepOf', { step: 2, total: 4 })}
            </Text>
          </View>
          <View style={{ marginTop: 12 }}>
            <Cat width={84} wave />
          </View>
          <Text
            style={{
              ...body(29, 800),
              fontWeight: '900',
              letterSpacing: -0.4,
              color: pal.ink,
              marginTop: 8,
            }}
          >
            {t('v2.opening.nameTitle')}
          </Text>
          <Text style={{ ...body(14.5, 500), lineHeight: 22, color: pal.ink2, marginTop: 6 }}>
            {t('v2.opening.nameSub')}
          </Text>
          <Text
            style={{
              ...body(12.5, 800),
              letterSpacing: 1.1,
              color: pal.ink,
              marginTop: 20,
              marginBottom: 8,
            }}
          >
            {t('v2.opening.nameLabel')}
          </Text>
          <TextInput
            value={name}
            onChangeText={setName}
            maxLength={24}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
            accessibilityLabel={t('v2.opening.nameA11y')}
            placeholder={t('v2.opening.namePlaceholder')}
            placeholderTextColor={pal.ink3}
            onSubmitEditing={() => {
              if (trimmed) go(2);
            }}
            style={{
              height: 58,
              borderRadius: 16,
              borderWidth: 1.5,
              borderColor: pal.line,
              backgroundColor: pal.surface3,
              paddingHorizontal: 16,
              color: pal.ink,
              fontSize: 17,
              fontWeight: '700',
            }}
          />
          <Text style={{ ...body(13, 500), lineHeight: 20, color: pal.ink2, marginTop: 10 }}>
            {t('v2.opening.nameEmptyNote', {
              subtitle: t('v2.today.subtitleMonth', { month }),
            })}
          </Text>
          {trimmed ? (
            <View
              style={{
                marginTop: 14,
                paddingVertical: 11,
                paddingHorizontal: 14,
                borderRadius: 14,
                backgroundColor: pal.amberSoft,
              }}
            >
              <Text style={{ ...body(13.5, 700), color: pal.amberDeep }}>
                {t('v2.opening.namePreview', {
                  subtitle: t('v2.today.subtitleNamed', { name: trimmed }),
                })}
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
      <View style={{ paddingTop: 16 }}>
        <Primary
          pal={pal}
          label={t('v2.opening.continue')}
          disabled={!trimmed}
          onPress={() => go(2)}
        />
        <Ghost
          pal={pal}
          label={t('v2.opening.skip')}
          onPress={() => {
            setName('');
            go(2);
          }}
        />
      </View>
    </View>
  );

  const billsStep = (
    <View style={{ flex: 1 }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: STEP_TOP, paddingBottom: 12 }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ ...body(12, 800), letterSpacing: 2.2, color: pal.ink2 }}>
            SPEND<Text style={{ color: pal.amber }}>MATE</Text>
          </Text>
          <Text style={{ ...body(12, 800), letterSpacing: 1.6, color: pal.ink3 }}>
            {t('v2.opening.stepOf', { step: 3, total: 4 })}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center', marginTop: 12 }}>
          <Cat width={82} />
          <View style={{ flex: 1 }}>
            <Text style={{ ...body(27, 800), fontWeight: '900', lineHeight: 31, color: pal.ink }}>
              {t('v2.opening.billsTitle')}
            </Text>
            <Text style={{ ...body(13.5, 500), lineHeight: 20, color: pal.ink2 }}>
              {t('v2.opening.billsSub')}
            </Text>
          </View>
        </View>
        <View
          style={{
            marginTop: 16,
            backgroundColor: pal.amberSoft,
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: pal.amber2,
            borderRadius: 20,
            paddingVertical: 15,
            paddingHorizontal: 17,
          }}
        >
          <View
            style={{
              alignSelf: 'flex-start',
              backgroundColor: pal.amber,
              borderRadius: 999,
              paddingVertical: 4,
              paddingHorizontal: 10,
            }}
          >
            <Text
              style={{
                ...body(10.5, 800),
                fontWeight: '900',
                letterSpacing: 1.4,
                color: '#FFFFFF',
              }}
            >
              {t('v2.opening.comingSoonChip')}
            </Text>
          </View>
          <Text style={{ ...body(17, 800), fontWeight: '900', color: pal.ink, marginTop: 9 }}>
            {t('v2.opening.comingSoonTitle')}
          </Text>
          <Text style={{ ...body(13, 500), lineHeight: 20, color: pal.ink2 }}>
            {t('v2.opening.comingSoonBody')}
          </Text>
        </View>
        <View style={{ gap: 9, marginTop: 14 }}>
          {(
            [
              ['bill', 'bolt', t('v2.opening.billElectricity')],
              ['water', 'water_drop', t('v2.opening.billWater')],
              ['home', 'home', t('v2.opening.billRent')],
              ['fun', 'wifi', t('v2.opening.billInternet')],
            ] as const
          ).map(([kind, icon, label]) => (
            <PressScale
              key={label}
              scaleTo={0.985}
              accessibilityRole="button"
              accessibilityLabel={t('v2.opening.billA11y', { label })}
              onPress={() => toast(t('v2.opening.billToast'))}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                backgroundColor: pal.surface,
                borderWidth: 1,
                borderColor: pal.line,
                borderRadius: 17,
                paddingVertical: 11,
                paddingHorizontal: 14,
                opacity: 0.58,
              }}
            >
              <IconBox kind={kind} icon={icon} dark={dark} size={40} />
              <View style={{ flex: 1 }}>
                <Text style={{ ...body(14.5, 800), color: pal.ink }}>{label}</Text>
                <Text style={{ ...body(12, 500), color: pal.ink2 }}>
                  {t('v2.opening.billMonthly')}
                </Text>
              </View>
              <Symbol name="lock" size={16} color={pal.ink3} />
            </PressScale>
          ))}
        </View>
      </ScrollView>
      <View style={{ paddingTop: 16 }}>
        <Primary pal={pal} label={t('v2.opening.continue')} onPress={() => go(3)} />
        <Ghost pal={pal} label={t('v2.opening.skip')} onPress={() => go(3)} />
      </View>
    </View>
  );

  const notifCopy =
    notification === 'granted'
      ? [t('v2.opening.notifOn'), t('v2.opening.notifOnSub')]
      : notification === 'denied'
        ? [t('v2.opening.notifOff'), t('v2.opening.notifOffSub')]
        : notification === 'later'
          ? [t('v2.opening.notifLater'), t('v2.opening.notifLaterSub')]
          : [t('v2.opening.notifOff'), t('v2.opening.notifOnSub')];

  const readyStep = (
    <View style={{ flex: 1 }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ alignItems: 'center', paddingTop: STEP_TOP, paddingBottom: 12 }}
      >
        <View
          style={{
            alignSelf: 'stretch',
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 4,
          }}
        >
          <Text style={{ ...body(12, 800), letterSpacing: 2.2, color: pal.ink2 }}>
            SPEND<Text style={{ color: pal.amber }}>MATE</Text>
          </Text>
          <Text style={{ ...body(12, 800), letterSpacing: 1.6, color: pal.ink3 }}>
            {monthPill(monthKey, language)}
          </Text>
        </View>
        <View>
          <Cat width={168} openEyes lively />
        </View>
        <Text
          style={{
            ...body(29, 800),
            fontWeight: '900',
            lineHeight: 35,
            color: pal.ink,
            textAlign: 'center',
            marginTop: 14,
          }}
        >
          {trimmed
            ? t('v2.opening.readyTitle', { name: trimmed })
            : t('v2.opening.readyTitleNoName')}
        </Text>
        <Text
          style={{
            ...body(14.5, 500),
            lineHeight: 22,
            color: pal.ink2,
            textAlign: 'center',
            marginTop: 6,
          }}
        >
          {t('v2.opening.readyBody')}
        </Text>
        <View
          style={{
            alignSelf: 'stretch',
            marginTop: 20,
            backgroundColor: pal.surface,
            borderWidth: 1,
            borderColor: pal.line,
            borderRadius: 22,
            paddingVertical: 15,
            paddingHorizontal: 17,
          }}
        >
          <Text style={{ ...body(11, 800), letterSpacing: 1.4, color: pal.ink3 }}>
            {t('v2.opening.readyPreviewLabel')}
          </Text>
          <Text style={{ ...body(20, 800), fontWeight: '900', color: pal.ink, marginTop: 5 }}>
            Spend<Text style={{ color: pal.amber }}>Mate</Text>
          </Text>
          <Text style={{ ...body(12.5, 600), color: pal.ink2 }}>
            {trimmed
              ? t('v2.today.subtitleNamed', { name: trimmed })
              : t('v2.today.subtitleMonth', { month })}
          </Text>
        </View>
        <View
          style={{
            alignSelf: 'stretch',
            marginTop: 12,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 11,
            backgroundColor: pal.surface,
            borderWidth: 1,
            borderColor: pal.line,
            borderRadius: 18,
            paddingVertical: 12,
            paddingHorizontal: 15,
          }}
        >
          <IconBox kind="bill" icon="notifications" dark={dark} size={38} />
          <View style={{ flex: 1 }}>
            <Text style={{ ...body(14.5, 800), color: pal.ink }}>
              {t('v2.opening.notifRowTitle')}
            </Text>
            <Text style={{ ...body(12.5, 500), color: pal.ink2 }}>{notifCopy[1]}</Text>
          </View>
          <View
            style={{
              backgroundColor: notification === 'granted' ? pal.amberSoft : pal.chip,
              borderRadius: 999,
              paddingVertical: 5,
              paddingHorizontal: 11,
            }}
          >
            <Text
              style={{
                ...body(11.5, 800),
                color: notification === 'granted' ? pal.amberDeep : pal.ink2,
              }}
            >
              {notifCopy[0]}
            </Text>
          </View>
        </View>
      </ScrollView>
      <View style={{ paddingTop: 16 }}>
        <Primary
          pal={pal}
          label={finishing ? t('v2.opening.preparing') : t('v2.opening.enterApp')}
          disabled={finishing}
          onPress={() => void finish()}
        />
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: pal.bg }}>
      <SystemBars dark={dark} />
      <View
        style={{
          flex: 1,
          width: column,
          alignSelf: 'center',
          paddingTop: top(60),
          paddingBottom: bottom(22),
        }}
      >
        {header}
        <Animated.View
          key={step}
          entering={stepEntering(direction, reduce)}
          style={{ flex: 1, paddingHorizontal: 22, paddingTop: 18, paddingBottom: 0 }}
        >
          {step === 0 ? welcome : step === 1 ? nameStep : step === 2 ? billsStep : readyStep}
        </Animated.View>
      </View>

      {backup.offer !== null ? (
        <BackupConfirmSheet
          pal={v2Pal(dark)}
          dark={dark}
          bottomPadding={bottom(22)}
          offer={backup.offer}
          busy={backup.busy === 'restore'}
          onCancel={backup.dismissOffer}
          onConfirm={() => void backup.confirmRestore()}
        />
      ) : null}

      {permissionOpen ? (
        <View
          accessibilityViewIsModal
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            zIndex: 100,
            backgroundColor: dark ? 'rgba(0,0,0,.55)' : 'rgba(43,29,8,.38)',
            padding: 26,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 360,
              backgroundColor: pal.surface,
              borderWidth: 1,
              borderColor: pal.line,
              borderRadius: 28,
              paddingTop: 24,
              paddingHorizontal: 22,
              paddingBottom: 20,
              alignItems: 'center',
              boxShadow: '0 24px 54px rgba(30,18,2,.35)',
            }}
          >
            <View>
              <Cat width={118} />
              <View
                style={{
                  position: 'absolute',
                  right: -16,
                  top: 2,
                  width: 46,
                  height: 46,
                  borderRadius: 16,
                  borderWidth: 2,
                  borderColor: pal.surface,
                  backgroundColor: tile('bill', dark).bg,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Symbol name="notifications" size={23} color={tile('bill', dark).fg} />
              </View>
            </View>
            <Text
              accessibilityRole="header"
              style={{
                ...body(19.5, 800),
                fontWeight: '900',
                lineHeight: 25,
                letterSpacing: -0.3,
                color: pal.ink,
                textAlign: 'center',
                marginTop: 10,
              }}
            >
              {t('v2.opening.permTitle')}
            </Text>
            <Text
              style={{
                ...body(14, 500),
                lineHeight: 22,
                color: pal.ink2,
                textAlign: 'center',
                marginTop: 8,
              }}
            >
              {t('v2.opening.permBody')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 20, alignSelf: 'stretch' }}>
              <PressScale
                scaleTo={0.97}
                disabled={asking}
                accessibilityRole="button"
                onPress={() => {
                  setNotification('later');
                  setPermissionOpen(false);
                }}
                style={{
                  flex: 1,
                  height: 52,
                  borderRadius: 16,
                  borderWidth: 1.5,
                  borderColor: pal.line,
                  backgroundColor: pal.surface3,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ ...body(15.5, 800), color: pal.ink2 }}>
                  {t('v2.opening.notifLater')}
                </Text>
              </PressScale>
              <PressScale
                scaleTo={0.97}
                disabled={asking}
                accessibilityRole="button"
                onPress={() => void enableNotifications()}
                style={{
                  flex: 1,
                  height: 52,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  experimental_backgroundImage: pal.gradient,
                  boxShadow: '0 10px 22px rgba(185,110,4,.35)',
                }}
              >
                <Text style={{ ...body(15.5, 800), color: '#FFFFFF' }}>
                  {asking ? t('v2.opening.permAsking') : t('v2.opening.permEnable')}
                </Text>
              </PressScale>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}
