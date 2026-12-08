import { Text, View } from 'react-native';
import { migrateThemeId, themeTokens } from '@6pm/theme';

import { useI18n } from '../../i18n/i18n';
import { Symbol } from '../../ui/icons/symbol';
import { PressScale } from '../../ui/primitives/press-scale';
import { useTheme } from '../../ui/theme/theme';
import { body } from '../../ui/type/fonts';

const NAMES = {
  emerald: 'Emerald',
  midnight: 'Midnight',
  sand: 'Sand',
} as const;

export function SettingsLookCard({
  onPress,
}: {
  readonly onPress: () => void;
}) {
  const { look, palette } = useTheme();
  const { t } = useI18n();
  const id = migrateThemeId(look);
  const tokens = themeTokens(id);

  return (
    <PressScale
      inScroll
      accessibilityRole="button"
      accessibilityLabel={`${t('settings.look')}: ${NAMES[id]}`}
      onPress={onPress}
      style={{
        minHeight: 54,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 16,
        backgroundColor: palette.cell,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: 12,
          backgroundColor: tokens.accent,
        }}
      />
      <Text
        style={{
          ...body(15, 600),
          color: palette.ink,
          flex: 1,
        }}
      >
        {t('settings.look')}
      </Text>
      <Text
        style={{
          ...body(14, 500),
          color: palette.inkSoft,
        }}
      >
        {NAMES[id]}
      </Text>
      <Symbol
        name="chevron_right"
        size={18}
        color={palette.inkSoft}
      />
    </PressScale>
  );
}
