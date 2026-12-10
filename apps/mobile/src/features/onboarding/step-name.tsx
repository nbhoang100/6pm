import { ScrollView, Text, View } from 'react-native';

import { normalizeProfileName } from '../../data/profile-name';
import { useI18n } from '../../i18n/i18n';
import { PressScale } from '../../ui/primitives/press-scale';
import { body, mono } from '../../ui/type/fonts';
import { PaperEdge } from '../../ui/paper-edge';
import { haptics } from '../../ui/haptics';
import { NameForm } from '../profile/name-form';

import type { OnboardingPalette } from './onboarding-palette';

/**
 * Onboarding step 2: "Bạn tên gì?" — a receipt card in sync with the other onboarding
 * screens, with its own Continue / Skip buttons (the shared CTA is hidden on this step).
 * Continue is disabled while the trimmed name is empty; Skip proceeds without a name.
 */
export function StepName({
  pal,
  name,
  onName,
  onContinue,
  onSkip,
}: {
  readonly pal: OnboardingPalette;
  readonly name: string;
  readonly onName: (value: string) => void;
  readonly onContinue: () => void;
  readonly onSkip: () => void;
}) {
  const { language } = useI18n();
  const vi = language === 'vi';
  const trimmed = normalizeProfileName(name);
  const canContinue = trimmed.length > 0;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingTop: 20, paddingBottom: 12 }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            backgroundColor: '#FFFDF6',
            borderWidth: 1,
            borderColor: '#E9DFC9',
            borderRadius: 6,
            paddingTop: 6,
            paddingHorizontal: 16,
            paddingBottom: 10,
            boxShadow: '0 2px 10px rgba(60,48,20,0.06)',
          }}
        >
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: -13,
              left: '50%',
              marginLeft: -59,
              width: 118,
              height: 24,
              backgroundColor: 'rgba(246,220,141,0.75)',
              transform: [{ rotate: '-1.6deg' }],
            }}
          />
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: 10,
              paddingBottom: 6,
            }}
          >
            <Text style={{ ...mono(11, 500, 0.14), color: '#8A8172' }}>
              SPENDMATE
            </Text>
            <Text style={{ ...mono(11, 500, 0.14), color: '#8A8172' }}>
              {vi ? 'BƯỚC 2 / 4' : 'STEP 2 OF 4'}
            </Text>
          </View>
          <NameForm name={name} onName={onName} />
        </View>
        <PaperEdge color="#FFFDF6" height={9} step={14} />
      </ScrollView>

      <View style={{ gap: 8, paddingTop: 12 }}>
        <PressScale
          scaleTo={0.98}
          disabled={!canContinue}
          accessibilityRole="button"
          onPress={() => {
            if (!canContinue) return;
            haptics.tap();
            onContinue();
          }}
          style={{
            backgroundColor: '#1C1A17',
            borderRadius: 12,
            minHeight: 48,
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 14,
            opacity: canContinue ? 1 : 0.35,
          }}
        >
          <Text style={{ ...body(16, 700), color: '#FFFDF6' }}>
            {vi ? 'Tiếp tục →' : 'Continue →'}
          </Text>
        </PressScale>
        <PressScale
          scaleTo={0.98}
          accessibilityRole="button"
          onPress={() => {
            haptics.tap();
            onSkip();
          }}
          style={{
            minHeight: 40,
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 10,
            paddingHorizontal: 16,
          }}
        >
          <Text style={{ ...body(14, 500), color: pal.inkSoft }}>
            {vi ? 'Bỏ qua' : 'Skip'}
          </Text>
        </PressScale>
      </View>
    </View>
  );
}
