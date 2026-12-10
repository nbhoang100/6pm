
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';

import { useI18n } from '../../i18n/i18n';
import { Symbol } from '../../ui/icons/symbol';
import type { SymbolName } from '../../ui/icons/symbols.generated';
import { PressScale } from '../../ui/primitives/press-scale';
import { RestoreFromBackupLink } from '../backup/restore-link';
import { BalancedText } from '../../ui/type/balanced-text';
import { body, display, leading } from '../../ui/type/fonts';
import { ease, popEntering, riseEntering, useLoop } from './onboarding-motion';
import { tileOf, type OnboardingPalette } from './onboarding-palette';

const PROMISES = [
  ['bolt', 'onboarding.welcome.catch', 60],
  ['swipe', 'onboarding.welcome.swipe', 25],
  ['wb_twilight', 'onboarding.welcome.wake', 300],
] as const satisfies readonly (readonly [SymbolName, string, number])[];

/** The preview card's seven bars: an even wave, orange / pink / lavender, no tall green bar. */
const BARS: readonly { readonly height: number; readonly color: string }[] = [
  { height: 29, color: '#F7C489' },
  { height: 37, color: '#F5A3B7' },
  { height: 26, color: '#C3AEF5' },
  { height: 35, color: '#F7AB63' },
  { height: 30, color: '#F79D92' },
  { height: 41, color: '#A98FE8' },
  { height: 33, color: '#F7C489' },
];

const PILL = {
  backgroundColor: '#FFFDF6',
  borderWidth: 1,
  borderColor: '#ECE1C8',
  borderRadius: 999,
  paddingHorizontal: 11,
  paddingVertical: 7,
  shadowColor: '#1E160A',
  shadowOpacity: 0.14,
  shadowRadius: 22,
  shadowOffset: { width: 0, height: 10 },
  elevation: 3,
} as const;

/**
 * The salary label, floating gently at the hero's top-right corner: it rises away from the
 * card, never down onto it, so the gap stays clear.
 */
function SalaryPill({ language }: { readonly language: string }) {
  const phase = useLoop(5000, 0, 0.5);

  const style = useAnimatedStyle(() => {
    const p = phase.value;
    const k = p < 0.5 ? p / 0.5 : (1 - p) / 0.5;

    return { transform: [{ translateY: -7 * k }] };
  });

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: 0,
          right: '4%',
        },
        style,
      ]}
    >
      <View style={{ ...PILL, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#3FAE6A' }} />
        <Text style={{ ...body(11, 700), color: '#262019' }}>
          {language === 'vi' ? '+15.000.000₫' : '+15,000,000₫'}
        </Text>
        <Text style={{ ...body(10, 600), color: '#8A7F6A' }}>
          {language === 'vi' ? 'Lương' : 'Salary'}
        </Text>
      </View>
    </Animated.View>
  );
}

/** The electricity-bill label at the hero's bottom-left corner: still, clear of the card. */
function BillPill({ language }: { readonly language: string }) {
  return (
    <View
      style={{
        position: 'absolute',
        bottom: 0,
        left: '4%',
        ...PILL,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
      }}
    >
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#F28B82' }} />
      <Text style={{ ...body(11, 700), color: '#262019' }}>
        {language === 'vi' ? 'Hóa đơn điện' : 'Electricity bill'}
      </Text>
      <Text style={{ ...body(10, 600), color: '#8A7F6A' }}>320k</Text>
    </View>
  );
}

export function StepWelcome({
  pal,
  onStart,
}: {
  readonly pal: OnboardingPalette;
  readonly onStart: () => void;
}) {
  const { t, language } = useI18n();
  const reduceMotion = useReducedMotion();

  const slogan =
    language === 'vi'
      ? 'Đồng hành quản lý chi tiêu'
      : 'Your everyday spending companion';

  return (
    <Animated.View
      entering={riseEntering(600, 0, reduceMotion)}
      style={{ flex: 1, gap: 16 }}
    >
      <View
        style={{
          flex: 1,
          minHeight: 160,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        {/* Soft paper blobs behind the card, as the sketch draws them. */}
        <View
          style={{
            position: 'absolute',
            width: 190,
            height: 190,
            borderRadius: 95,
            backgroundColor: '#FDEED3',
            top: '6%',
            left: '-14%',
          }}
        />
        <View
          style={{
            position: 'absolute',
            width: 150,
            height: 150,
            borderRadius: 75,
            backgroundColor: '#ECE1F7',
            bottom: '2%',
            right: '-10%',
          }}
        />
        <View
          style={{
            position: 'absolute',
            width: 90,
            height: 90,
            borderRadius: 45,
            backgroundColor: '#FBE3DA',
            bottom: '16%',
            left: '-6%',
          }}
        />
        {/* Gold ₫ coins in the hero's corners. */}
        <View
          style={{
            position: 'absolute',
            width: 26,
            height: 26,
            borderRadius: 13,
            backgroundColor: '#F6BD45',
            top: '1%',
            left: '1%',
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#BE8214',
            shadowOpacity: 0.3,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 6 },
            elevation: 2,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: '800', color: '#9A6A12' }}>₫</Text>
        </View>
        <View
          style={{
            position: 'absolute',
            width: 20,
            height: 20,
            borderRadius: 10,
            backgroundColor: '#F6BD45',
            bottom: '1%',
            right: '1%',
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#BE8214',
            shadowOpacity: 0.3,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 6 },
            elevation: 2,
          }}
        >
          <Text style={{ fontSize: 10, fontWeight: '800', color: '#9A6A12' }}>₫</Text>
        </View>

        <SalaryPill language={language} />
        <BillPill language={language} />

        <Animated.View
          entering={popEntering(800, 200, reduceMotion, ease.popIn)}
          style={{ width: '100%', alignItems: 'center' }}
        >
          {/* Sample figures for the welcome illustration, not real data. */}
          <View style={{ width: '94%' }}>
            <View
              style={{
                backgroundColor: '#FFFDF6',
                borderRadius: 20,
                borderWidth: 1,
                borderColor: '#ECE1C8',
                paddingTop: 18,
                paddingHorizontal: 18,
                paddingBottom: 14,
                shadowColor: '#1E160A',
                shadowOpacity: 0.16,
                shadowRadius: 36,
                shadowOffset: { width: 0, height: 18 },
                elevation: 3,
              }}
            >
              <Text style={{ ...body(11.5, 600), color: '#8A7F6A' }}>
                {language === 'vi' ? 'Chi tiêu tháng này' : 'Spending this month'}
              </Text>
              <Text style={{ ...body(26, 800), color: '#171717', marginTop: 2 }}>
                2.450.000₫
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-end',
                  gap: 7,
                  height: 52,
                  marginTop: 12,
                }}
              >
                {BARS.map((bar, i) => (
                  <View
                    key={i}
                    style={{
                      flex: 1,
                      height: bar.height,
                      borderTopLeftRadius: 4,
                      borderTopRightRadius: 4,
                      borderBottomLeftRadius: 2,
                      borderBottomRightRadius: 2,
                      backgroundColor: bar.color,
                    }}
                  />
                ))}
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  gap: 14,
                  marginTop: 11,
                  paddingTop: 10,
                  borderTopWidth: 1,
                  borderTopColor: '#EFE6CF',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View
                    style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#F7AB63' }}
                  />
                  <Text style={{ ...body(11, 600), color: '#6F675A' }}>
                    {language === 'vi' ? 'Ăn uống · 850k' : 'Food · 850k'}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View
                    style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#A98FE8' }}
                  />
                  <Text style={{ ...body(11, 600), color: '#6F675A' }}>
                    {language === 'vi' ? 'Đi lại · 420k' : 'Travel · 420k'}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </Animated.View>
      </View>

      <View style={{ gap: 8 }}>
        <BalancedText
          accessibilityRole="header"
          style={{
            ...leading(display(38, 600, -0.035), 42),
            color: pal.ink,
          }}
        >
          {t('onboarding.welcome.title')}
        </BalancedText>

        <Text
          style={{
            ...body(17, 550),
            color: pal.ink,
            opacity: 0.8,
          }}
        >
          {slogan}
        </Text>
      </View>

      <View style={{ gap: 10, marginTop: 4 }}>
        {PROMISES.map(([icon, key, hue], k) => {
          const tile = tileOf(hue);

          return (
            <Animated.View
              key={key}
              entering={riseEntering(
                500,
                300 + k * 120,
                reduceMotion,
              )}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 12,
                  experimental_backgroundImage: tile.background,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Symbol
                  name={icon}
                  size={20}
                  fill={1}
                  color={tile.glyph}
                />
              </View>

              <Text
                style={{
                  ...body(16, 550),
                  color: pal.ink,
                  flex: 1,
                }}
              >
                {t(key)}
              </Text>
            </Animated.View>
          );
        })}
      </View>

      <PressScale
        scaleTo={0.97}
        onPress={onStart}
        accessibilityRole="button"
        style={{
          height: 58,
          marginTop: 4,
          borderRadius: 99,
          backgroundColor: pal.btnBg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ ...body(17, 700), color: pal.btnFg }}>
          {t('onboarding.welcome.start')}
        </Text>
      </PressScale>

      <RestoreFromBackupLink color={pal.ink} />
    </Animated.View>
  );
}
