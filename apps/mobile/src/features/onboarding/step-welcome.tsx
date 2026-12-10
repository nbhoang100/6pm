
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
import { HORIZON, tileOf, type OnboardingPalette } from './onboarding-palette';

const PROMISES = [
  ['bolt', 'onboarding.welcome.catch', 60],
  ['swipe', 'onboarding.welcome.swipe', 25],
  ['wb_twilight', 'onboarding.welcome.wake', 300],
] as const satisfies readonly (readonly [SymbolName, string, number])[];

function HorizonLine({ index }: { readonly index: number }) {
  const line = HORIZON[index] ?? HORIZON[0];
  const phase = useLoop(2400, index * 600, 0.5);

  const style = useAnimatedStyle(() => {
    const p = phase.value;
    const k = p < 0.5 ? p / 0.5 : (1 - p) / 0.5;

    return { opacity: 0.25 + 0.35 * k };
  });

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: line.inset,
          right: line.inset,
          top: '62%',
          marginTop: line.top,
          height: 3,
          borderRadius: 3,
          backgroundColor: line.color,
        },
        style,
      ]}
    />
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
        }}
      >
        {HORIZON.map((_, i) => (
          <HorizonLine key={i} index={i} />
        ))}

        <Animated.View
          entering={popEntering(800, 200, reduceMotion, ease.popIn)}
          style={{ width: '100%', alignItems: 'center' }}
        >
          {/* Sample figures for the welcome illustration, not real data. */}
          <View style={{ width: 264 }}>
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 20,
                borderWidth: 1,
                borderColor: '#EDEBE6',
                padding: 14,
                gap: 10,
                shadowColor: '#171717',
                shadowOpacity: 0.08,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 4 },
                elevation: 3,
              }}
            >
              <Text style={{ ...body(12, 600), color: '#8E8E93' }}>
                {language === 'vi' ? 'Tuần này' : 'This week'}
              </Text>
              <Text style={{ ...body(26, 700), color: '#171717' }}>
                2.450.000₫
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-end',
                  gap: 5,
                  height: 44,
                }}
              >
                {[12, 20, 16, 28, 22, 40, 26].map((h, i) => (
                  <View
                    key={i}
                    style={{
                      flex: 1,
                      height: h,
                      borderRadius: 3,
                      backgroundColor: i === 5 ? '#16A34A' : '#DCEBDF',
                    }}
                  />
                ))}
              </View>
            </View>
            <View
              style={{
                position: 'absolute',
                top: -12,
                right: -6,
                backgroundColor: '#E8F7ED',
                borderRadius: 99,
                paddingHorizontal: 10,
                paddingVertical: 6,
                shadowColor: '#171717',
                shadowOpacity: 0.08,
                shadowRadius: 6,
                shadowOffset: { width: 0, height: 2 },
                elevation: 2,
              }}
            >
              <Text style={{ ...body(12, 700), color: '#16A34A' }}>
                {language === 'vi' ? 'Lương +15.000.000₫' : 'Salary +15,000,000₫'}
              </Text>
            </View>
            <View
              style={{
                position: 'absolute',
                bottom: -12,
                left: -6,
                backgroundColor: '#FDF3E3',
                borderRadius: 99,
                paddingHorizontal: 10,
                paddingVertical: 6,
                shadowColor: '#171717',
                shadowOpacity: 0.08,
                shadowRadius: 6,
                shadowOffset: { width: 0, height: 2 },
                elevation: 2,
              }}
            >
              <Text style={{ ...body(12, 700), color: '#B45309' }}>
                {language === 'vi' ? 'Tiền điện · 850.000₫' : 'Electricity · 850,000₫'}
              </Text>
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
