import { useState } from 'react';
import { Text, View } from 'react-native';
import {
  Canvas,
  Circle,
  LinearGradient,
  Rect,
  Text as SkiaText,
  matchFont,
  vec,
} from '@shopify/react-native-skia';

import { useI18n } from '../../i18n/i18n';
import { Symbol } from '../../ui/icons/symbol';
import type { SymbolName } from '../../ui/icons/symbols.generated';
import { PressScale } from '../../ui/primitives/press-scale';
import { body, mono } from '../../ui/type/fonts';
import { V2Cat, type V2Pal } from '../today/spendmate-v2-ui';
import {
  badgePair,
  type BadgePair,
  type V2BadgeTone,
  type SettingsCategoryCell,
} from './settings-v2-model';

/** One row's 44 pt pastel tile. */
export function V2IconBadge({
  tone,
  dark,
  icon,
  size = 44,
}: {
  readonly tone: V2BadgeTone;
  readonly dark: boolean;
  readonly icon: SymbolName;
  readonly size?: number;
}) {
  const pair = badgePair(tone, dark);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: 14,
        backgroundColor: pair.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Symbol name={icon} size={size * 0.5} color={pair.fg} />
    </View>
  );
}

/** A pill value on a row's right: "VND (đ)", "8", "Sáng", or the amber "Đang cập nhật". */
export function V2Chip({
  pal,
  label,
  update = false,
}: {
  readonly pal: V2Pal;
  readonly label: string;
  readonly update?: boolean;
}) {
  return (
    <View
      style={{
        backgroundColor: update ? pal.amberSoft : pal.chip,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
      }}
    >
      <Text
        style={{
          ...body(12.5, update ? 800 : 700),
          color: update ? pal.amberDeep : pal.ink2,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

/**
 * One settings row of the sketch: 44 pt pastel tile, label with its sub-line, a pill
 * value, a chevron, and a hairline that stops short of the card's edges.
 */
export function V2Row({
  pal,
  dark,
  tone,
  icon,
  label,
  sub,
  chip,
  chipUpdate = false,
  chevron = true,
  trailing,
  progress,
  onPress,
  first = false,
  accessibilityLabel,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly tone: V2BadgeTone;
  readonly icon: SymbolName;
  readonly label: string;
  readonly sub?: string | undefined;
  readonly chip?: string | undefined;
  readonly chipUpdate?: boolean;
  readonly chevron?: boolean;
  readonly trailing?: React.ReactNode | undefined;
  readonly progress?: { readonly ratio: number; readonly color: string } | undefined;
  readonly onPress?: (() => void) | undefined;
  readonly first?: boolean;
  readonly accessibilityLabel?: string | undefined;
}) {
  return (
    <PressScale
      highlight
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={{ position: 'relative', paddingHorizontal: 14, paddingVertical: 12, minHeight: 66 }}
    >
      {!first ? (
        <View
          style={{
            position: 'absolute',
            left: 70,
            right: 14,
            top: 0,
            height: 1,
            backgroundColor: pal.line,
          }}
        />
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <V2IconBadge tone={tone} dark={dark} icon={icon} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text numberOfLines={1} style={{ ...body(15, 700), color: pal.ink }}>
            {label}
          </Text>
          {sub ? (
            <Text numberOfLines={1} style={{ ...body(12), color: pal.ink2 }}>
              {sub}
            </Text>
          ) : null}
          {progress ? (
            <View
              style={{
                height: 6,
                borderRadius: 99,
                backgroundColor: pal.chip,
                marginTop: 6,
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
        {chip ? <V2Chip pal={pal} label={chip} update={chipUpdate} /> : null}
        {trailing}
        {onPress && chevron ? (
          <Text style={{ fontSize: 20, fontWeight: '800', color: pal.ink3 }}>›</Text>
        ) : null}
      </View>
    </PressScale>
  );
}

/** One numbered group of the sketch: "01 · QUẢN LÝ TÀI CHÍNH" over a 24 pt card. */
export function V2Group({
  pal,
  number,
  title,
  countLabel,
  children,
}: {
  readonly pal: V2Pal;
  readonly number: string;
  readonly title: string;
  readonly countLabel: string;
  readonly children: React.ReactNode;
}) {
  return (
    <View style={{ marginTop: 22 }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          marginHorizontal: 4,
          marginBottom: 8,
        }}
      >
        <Text
          style={{
            ...body(11.5, 800),
            color: pal.ink3,
            letterSpacing: 1.4,
            textTransform: 'uppercase',
          }}
        >
          {`${number} · ${title}`}
        </Text>
        <Text style={{ ...body(11.5, 700), color: pal.ink3 }}>{countLabel}</Text>
      </View>
      <View
        style={{
          backgroundColor: pal.surface,
          borderWidth: 1,
          borderColor: pal.line,
          borderRadius: 24,
          overflow: 'hidden',
          boxShadow: '0 4px 16px rgba(120,80,10,.05)',
        }}
      >
        {children}
      </View>
    </View>
  );
}

/** "SpendMate Pro" with its gold-to-pink gradient, drawn by Skia like the slogan. */
function BannerName() {
  const font = matchFont({ fontFamily: 'System', fontSize: 26, fontWeight: '900' });
  const prefix = 'SpendMate ';
  const prefixWidth = font.measureText(prefix).width;
  const totalWidth = Math.ceil(prefixWidth + font.measureText('Pro').width) + 2;
  return (
    <Canvas style={{ width: totalWidth, height: 32 }}>
      <SkiaText x={0} y={26} text={prefix} font={font} color="#ffffff" />
      <SkiaText x={prefixWidth} y={26} text="Pro" font={font}>
        <LinearGradient
          start={vec(0, 0)}
          end={vec(totalWidth, 0)}
          colors={['#fde68a', '#fbbf24', '#f9a8d4']}
        />
      </SkiaText>
    </Canvas>
  );
}

/**
 * The multicolour Pro banner: a purple-to-blue gradient with teal, pink and purple
 * glows, the crowned cat with its eyes open, and the translated "coming soon" chip.
 */
export function ProBanner({ onPress }: { readonly onPress: () => void }) {
  const { t } = useI18n();
  const [size, setSize] = useState({ width: 360, height: 128 });
  return (
    <PressScale
      scaleTo={0.985}
      accessibilityRole="button"
      accessibilityLabel={t('v2.settings.proComing')}
      onPress={onPress}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        if (width > 0 && (width !== size.width || height !== size.height)) {
          setSize({ width, height });
        }
      }}
      style={{
        marginTop: 12,
        minHeight: 128,
        borderRadius: 28,
        overflow: 'hidden',
        boxShadow: '0 14px 30px rgba(109,40,217,.38)',
      }}
    >
      <Canvas style={{ position: 'absolute', inset: 0 }}>
        <Rect x={0} y={0} width={size.width} height={size.height}>
          <LinearGradient
            start={vec(0, 0)}
            end={vec(size.width, size.height)}
            colors={['#2a0a5e', '#5b21b6', '#9333ea', '#db2777', '#2563eb', '#0891b2']}
          />
        </Rect>
        <Circle
          cx={size.width * 0.88}
          cy={size.height * 0.12}
          r={64}
          color="#2dd4bf"
          opacity={0.5}
        />
        <Circle
          cx={size.width * 0.62}
          cy={size.height * 1.08}
          r={72}
          color="#ec4899"
          opacity={0.55}
        />
        <Circle
          cx={size.width * 0.08}
          cy={-size.height * 0.12}
          r={60}
          color="#a855f7"
          opacity={0.6}
        />
        <Circle
          cx={size.width * 0.12}
          cy={size.height * 0.22}
          r={1.6}
          color="#ffffff"
          opacity={0.95}
        />
        <Circle
          cx={size.width * 0.55}
          cy={size.height * 0.12}
          r={1.4}
          color="#fde68a"
          opacity={0.9}
        />
        <Circle
          cx={size.width * 0.78}
          cy={size.height * 0.68}
          r={1.5}
          color="#a5f3fc"
          opacity={0.9}
        />
        <Circle
          cx={size.width * 0.34}
          cy={size.height * 0.82}
          r={1.3}
          color="#f9a8d4"
          opacity={0.9}
        />
      </Canvas>
      <View
        style={{
          padding: 18,
          minHeight: 128,
          justifyContent: 'center',
        }}
      >
        <View style={{ maxWidth: 225 }}>
          <BannerName />
          <View
            style={{
              marginTop: 12,
              alignSelf: 'flex-start',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: 'rgba(255,255,255,.2)',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,.45)',
              paddingHorizontal: 11,
              paddingVertical: 6,
              borderRadius: 999,
            }}
          >
            <Symbol name="auto_awesome" size={12} color="#ffffff" />
            <Text style={{ ...body(11, 800), color: '#ffffff', letterSpacing: 1.2 }}>
              {t('v2.settings.comingSoon')}
            </Text>
          </View>
        </View>
      </View>
      <View style={{ position: 'absolute', right: 10, top: 4 }}>
        <V2Cat width={96} openEyes crowned />
      </View>
    </PressScale>
  );
}

/** A barcode: black bars with the mono caption underneath. */
function Barcode({
  widths,
  height,
  caption,
  color,
}: {
  readonly widths: readonly number[];
  readonly height: number;
  readonly caption: string;
  readonly color: string;
}) {
  return (
    <View style={{ alignItems: 'center', gap: 4, opacity: 0.45 }}>
      <View style={{ flexDirection: 'row', gap: 2, alignItems: 'flex-end' }}>
        {widths.map((w, i) => (
          <View key={i} style={{ width: w, height, backgroundColor: color }} />
        ))}
      </View>
      <Text style={{ ...mono(7.5, 600, 3.2), color }}>{caption}</Text>
    </View>
  );
}

/** The foot of Settings: the small cat, the name, the motto, the version, a barcode. */
export function SettingsFooter({
  pal,
  version,
}: {
  readonly pal: V2Pal;
  readonly version: string;
}) {
  const { t } = useI18n();
  return (
    <View
      style={{
        marginTop: 22,
        paddingTop: 16,
        borderTopWidth: 1.5,
        borderTopColor: pal.line,
        borderStyle: 'dashed',
        alignItems: 'center',
      }}
    >
      <V2Cat width={44} />
      <Text
        style={{
          ...body(16, 800),
          fontWeight: '900',
          letterSpacing: -0.2,
          color: pal.ink,
          marginTop: 5,
        }}
      >
        SpendMate
      </Text>
      <Text style={{ ...body(12.5, 600), color: pal.ink2, marginTop: 2 }}>{t('v2.slogan')}</Text>
      <View
        style={{
          marginTop: 8,
          backgroundColor: pal.amberSoft,
          paddingHorizontal: 10,
          paddingVertical: 4,
          borderRadius: 999,
        }}
      >
        <Text style={{ ...body(11, 800), color: pal.amberDeep, letterSpacing: 1 }}>
          {`v${version}`}
        </Text>
      </View>
      <View style={{ marginTop: 12 }}>
        <Barcode
          widths={[2, 4, 2, 6, 2, 3, 5, 2]}
          height={16}
          caption="SPENDMATE"
          color={pal.ink3}
        />
      </View>
    </View>
  );
}

/** One cell of the category grid: a pastel tile with the category's name under it. */
export function CategoryCell({
  pal,
  dark,
  cell,
  onPress,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly cell: SettingsCategoryCell;
  readonly onPress: () => void;
}) {
  const { t } = useI18n();
  const pair: BadgePair = dark
    ? { bg: cell.pastel.darkBg, fg: cell.pastel.darkFg }
    : { bg: cell.pastel.lightBg, fg: cell.pastel.lightFg };
  const displayName = cell.labelKey ? t(cell.labelKey) : cell.name;
  return (
    <PressScale
      scaleTo={0.93}
      accessibilityRole="button"
      accessibilityLabel={t('v2.settings.editCategoryLabel', { name: displayName })}
      onPress={onPress}
      style={{
        borderWidth: 1.5,
        borderColor: pal.line,
        backgroundColor: pal.surface3,
        borderRadius: 15,
        paddingHorizontal: 2,
        paddingVertical: 8,
        alignItems: 'center',
        gap: 4,
      }}
    >
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 12,
          backgroundColor: pair.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Symbol name={cell.symbol} size={19} color={pair.fg} />
      </View>
      <Text numberOfLines={2} style={{ ...body(11, 700), color: pal.ink, textAlign: 'center' }}>
        {displayName}
      </Text>
    </PressScale>
  );
}

/**
 * One choice row inside a sheet: a pastel tile, a name with its sub-line, and on the
 * right either an amber check, a pill chip, or a chevron.
 */
export function SheetChoiceRow({
  pal,
  dark,
  tone,
  icon,
  symbolText,
  title,
  sub,
  selected = false,
  dimmed = false,
  chip,
  chipUpdate = false,
  chevron = false,
  onPress,
  accessibilityLabel,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly tone: V2BadgeTone;
  readonly icon?: SymbolName | undefined;
  readonly symbolText?: string | undefined;
  readonly title: string;
  readonly sub?: string | undefined;
  readonly selected?: boolean;
  readonly dimmed?: boolean;
  readonly chip?: string | undefined;
  readonly chipUpdate?: boolean;
  readonly chevron?: boolean;
  readonly onPress: () => void;
  readonly accessibilityLabel?: string | undefined;
}) {
  return (
    <PressScale
      scaleTo={0.98}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginTop: 10,
        paddingHorizontal: 14,
        paddingVertical: 12,
        backgroundColor: selected ? pal.amberSoft : pal.surface3,
        borderWidth: 1.5,
        borderColor: selected ? pal.amber : pal.line,
        borderRadius: 18,
        opacity: dimmed ? 0.55 : 1,
      }}
    >
      {icon ? <V2IconBadge tone={tone} dark={dark} icon={icon} size={40} /> : null}
      {symbolText ? (
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 13,
            backgroundColor: badgePair(tone, dark).bg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ ...body(17, 800), color: badgePair(tone, dark).fg }}>{symbolText}</Text>
        </View>
      ) : null}
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text numberOfLines={1} style={{ ...body(15.5, 800), color: pal.ink }}>
          {title}
        </Text>
        {sub ? (
          <Text numberOfLines={1} style={{ ...body(12.5), color: pal.ink2 }}>
            {sub}
          </Text>
        ) : null}
      </View>
      {chip ? <V2Chip pal={pal} label={chip} update={chipUpdate} /> : null}
      {selected ? (
        <View
          style={{
            width: 26,
            height: 26,
            borderRadius: 13,
            alignItems: 'center',
            justifyContent: 'center',
            experimental_backgroundImage: pal.gradient,
            boxShadow: '0 4px 10px rgba(185,110,4,.3)',
          }}
        >
          <Symbol name="check" size={14} color="#ffffff" />
        </View>
      ) : null}
      {chevron ? <Text style={{ fontSize: 18, fontWeight: '800', color: pal.ink3 }}>›</Text> : null}
    </PressScale>
  );
}
