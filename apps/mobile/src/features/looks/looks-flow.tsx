import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import {
  THEME_IDS,
  migrateThemeId,
  themeTokens,
  type ThemeId,
  type LookId,
} from '@6pm/theme';

import { useI18n } from '../../i18n/i18n';
import { useTheme } from '../../ui/theme/theme';
import { PressScale } from '../../ui/primitives/press-scale';
import { Symbol } from '../../ui/icons/symbol';
import { body } from '../../ui/type/fonts';
import {
  useLookSettings,
  useLookSettingsStore,
} from './look-settings-provider';

const NAMES: Record<ThemeId, string> = {
  emerald: 'Emerald',
  midnight: 'Midnight',
  sand: 'Sand',
};

// Temporary storage bridge until the legacy LookId
// contract is removed from the remaining consumers.


export function LooksFlow(
  _props: { readonly initial: LookId | null },
) {
  const router = useRouter();
  const { language } = useI18n();
  const { palette } = useTheme();
  const { look } = useLookSettings();
  const store = useLookSettingsStore();
  const selected = migrateThemeId(look);
  const vi = language === 'vi';

  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0,0,0,0.35)',
      }}
    >
      <PressScale
        accessibilityRole="button"
        accessibilityLabel={vi ? 'Đóng' : 'Close'}
        onPress={() => router.back()}
        style={{ flex: 1 }}
      >
        <View style={{ flex: 1 }} />
      </PressScale>

      <View
        style={{
          backgroundColor: palette.sheetSolid,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          padding: 20,
          paddingBottom: 48,
          gap: 12,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 8,
          }}
        >
          <Text
            style={{
              ...body(20, 700),
              color: palette.ink,
            }}
          >
            {vi ? 'Màu giao diện' : 'Appearance'}
          </Text>

          <PressScale
            accessibilityRole="button"
            onPress={() => router.back()}
          >
            <Text
              style={{
                ...body(15, 600),
                color: palette.accent,
              }}
            >
              {vi ? 'Xong' : 'Done'}
            </Text>
          </PressScale>
        </View>

        {THEME_IDS.map((id) => {
          const tokens = themeTokens(id);
          const active = selected === id;

          return (
            <PressScale
              key={id}
              accessibilityRole="radio"
              accessibilityLabel={NAMES[id]}
              accessibilityState={{ checked: active }}
              onPress={() => {
                store.setLook(id, () => true);
              }}
              style={{
                minHeight: 64,
                borderRadius: 16,
                paddingHorizontal: 16,
                backgroundColor: palette.cell,
                borderWidth: 1,
                borderColor: active
                  ? palette.accent
                  : palette.hair,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: tokens.background,
                  borderWidth: 5,
                  borderColor: tokens.accent,
                }}
              />

              <Text
                style={{
                  ...body(16, 600),
                  color: palette.ink,
                  flex: 1,
                }}
              >
                {NAMES[id]}
              </Text>

              {active ? (
                <Symbol
                  name="check"
                  size={22}
                  color={palette.accent}
                />
              ) : null}
            </PressScale>
          );
        })}
      </View>
    </View>
  );
}
