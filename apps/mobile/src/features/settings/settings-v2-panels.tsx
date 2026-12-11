import { ScrollView, Text, View } from 'react-native';
import Animated, { ReduceMotion, SlideInRight, SlideOutRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Language } from '@6pm/i18n';

import { useI18n } from '../../i18n/i18n';
import { Symbol } from '../../ui/icons/symbol';
import { useDesignInsets } from '../../ui/layout/design-insets';
import { PressScale } from '../../ui/primitives/press-scale';
import { PaperEdge } from '../../ui/paper-edge';
import { body } from '../../ui/type/fonts';
import type { V2Pal } from '../today/spendmate-v2-ui';
import {
  V2_LANGUAGE_CHOICES,
  V2_THEME_PREVIEWS,
  type SettingsCategoryCell,
  type V2LanguageChoice,
  type V2ThemePreview,
} from './settings-v2-model';
import { CategoryCell, V2Chip, V2IconBadge, V2Row } from './settings-v2-parts';
import { ThemePreviewCard } from './settings-v2-theme-card';

/** A full-screen panel sliding in from the right, over the settings list. */
function PanelContainer({
  pal,
  children,
}: {
  readonly pal: V2Pal;
  readonly children: React.ReactNode;
}) {
  const safe = useSafeAreaInsets();
  return (
    <Animated.View
      entering={SlideInRight.duration(320).reduceMotion(ReduceMotion.System)}
      exiting={SlideOutRight.duration(260).reduceMotion(ReduceMotion.System)}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 50,
        backgroundColor: pal.bg,
        paddingTop: safe.top + 12,
      }}
    >
      {children}
    </Animated.View>
  );
}

function PanelBackButton({ pal, onBack }: { readonly pal: V2Pal; readonly onBack: () => void }) {
  const { t } = useI18n();
  return (
    <PressScale
      scaleTo={0.9}
      accessibilityRole="button"
      accessibilityLabel={t('v2.settings.backToSettings')}
      onPress={onBack}
      style={{
        width: 40,
        height: 40,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: pal.line,
        backgroundColor: pal.surface,
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 4px 14px rgba(120,80,10,.08)',
      }}
    >
      <Symbol name="arrow_back" size={19} color={pal.ink} />
    </PressScale>
  );
}

function PanelHeader({
  pal,
  title,
  sub,
  chip,
  onBack,
  right,
  titleSize = 22,
}: {
  readonly pal: V2Pal;
  readonly title: string;
  readonly sub?: string;
  readonly chip?: string;
  readonly onBack: () => void;
  readonly right?: React.ReactNode;
  readonly titleSize?: number;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 18,
        paddingBottom: 14,
      }}
    >
      <PanelBackButton pal={pal} onBack={onBack} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text
          numberOfLines={1}
          style={{
            ...body(titleSize, 800),
            fontWeight: '900',
            letterSpacing: -0.4,
            color: pal.ink,
          }}
        >
          {title}
        </Text>
        {sub ? (
          <Text numberOfLines={1} style={{ ...body(12.5), color: pal.ink2, marginTop: 2 }}>
            {sub}
          </Text>
        ) : null}
      </View>
      {chip ? <V2Chip pal={pal} label={chip} /> : null}
      {right}
    </View>
  );
}

/** "Danh mục chi tiêu": the 4-column grid, the add button, and the hint. */
export function CategoriesPanel({
  pal,
  dark,
  cells,
  onBack,
  onEdit,
  onAdd,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly cells: readonly SettingsCategoryCell[];
  readonly onBack: () => void;
  readonly onEdit: (cell: SettingsCategoryCell) => void;
  readonly onAdd: () => void;
}) {
  const { t } = useI18n();
  const { sheetBottom } = useDesignInsets();
  return (
    <PanelContainer pal={pal}>
      <PanelHeader
        pal={pal}
        title={t('v2.settings.categoriesTitle')}
        sub={t('v2.settings.categoriesCount', { count: cells.length })}
        chip={String(cells.length)}
        onBack={onBack}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingTop: 4,
          paddingBottom: sheetBottom,
        }}
      >
        <View style={{ gap: 7 }}>
          {Array.from({ length: Math.ceil(cells.length / 4) }, (_, rowIndex) => (
            <View key={rowIndex} style={{ flexDirection: 'row', gap: 7 }}>
              {cells.slice(rowIndex * 4, rowIndex * 4 + 4).map((cell) => (
                <View key={cell.row.id} style={{ flex: 1 }}>
                  <CategoryCell pal={pal} dark={dark} cell={cell} onPress={() => onEdit(cell)} />
                </View>
              ))}
              {cells.slice(rowIndex * 4, rowIndex * 4 + 4).length < 4
                ? Array.from(
                    { length: 4 - cells.slice(rowIndex * 4, rowIndex * 4 + 4).length },
                    (_, i) => <View key={`pad-${i}`} style={{ flex: 1 }} />,
                  )
                : null}
            </View>
          ))}
        </View>
        <PressScale
          scaleTo={0.98}
          accessibilityRole="button"
          onPress={onAdd}
          style={{
            marginTop: 14,
            height: 54,
            borderRadius: 20,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            experimental_backgroundImage: pal.gradient,
            boxShadow: '0 12px 26px rgba(185,110,4,.32)',
          }}
        >
          <Symbol name="add" size={19} color="#ffffff" />
          <Text style={{ ...body(15.5, 800), color: '#ffffff' }}>
            {t('v2.settings.addCategory')}
          </Text>
        </PressScale>
        <Text
          style={{
            ...body(12.5),
            color: pal.ink3,
            textAlign: 'center',
            marginTop: 14,
            marginHorizontal: 4,
          }}
        >
          {t('v2.settings.categoriesHint')}
        </Text>
      </ScrollView>
    </PanelContainer>
  );
}

/** "Ngôn ngữ": pick a draft, only Lưu applies it; Back keeps the old one. */
export function LanguagePanel({
  pal,
  draft,
  phoneOwnName,
  ownName,
  onPick,
  onBack,
  onSave,
}: {
  readonly pal: V2Pal;
  readonly draft: V2LanguageChoice;
  readonly phoneOwnName: string;
  readonly ownName: (language: Language) => string;
  readonly onPick: (choice: V2LanguageChoice) => void;
  readonly onBack: () => void;
  readonly onSave: () => void;
}) {
  const { t } = useI18n();
  const { sheetBottom } = useDesignInsets();
  return (
    <PanelContainer pal={pal}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          paddingHorizontal: 18,
          paddingBottom: 14,
        }}
      >
        <View style={{ width: 44 }}>
          <PanelBackButton pal={pal} onBack={onBack} />
        </View>
        <Text
          style={{
            ...body(22, 800),
            fontWeight: '900',
            letterSpacing: -0.4,
            color: pal.ink,
            flex: 1,
            textAlign: 'center',
          }}
        >
          {t('settings.language')}
        </Text>
        <PressScale
          scaleTo={0.92}
          accessibilityRole="button"
          onPress={onSave}
          style={{
            width: 44,
            alignItems: 'flex-end',
            justifyContent: 'center',
            paddingVertical: 8,
          }}
        >
          <Text style={{ ...body(16.5, 800), color: pal.amberDeep }}>
            {t('settings.page.save')}
          </Text>
        </PressScale>
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingTop: 4,
          paddingBottom: sheetBottom,
        }}
      >
        <View
          style={{
            backgroundColor: pal.surface,
            borderWidth: 1,
            borderColor: pal.line,
            borderRadius: 28,
            overflow: 'hidden',
            boxShadow: '0 4px 16px rgba(120,80,10,.05)',
          }}
        >
          {V2_LANGUAGE_CHOICES.map((choice, index) => {
            const on = choice === draft;
            const label = choice === null ? t('settings.languagePhone') : ownName(choice);
            const sub = choice === null ? phoneOwnName : undefined;
            return (
              <PressScale
                key={choice ?? 'system'}
                highlight
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={sub ? `${label} — ${sub}` : label}
                onPress={() => onPick(choice)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  paddingHorizontal: 18,
                  paddingVertical: 13,
                  minHeight: 60,
                  borderTopWidth: index === 0 ? 0 : 1,
                  borderTopColor: pal.line,
                }}
              >
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ ...body(16.5, on ? 800 : 600), color: pal.ink, lineHeight: 21 }}>
                    {label}
                  </Text>
                  {sub ? (
                    <Text style={{ ...body(13), color: pal.ink2, marginTop: 2 }}>{sub}</Text>
                  ) : null}
                </View>
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    borderWidth: on ? 0 : 2,
                    borderColor: pal.line,
                    alignItems: 'center',
                    justifyContent: 'center',
                    ...(on
                      ? {
                          experimental_backgroundImage: pal.gradient,
                          boxShadow: '0 4px 10px rgba(185,110,4,.3)',
                        }
                      : {}),
                  }}
                >
                  {on ? <Symbol name="check" size={15} color="#ffffff" /> : null}
                </View>
              </PressScale>
            );
          })}
        </View>
      </ScrollView>
    </PanelContainer>
  );
}

/**
 * "Quyền riêng tư và bảo mật": the taped DỮ LIỆU ticket (Sao lưu, Mang lịch sử theo,
 * Xuất dữ liệu) and the "100% Riêng tư" card under it. No inner privacy row.
 */
export function PrivacyPanel({
  pal,
  dark,
  onBack,
  onBackup,
  onHistory,
  onExport,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly onBack: () => void;
  readonly onBackup: () => void;
  readonly onHistory: () => void;
  readonly onExport: () => void;
}) {
  const { t } = useI18n();
  const { sheetBottom } = useDesignInsets();
  return (
    <PanelContainer pal={pal}>
      <PanelHeader
        pal={pal}
        title={t('settings.group.privacySecurity')}
        titleSize={20}
        onBack={onBack}
        right={<View style={{ width: 40 }} />}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingTop: 16,
          paddingBottom: sheetBottom,
        }}
      >
        <View style={{ position: 'relative' }}>
          <View
            style={{
              position: 'absolute',
              top: -11,
              left: '50%',
              marginLeft: -47,
              width: 94,
              height: 23,
              borderRadius: 2,
              backgroundColor: dark ? 'rgba(246,189,96,.34)' : 'rgba(246,189,96,.5)',
              transform: [{ rotate: '-1.5deg' }],
              zIndex: 2,
              boxShadow: '0 1px 3px rgba(120,80,10,.12)',
            }}
          />
          <View
            style={{
              backgroundColor: pal.surface,
              borderWidth: 1,
              borderBottomWidth: 0,
              borderColor: pal.line,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              borderBottomLeftRadius: 4,
              borderBottomRightRadius: 4,
              paddingBottom: 8,
              boxShadow: '0 4px 16px rgba(120,80,10,.05)',
            }}
          >
            <Text
              style={{
                ...body(11.5, 800),
                color: pal.ink3,
                letterSpacing: 2.6,
                textTransform: 'uppercase',
                paddingHorizontal: 18,
                paddingTop: 20,
              }}
            >
              {t('settings.group.data')}
            </Text>
            <View
              style={{
                height: 2,
                borderRadius: 99,
                backgroundColor: pal.ink,
                opacity: 0.85,
                marginHorizontal: 18,
                marginTop: 11,
                marginBottom: 6,
              }}
            />
            <V2Row
              pal={pal}
              dark={dark}
              tone="blue"
              icon="cloud"
              label={t('backup.title')}
              sub={t('v2.settings.comingSoonSub')}
              chip={t('v2.settings.comingSoon')}
              chipUpdate
              chevron={false}
              first
              onPress={onBackup}
            />
            <V2Row
              pal={pal}
              dark={dark}
              tone="tan"
              icon="history"
              label={t('v2.settings.carryHistory')}
              sub={t('v2.settings.comingSoonSub')}
              chip={t('v2.settings.comingSoon')}
              chipUpdate
              chevron={false}
              onPress={onHistory}
            />
            <V2Row
              pal={pal}
              dark={dark}
              tone="mint"
              icon="download"
              label={t('export.title')}
              chip="CSV · Sheets"
              onPress={onExport}
            />
          </View>
          <PaperEdge color={pal.surface} height={8} step={14} />
        </View>
        <View
          style={{
            marginTop: 22,
            borderRadius: 24,
            paddingHorizontal: 14,
            paddingVertical: 12,
            backgroundColor: pal.surface,
            borderWidth: 1,
            borderColor: pal.line,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            boxShadow: '0 4px 16px rgba(120,80,10,.05)',
          }}
        >
          <V2IconBadge tone="mint" dark={dark} icon="verified" />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ ...body(15, 700), color: pal.ink }}>
              {t('v2.settings.fullyPrivate')}
            </Text>
            <Text style={{ ...body(12), color: pal.ink2, marginTop: 2, lineHeight: 17 }}>
              {t('v2.settings.privateSub')}
            </Text>
          </View>
        </View>
      </ScrollView>
    </PanelContainer>
  );
}

/** "Tuỳ chọn theme": the ten previews in two columns, all "Đang cập nhật". */
export function ThemesPanel({
  pal,
  onBack,
  onPick,
}: {
  readonly pal: V2Pal;
  readonly onBack: () => void;
  readonly onPick: (theme: V2ThemePreview) => void;
}) {
  const { t } = useI18n();
  const { sheetBottom } = useDesignInsets();
  return (
    <PanelContainer pal={pal}>
      <PanelHeader
        pal={pal}
        title={t('v2.settings.themeOptions')}
        sub={t('v2.settings.themeCountComing', { count: 10 })}
        chip="10"
        onBack={onBack}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingTop: 4,
          paddingBottom: sheetBottom,
        }}
      >
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {V2_THEME_PREVIEWS.map((theme) => (
            <View key={theme.id} style={{ width: '48%', flexGrow: 1 }}>
              <ThemePreviewCard pal={pal} theme={theme} onPress={() => onPick(theme)} />
            </View>
          ))}
        </View>
        <Text
          style={{
            ...body(12.5),
            color: pal.ink3,
            textAlign: 'center',
            lineHeight: 19,
            marginTop: 16,
            marginHorizontal: 4,
          }}
        >
          {t('v2.settings.themesComingNote', { count: 10 })}
        </Text>
      </ScrollView>
    </PanelContainer>
  );
}
