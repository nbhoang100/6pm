import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { isSymbolName, Symbol } from '../../ui/icons/symbol';
import { PressScale } from '../../ui/primitives/press-scale';
import { useTheme } from '../../ui/theme/theme';
import { body } from '../../ui/type/fonts';

const ICON_COLORS: Readonly<Record<string, string>> = {
  payments: '#34C759',
  receipt_long: '#FF9500',
  category: '#AF52DE',
  translate: '#007AFF',
  notifications: '#FF3B30',
  notifications_off: '#8E8E93',
  widgets: '#007AFF',
  lock: '#5856D6',
  visibility: '#5856D6',
  visibility_off: '#8E8E93',
  qr_code_scanner: '#007AFF',
  ios_share: '#007AFF',
  contactless: '#34C759',
  handshake: '#FF9500',
  schedule: '#FF9500',
};

/** "YOUR DAY", with an optional note on the right, over a group of rows. */
export function SettingsSection({
  title,
  note,
  children,
}: {
  readonly title: string;
  readonly note?: string;
  readonly children: ReactNode;
}) {
  const { palette } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          paddingHorizontal: 6,
        }}
      >
        <Text
          accessibilityRole="header"
          style={{ fontSize: 13, fontWeight: '600', textTransform: 'uppercase', color: palette.inkSoft }}
        >
          {title}
        </Text>
        {note ? <Text style={{ ...body(13), color: palette.inkSoft }}>{note}</Text> : null}
      </View>
      <View
        style={{
          borderRadius: 16,
          backgroundColor: '#FFFFFF',
          borderWidth: 1,
          borderColor: '#E5E5EA',
          overflow: 'hidden',
        }}
      >
        {children}
      </View>
    </View>
  );
}

/**
 * One settings row: a 32 pt chip tile with its glyph, the label, and on the right either the
 * current value with a chevron (tappable) or a trailing control such as a switch.
 */
export function SettingRow({
  icon,
  label,
  sub,
  value,
  valueColor,
  first = false,
  subLines = 1,
  onPress,
  trailing,
}: {
  readonly icon: string;
  readonly label: string;
  readonly sub?: string;
  readonly value?: string;
  /** The value's ink when it warns (a setting that needs something); soft otherwise. */
  readonly valueColor?: string;
  readonly first?: boolean;
  /** Lines the sub may take before it is cut short: one, unless a screen needs its words whole. */
  readonly subLines?: number;
  readonly onPress?: () => void;
  readonly trailing?: ReactNode;
}) {
  const { palette } = useTheme();
  return (
    <PressScale
      highlight
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={{ flexDirection: 'row', alignItems: 'center', minHeight: 54, gap: 10, paddingHorizontal: 12 }}
    >
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 10,
          backgroundColor: ICON_COLORS[icon] ?? '#636366',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {isSymbolName(icon) ? <Symbol name={icon} size={19} color="#FFFFFF" /> : null}
      </View>
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: sub ? 10 : 8,
          minHeight: 54,
          paddingVertical: sub ? 9 : 8,
          borderTopWidth: 0.5,
          borderTopColor: first ? 'transparent' : palette.hair,
        }}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontSize: 16, color: '#171717' }}>{label}</Text>
          {sub ? (
            <Text numberOfLines={subLines} style={{ fontSize: 12, color: '#636366' }}>
              {sub}
            </Text>
          ) : null}
        </View>
        {value ? (
          <Text style={{ fontSize: 14, color: valueColor ?? '#636366' }}>{value}</Text>
        ) : null}
        {onPress ? (
          <Symbol name="chevron_right" size={20} color={palette.ink} style={{ opacity: 0.35 }} />
        ) : null}
        {trailing}
      </View>
    </PressScale>
  );
}
