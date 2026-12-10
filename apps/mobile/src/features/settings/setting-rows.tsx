import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { isSymbolName, Symbol } from '../../ui/icons/symbol';
import { PressScale } from '../../ui/primitives/press-scale';
import { DashedRule } from '../../ui/dashed-rule';
import { PaperEdge } from '../../ui/paper-edge';
import { body, mono } from '../../ui/type/fonts';

/** One icon's pastel tile and its deep glyph, as the receipt sketch colours them. */
const ICON_TILE: Readonly<Record<string, { readonly bg: string; readonly fg: string }>> = {
  payments: { bg: '#E2F5E8', fg: '#12805C' },
  receipt_long: { bg: '#FFE9D6', fg: '#B45309' },
  category: { bg: '#EFE7FF', fg: '#6D28D9' },
  translate: { bg: '#E3EFFF', fg: '#0A6CFF' },
  notifications: { bg: '#FDECEC', fg: '#D93A3A' },
  notifications_off: { bg: '#F0E7CF', fg: '#8A7F6A' },
  widgets: { bg: '#E3EFFF', fg: '#0A6CFF' },
  lock: { bg: '#EFE7FF', fg: '#6D28D9' },
  visibility: { bg: '#E3EFFF', fg: '#0A6CFF' },
  visibility_off: { bg: '#F0E7CF', fg: '#8A7F6A' },
  qr_code_scanner: { bg: '#E3EFFF', fg: '#0A6CFF' },
  ios_share: { bg: '#E3EFFF', fg: '#0A6CFF' },
  contactless: { bg: '#E2F5E8', fg: '#12805C' },
  handshake: { bg: '#FFE9D6', fg: '#B45309' },
  schedule: { bg: '#FFE9D6', fg: '#B45309' },
  download: { bg: '#E3EFFF', fg: '#0A6CFF' },
  target: { bg: '#FFF3D6', fg: '#B45309' },
  currency_exchange: { bg: '#E2F5E8', fg: '#12805C' },
  savings: { bg: '#E2F5E8', fg: '#12805C' },
  celebration: { bg: '#FDECEC', fg: '#D93A3A' },
};

/** The tape across a ticket's top: the same strip on every ticket of the roll. */
const TAPE = (
  <View
    style={{
      position: 'absolute',
      top: -9,
      left: '50%',
      marginLeft: -37,
      width: 74,
      height: 17,
      backgroundColor: 'rgba(255,233,168,0.85)',
      borderRadius: 2,
      transform: [{ rotate: '-2deg' }],
    }}
  />
);

/** One receipt ticket: a numbered, mono-headed group with a taped top and a torn bottom. */
export function SettingsSection({
  title,
  number,
  note,
  children,
}: {
  readonly title: string;
  /** "01", "02", … — the ticket's number on the receipt roll. */
  readonly number?: string;
  readonly note?: string;
  readonly children: ReactNode;
}) {
  return (
    <View style={{ marginTop: 12 }}>
      <View
        style={{
          backgroundColor: '#FFFDF6',
          borderWidth: 1,
          borderColor: '#EDE4CC',
          borderRadius: 8,
          paddingHorizontal: 14,
          paddingTop: 12,
          paddingBottom: 14,
          shadowColor: '#5A4614',
          shadowOpacity: 0.12,
          shadowRadius: 22,
          shadowOffset: { width: 0, height: 8 },
          elevation: 3,
        }}
      >
        {TAPE}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            paddingBottom: 8,
            borderBottomWidth: 2,
            borderBottomColor: '#16150F',
            marginBottom: 2,
          }}
        >
          <Text
            accessibilityRole="header"
            style={{
              ...mono(11, 600, 0.09),
              color: '#8A7F6A',
              textTransform: 'uppercase',
            }}
          >
            {number ? `${number} · ${title}` : title}
          </Text>
          {note ? <Text style={{ ...body(11, 500), color: '#8A7F6A' }}>{note}</Text> : null}
        </View>
        {children}
      </View>
      <PaperEdge color="#FFFDF6" height={8} step={14} />
    </View>
  );
}

/**
 * One settings row on a receipt ticket: a 36 pt pastel tile with its glyph, the label with its
 * sub-line, and on the right either the current value with a chevron (tappable) or a trailing
 * control such as a switch. Rows are split by dashed rules; a pot row can carry its progress
 * bar underneath.
 */
export function SettingRow({
  icon,
  label,
  sub,
  subMono = false,
  value,
  valueColor,
  first = false,
  subLines = 1,
  progress,
  hideChevron = false,
  onPress,
  trailing,
}: {
  readonly icon: string;
  readonly label: string;
  readonly sub?: string;
  /** The sub is a mono figure (a pot's saved / target), not a description. */
  readonly subMono?: boolean;
  readonly value?: string;
  /** The value's ink when it warns (a setting that needs something); soft otherwise. */
  readonly valueColor?: string;
  readonly first?: boolean;
  /** Lines the sub may take before it is cut short: one, unless a screen needs its words whole. */
  readonly subLines?: number;
  /** A pot's fill, drawn as a thin bar under the row: 0–1, in the given colour. */
  readonly progress?: { readonly ratio: number; readonly color: string };
  /** The row still opens its page on a tap, but shows no chevron (a switch does the work). */
  readonly hideChevron?: boolean;
  readonly onPress?: () => void;
  readonly trailing?: ReactNode;
}) {
  const tile = ICON_TILE[icon] ?? { bg: '#F0E7CF', fg: '#8A7F6A' };
  return (
    <PressScale
      highlight
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 10 }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          backgroundColor: tile.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {isSymbolName(icon) ? <Symbol name={icon} size={20} color={tile.fg} /> : null}
      </View>
      <View style={{ flex: 1, minHeight: 48, justifyContent: 'center' }}>
        {!first ? <DashedRule color="#DDD6C2" /> : null}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingTop: 9,
            paddingBottom: progress ? 5 : 9,
          }}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ ...body(14, 700), color: '#171717' }}>{label}</Text>
            {sub ? (
              <Text
                numberOfLines={subLines}
                style={
                  subMono
                    ? { ...mono(11, 500), color: '#9A8F78' }
                    : { ...body(11), color: '#9A8F78' }
                }
              >
                {sub}
              </Text>
            ) : null}
          </View>
          {value ? (
            <Text style={{ ...body(12.5, 600), color: valueColor ?? '#6F675A' }}>{value}</Text>
          ) : null}
          {onPress && !hideChevron ? (
            <Text style={{ fontSize: 18, fontWeight: '800', color: '#B9AC8D' }}>›</Text>
          ) : null}
          {trailing}
        </View>
        {progress ? (
          <View
            style={{
              height: 6,
              borderRadius: 99,
              backgroundColor: '#F0E7CF',
              marginBottom: 9,
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                height: 6,
                borderRadius: 99,
                backgroundColor: progress.color,
                width: `${Math.round(Math.min(1, Math.max(0, progress.ratio)) * 100)}%`,
              }}
            />
          </View>
        ) : null}
      </View>
    </PressScale>
  );
}
