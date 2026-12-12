import { useMemo, useRef, useState, type ElementRef } from 'react';
import {
  findNodeHandle,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeInUp,
  ReduceMotion,
  SlideInDown,
  SlideOutDown,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Language } from '@6pm/i18n';
import { findBank, type BankInfo } from '@6pm/domain';

import {
  ANALYSIS_DEFAULT_T1,
  ANALYSIS_DEFAULT_T2,
  ANALYSIS_SENTENCE_MAX,
  setAnalysisSettings,
  shortThreshold,
  useAnalysisSettings,
} from '../../data/analysis-settings';
import { useCategoryLimits } from '../../data/category-limits';
import { useMoney, useMoneyStore } from '../../data/money-provider';
import { readSpendsBetween, useStoreQuery } from '../../data/diary-queries';
import type { MoneyStore } from '../../data/money-store';
import { QR_BANK_COUNT, setQrBankIds, useQrBankIds } from '../../data/qr-banks';
import { setWidgetStyle, useWidgetStyle, type WidgetStyle } from '../../data/widget-style';
import { useI18n, type I18n } from '../../i18n/i18n';
import { useMoneyFormat } from '../../money/use-money-format';
import { Symbol } from '../../ui/icons/symbol';
import { useDesignInsets } from '../../ui/layout/design-insets';
import { PressScale } from '../../ui/primitives/press-scale';
import { PaperEdge } from '../../ui/paper-edge';
import { useToast } from '../../ui/toast/toast-host';
import { body } from '../../ui/type/fonts';
import { V2Cat, CancelSaveRow, type V2Pal } from '../today/spendmate-v2-ui';
import { widgetDataOf, type WidgetData } from '../surfaces/widget-data';
import {
  QR_BANK_IDS,
  V2_LANGUAGE_CHOICES,
  V2_THEME_PREVIEWS,
  type SettingsCategoryCell,
  type V2LanguageChoice,
  type V2ThemePreview,
} from './settings-v2-model';
import { CategoryCell, V2Chip, V2IconBadge, V2Row } from './settings-v2-parts';
import { ThemePreviewCard } from './settings-v2-theme-card';

/** The sketch's panel motion, shared by every sub-screen: the panel rises from below in
 * 0.48s on the sketch's curve, and its children fade in while rising 12px, head first. */
const PANEL_EASING = Easing.bezier(0.32, 0.72, 0.24, 1);

export function PanelContainer({
  pal,
  children,
}: {
  readonly pal: V2Pal;
  readonly children: React.ReactNode;
}) {
  const safe = useSafeAreaInsets();
  return (
    <Animated.View
      entering={SlideInDown.duration(480).easing(PANEL_EASING).reduceMotion(ReduceMotion.System)}
      exiting={SlideOutDown.duration(480).easing(PANEL_EASING).reduceMotion(ReduceMotion.System)}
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

/** A panel child fading in while rising, after the head (0.1s), body (0.16s), foot (0.2s). */
export function PanelFade({
  delay,
  children,
}: {
  readonly delay: number;
  readonly children: React.ReactNode;
}) {
  return (
    <Animated.View entering={FadeInUp.duration(300).delay(delay).reduceMotion(ReduceMotion.System)}>
      {children}
    </Animated.View>
  );
}

/** The sticky foot of a panel that saves: a hairline over Hủy / Lưu at the bottom. */
function PanelFooter({
  pal,
  children,
}: {
  readonly pal: V2Pal;
  readonly children: React.ReactNode;
}) {
  const { sheetBottom } = useDesignInsets();
  return (
    <View
      style={{
        borderTopWidth: 1,
        borderTopColor: pal.line,
        backgroundColor: pal.bg,
        paddingHorizontal: 18,
        paddingTop: 12,
        paddingBottom: sheetBottom,
      }}
    >
      {children}
    </View>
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

export function PanelHeader({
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
      <PanelFade delay={100}>
        <PanelHeader
          pal={pal}
          title={t('v2.settings.categoriesTitle')}
          sub={t('v2.settings.categoriesCount', { count: cells.length })}
          chip={String(cells.length)}
          onBack={onBack}
        />
      </PanelFade>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingTop: 4,
          paddingBottom: sheetBottom,
        }}
      >
        <PanelFade delay={160}>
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
        </PanelFade>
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
              icon="backup"
              label={t('backup.title')}
              sub={t('backup.local.rowSub')}
              first
              onPress={onBackup}
            />
            <V2Row
              pal={pal}
              dark={dark}
              tone="tan"
              icon="history"
              label={t('v2.settings.carryHistory')}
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

/* ------------------------------------------------------------------ */
/* Phân tích chi tiêu: the thresholds and sentences of the Hôm nay card. */
/* ------------------------------------------------------------------ */

function groupDigits(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function digitsOf(value: string): string {
  return value.replace(/[^\d]/g, '');
}

function ThresholdField({
  pal,
  label,
  hint,
  value,
  bad,
  onChange,
}: {
  readonly pal: V2Pal;
  readonly label: string;
  readonly hint: string;
  readonly value: string;
  readonly bad: boolean;
  readonly onChange: (value: string) => void;
}) {
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
      <Text style={{ ...body(13, 800), color: pal.ink }}>{label}</Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          height: 48,
          borderWidth: 1.5,
          borderColor: bad ? pal.red : pal.line,
          borderRadius: 14,
          backgroundColor: pal.surface3,
          paddingHorizontal: 12,
        }}
      >
        <TextInput
          value={value}
          onChangeText={(next) => onChange(groupDigits(digitsOf(next)).slice(0, 11))}
          keyboardType="number-pad"
          maxLength={11}
          accessibilityLabel={label}
          style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: '700', color: pal.ink }}
        />
        <Text style={{ ...body(14, 700), color: pal.ink2 }}>đ</Text>
      </View>
      <Text style={{ ...body(12), color: pal.ink2, lineHeight: 16 }}>{hint}</Text>
    </View>
  );
}

function SentenceField({
  pal,
  label,
  value,
  onChange,
  onFocus,
}: {
  readonly pal: V2Pal;
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly onFocus: () => void;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ ...body(13, 800), color: pal.ink }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        onFocus={onFocus}
        maxLength={ANALYSIS_SENTENCE_MAX}
        multiline
        accessibilityLabel={label}
        style={{
          minHeight: 48,
          borderWidth: 1.5,
          borderColor: pal.line,
          borderRadius: 14,
          backgroundColor: pal.surface3,
          paddingHorizontal: 12,
          paddingVertical: 10,
          fontSize: 15,
          fontWeight: '600',
          color: pal.ink,
        }}
      />
    </View>
  );
}

/**
 * "Phân tích chi tiêu": the two daily-spend thresholds and the three sentences the
 * Hôm nay card shows, with a live preview. The trial buttons jump the preview to a
 * level; focusing a sentence field jumps it there too. The sentences are stored as
 * the short fragments after "Bạn đã chi <số tiền>, ".
 */
export function AnalysisPanel({
  pal,
  onBack,
}: {
  readonly pal: V2Pal;
  readonly onBack: () => void;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const money = useMoneyFormat();
  const { sheetBottom } = useDesignInsets();
  const stored = useAnalysisSettings();
  const [t1, setT1] = useState(() => groupDigits(String(stored?.t1 ?? ANALYSIS_DEFAULT_T1)));
  const [t2, setT2] = useState(() => groupDigits(String(stored?.t2 ?? ANALYSIS_DEFAULT_T2)));
  const [s1, setS1] = useState(stored?.s1 ?? t('v2.analysis.sentence1'));
  const [s2, setS2] = useState(stored?.s2 ?? t('v2.analysis.sentence2'));
  const [s3, setS3] = useState(stored?.s3 ?? t('v2.analysis.sentence3'));
  const [trial, setTrial] = useState<1 | 2 | 3>(1);
  const scrollRef = useRef<ElementRef<typeof ScrollView> | null>(null);
  const fieldRefs = useRef<(ElementRef<typeof View> | null)[]>([]);
  // Keep the sentence field being edited above the keyboard: measure it inside
  // the scroll content and scroll it into view on focus.
  const scrollToField = (index: number) => {
    const field = fieldRefs.current[index];
    const scroll = scrollRef.current;
    if (!field || !scroll) return;
    const node = findNodeHandle(scroll);
    if (node === null || node === undefined) return;
    field.measureLayout(
      node,
      (_x, y) => scroll.scrollTo({ y: Math.max(0, y - 16), animated: true }),
      () => undefined,
    );
  };
  const [badThreshold, setBadThreshold] = useState(false);
  const n1 = Number(digitsOf(t1) || 0);
  const n2 = Number(digitsOf(t2) || 0);
  const trialAmounts = [Math.floor(n1 / 2), Math.floor((n1 + n2) / 2), n2 + 250_000];
  const trialAmount = trialAmounts[trial - 1] ?? 0;
  const trialSentence = trial === 1 ? s1 : trial === 2 ? s2 : s3;
  const tierLabels = [
    t('v2.settings.analysisTierUnder', { amount: shortThreshold(n1) }),
    `${shortThreshold(n1)}–${shortThreshold(n2)}`,
    t('v2.settings.analysisTierOver', { amount: shortThreshold(n2) }),
  ];
  const chip = `${shortThreshold(n1)} · ${shortThreshold(n2)}`;

  const save = () => {
    const first = s1.trim();
    const second = s2.trim();
    const third = s3.trim();
    if (n1 <= 0 || n2 <= n1) {
      setBadThreshold(true);
      toast(t('v2.settings.analysisThresholdError'));
      return;
    }
    if (!first || !second || !third) {
      toast(t('v2.settings.analysisSentenceEmpty'));
      return;
    }
    if (!setAnalysisSettings({ t1: n1, t2: n2, s1: first, s2: second, s3: third })) {
      toast(t('v2.settings.analysisSentenceEmpty'));
      return;
    }
    toast(t('v2.settings.analysisSaved'));
    onBack();
  };

  return (
    <PanelContainer pal={pal}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
      <PanelFade delay={100}>
        <PanelHeader
          pal={pal}
          title={t('v2.settings.analysisTitle')}
          sub={t('v2.settings.analysisSubtitle')}
          chip={chip}
          onBack={onBack}
        />
      </PanelFade>
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingTop: 4,
          paddingBottom: sheetBottom,
          gap: 14,
        }}
      >
        <PanelFade delay={160}>
          <View
            style={{
              backgroundColor: pal.amberSoft,
              borderWidth: 1,
              borderColor: pal.amber2,
              borderRadius: 24,
              paddingVertical: 16,
              paddingHorizontal: 18,
              gap: 6,
            }}
          >
            <Text style={{ ...body(11, 800), letterSpacing: 1.2, color: pal.amberDeep }}>
              {t('v2.settings.analysisPreviewLabel')}
            </Text>
            <Text style={{ ...body(27, 800), fontWeight: '900', lineHeight: 34, color: pal.ink }}>
              {money.full(trialAmount)}
            </Text>
            <Text style={{ ...body(13, 600), color: pal.ink2 }}>
              {t('v2.settings.analysisTrySpend')}
            </Text>
            <Text style={{ ...body(16, 800), lineHeight: 23, color: pal.ink }}>
              {t('v2.today.analysisSpent', { amount: money.full(trialAmount) })}
              {', '}
              {trialSentence}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              {tierLabels.map((label, index) => {
                const level = (index + 1) as 1 | 2 | 3;
                const on = trial === level;
                return (
                  <PressScale
                    key={label}
                    scaleTo={0.96}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => setTrial(level)}
                    style={{
                      flex: 1,
                      minHeight: 40,
                      borderRadius: 12,
                      alignItems: 'center',
                      justifyContent: 'center',
                      paddingHorizontal: 6,
                      backgroundColor: on ? pal.amber : pal.surface,
                      borderWidth: 1,
                      borderColor: on ? pal.amber : pal.line,
                    }}
                  >
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={{ ...body(12.5, 800), color: on ? '#fff' : pal.ink }}
                    >
                      {label}
                    </Text>
                  </PressScale>
                );
              })}
            </View>
          </View>
        </PanelFade>
        <PanelFade delay={160}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <ThresholdField
              pal={pal}
              label={t('v2.settings.analysisThreshold1')}
              hint={t('v2.settings.analysisThreshold1Hint')}
              value={t1}
              bad={badThreshold}
              onChange={(next) => {
                setBadThreshold(false);
                setT1(next);
              }}
            />
            <ThresholdField
              pal={pal}
              label={t('v2.settings.analysisThreshold2')}
              hint={t('v2.settings.analysisThreshold2Hint')}
              value={t2}
              bad={badThreshold}
              onChange={(next) => {
                setBadThreshold(false);
                setT2(next);
              }}
            />
          </View>
        </PanelFade>
        <PanelFade delay={160}>
          <View style={{ gap: 12 }}>
            <View
              ref={(element) => {
                fieldRefs.current[0] = element;
              }}
            >
              <SentenceField
                pal={pal}
                label={tierLabels[0] ?? ''}
                value={s1}
                onChange={setS1}
                onFocus={() => {
                  setTrial(1);
                  scrollToField(0);
                }}
              />
            </View>
            <View
              ref={(element) => {
                fieldRefs.current[1] = element;
              }}
            >
              <SentenceField
                pal={pal}
                label={tierLabels[1] ?? ''}
                value={s2}
                onChange={setS2}
                onFocus={() => {
                  setTrial(2);
                  scrollToField(1);
                }}
              />
            </View>
            <View
              ref={(element) => {
                fieldRefs.current[2] = element;
              }}
            >
              <SentenceField
                pal={pal}
                label={tierLabels[2] ?? ''}
                value={s3}
                onChange={setS3}
                onFocus={() => {
                  setTrial(3);
                  scrollToField(2);
                }}
              />
            </View>
          </View>
        </PanelFade>
      </ScrollView>
      <PanelFade delay={200}>
        <PanelFooter pal={pal}>
          <CancelSaveRow
            pal={pal}
            saveLabel={t('settings.page.save')}
            onCancel={onBack}
            onSave={save}
          />
        </PanelFooter>
      </PanelFade>
      </KeyboardAvoidingView>
    </PanelContainer>
  );
}

/* ------------------------------------------------------------------ */
/* QR thanh toán: pick the three bank apps, in the order they show. */
/* ------------------------------------------------------------------ */

/** The badge monogram: the sketch's code, not the domain's ("VTB", "AGR", "MoMo"). */
function bankMonogram(bank: BankInfo): string {
  if (bank.id === 'MOMO') return 'MoMo';
  if (bank.id === 'ICB') return 'VTB';
  if (bank.id === 'VBA') return 'AGR';
  return bank.id;
}

function BankAvatar({
  bank,
  size,
  radius,
}: {
  readonly bank: BankInfo;
  readonly size: number;
  readonly radius: number;
}) {
  const { t } = useI18n();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        backgroundColor: bank.color ?? '#E8DFD2',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{ ...body(12, 800), color: bank.color ? '#fff' : '#5B4A2F' }}
      >
        {bankMonogram(bank)}
      </Text>
    </View>
  );
}

/**
 * "QR thanh toán": the three apps that open after a QR scan, in tap order. Tapping a
 * fourth shows a toast; Lưu stays disabled until three are picked.
 */
export function QrBanksPanel({
  pal,
  onBack,
}: {
  readonly pal: V2Pal;
  readonly onBack: () => void;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const stored = useQrBankIds();
  const { sheetBottom } = useDesignInsets();
  const [draft, setDraft] = useState<readonly string[]>(stored);
  const banks = useMemo(
    () => QR_BANK_IDS.map((id) => findBank(id)).filter((bank): bank is BankInfo => bank !== null),
    [],
  );
  const chosen = draft
    .map((id) => banks.find((bank) => bank.id === id) ?? null)
    .filter((bank): bank is BankInfo => bank !== null);
  const remaining = QR_BANK_COUNT - draft.length;

  const toggle = (id: string) => {
    if (draft.includes(id)) {
      setDraft(draft.filter((x) => x !== id));
      return;
    }
    if (draft.length >= QR_BANK_COUNT) {
      toast(t('v2.settings.qrTooMany'));
      return;
    }
    setDraft([...draft, id]);
  };

  const save = () => {
    if (draft.length !== QR_BANK_COUNT) return;
    if (!setQrBankIds(draft)) return;
    toast(t('v2.settings.qrSaved'));
    onBack();
  };

  return (
    <PanelContainer pal={pal}>
      <PanelFade delay={100}>
        <PanelHeader
          pal={pal}
          title={t('v2.settings.qrTitle')}
          sub={t('v2.settings.qrSubtitle')}
          chip={`${draft.length}/${QR_BANK_COUNT}`}
          onBack={onBack}
        />
      </PanelFade>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingTop: 4,
          paddingBottom: sheetBottom,
          gap: 14,
        }}
      >
        <PanelFade delay={160}>
          <View style={{ gap: 8 }}>
            <Text style={{ ...body(11, 800), letterSpacing: 1.2, color: pal.ink3 }}>
              {t('v2.settings.qrChosenLabel')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[0, 1, 2].map((slot) => {
                const bank = chosen[slot] ?? null;
                return (
                  <View
                    key={slot}
                    style={{
                      flex: 1,
                      minHeight: 86,
                      borderRadius: 18,
                      paddingVertical: 10,
                      paddingHorizontal: 6,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      backgroundColor: bank ? pal.amberSoft : pal.surface,
                      borderWidth: bank ? 1.5 : 1,
                      borderColor: bank ? pal.amber : pal.line,
                      ...(bank ? {} : { borderStyle: 'dashed' }),
                    }}
                  >
                    {bank ? (
                      <>
                        <Text style={{ ...body(10, 800), letterSpacing: 1, color: pal.amberDeep }}>
                          {`APP ${slot + 1}`}
                        </Text>
                        <BankAvatar bank={bank} size={36} radius={12} />
                        <Text
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          style={{ ...body(12.5, 800), color: pal.ink, textAlign: 'center' }}
                        >
                          {bank.shortName}
                        </Text>
                      </>
                    ) : (
                      <Text style={{ ...body(12.5, 700), color: pal.ink3, textAlign: 'center' }}>
                        {t('v2.settings.qrEmptySlot')}
                      </Text>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        </PanelFade>
        <PanelFade delay={160}>
          <View style={{ gap: 8 }}>
            <Text style={{ ...body(11, 800), letterSpacing: 1.2, color: pal.ink3 }}>
              {t('v2.settings.qrBanksLabel')}
            </Text>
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
              {banks.map((bank, index) => {
                const on = draft.includes(bank.id);
                return (
                  <PressScale
                    key={bank.id}
                    highlight
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={bank.shortName}
                    onPress={() => toggle(bank.id)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      minHeight: 62,
                      borderTopWidth: index === 0 ? 0 : 1,
                      borderTopColor: pal.line,
                      backgroundColor: on ? pal.amberSoft : pal.surface,
                    }}
                  >
                    <BankAvatar bank={bank} size={42} radius={13} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text numberOfLines={1} style={{ ...body(15, 700), color: pal.ink }}>
                        {bank.shortName}
                      </Text>
                      {bank.id === 'MOMO' ? (
                        <Text style={{ ...body(12), color: pal.ink2, marginTop: 2 }}>
                          {t('v2.settings.qrWallet')}
                        </Text>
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
          </View>
        </PanelFade>
        <Text style={{ ...body(12.5), color: pal.ink2, textAlign: 'center', lineHeight: 19 }}>
          {remaining > 0
            ? t('v2.settings.qrNeedMore', { count: remaining })
            : t('v2.settings.qrEnough')}
        </Text>
      </ScrollView>
      <PanelFade delay={200}>
        <PanelFooter pal={pal}>
          <CancelSaveRow
            pal={pal}
            saveLabel={t('settings.page.save')}
            saveDisabled={draft.length !== QR_BANK_COUNT}
            onCancel={onBack}
            onSave={save}
          />
        </PanelFooter>
      </PanelFade>
    </PanelContainer>
  );
}

/* ------------------------------------------------------------------ */
/* Tiện ích SpendMate: the five utilities in one place. */
/* ------------------------------------------------------------------ */

/**
 * "Tiện ích SpendMate": QR thanh toán, Cài đặt lịch (coming soon), Giao diện,
 * Đơn vị tiền, Cài đặt widget, Sao lưu — the six rows the main screen used to scatter.
 */
export function UtilitiesPanel({
  pal,
  dark,
  onBack,
  onOpenQrBanks,
  onOpenWidget,
  onOpenTheme,
  onOpenCurrency,
  onOpenBackup,
  onSoon,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly onBack: () => void;
  readonly onOpenQrBanks: () => void;
  readonly onOpenWidget: () => void;
  readonly onOpenTheme: () => void;
  readonly onOpenCurrency: () => void;
  readonly onOpenBackup: () => void;
  readonly onSoon: (label: string) => void;
}) {
  const { t } = useI18n();
  const qrBanks = useQrBankIds();
  const { sheetBottom } = useDesignInsets();
  const widgetStyle = useWidgetStyle();
  const qrNames = qrBanks.map((id) => findBank(id)?.shortName ?? id).join(' · ');
  const widgetName =
    widgetStyle === 'today'
      ? t('v2.settings.widgetStyleToday')
      : widgetStyle === 'month'
        ? t('v2.settings.widgetStyleMonth')
        : t('v2.settings.widgetStyleQuick');
  return (
    <PanelContainer pal={pal}>
      <PanelFade delay={100}>
        <PanelHeader
          pal={pal}
          title={t('v2.settings.utilitiesTitle')}
          sub={t('v2.settings.utilitiesSubtitle')}
          chip={t('v2.settings.countItems', { count: 6 })}
          onBack={onBack}
        />
      </PanelFade>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 4, paddingBottom: sheetBottom }}
      >
        <PanelFade delay={160}>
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
            <V2Row
              pal={pal}
              dark={dark}
              tone="amber"
              icon="qr_code_scanner"
              label={t('v2.settings.qrTitle')}
              sub={qrNames}
              chip="3 app"
              first
              onPress={onOpenQrBanks}
            />
            <V2Row
              pal={pal}
              dark={dark}
              tone="peach"
              icon="calendar_month"
              label={t('v2.settings.calendarSettings')}
              chip={t('v2.settings.comingSoon')}
              chipUpdate
              chevron={false}
              onPress={() => onSoon(t('v2.settings.calendarSettings'))}
            />
            <V2Row
              pal={pal}
              dark={dark}
              tone="purple"
              icon={dark ? 'bedtime' : 'flare'}
              label={t('v2.settings.look')}
              sub={t('v2.settings.lookSub')}
              chip={dark ? t('looks.variant.basic.2') : t('looks.variant.basic.1')}
              onPress={onOpenTheme}
            />
            <V2Row
              pal={pal}
              dark={dark}
              tone="mint"
              icon="currency_exchange"
              label={t('settings.currency')}
              sub={t('v2.settings.currency.vnd')}
              chip="VND (đ)"
              onPress={onOpenCurrency}
            />
            <V2Row
              pal={pal}
              dark={dark}
              tone="blue"
              icon="widgets"
              label={t('v2.settings.widgetTitle')}
              sub={widgetName}
              chip={widgetName}
              onPress={onOpenWidget}
            />
            <V2Row
              pal={pal}
              dark={dark}
              tone="blue"
              icon="backup"
              label={t('backup.title')}
              sub={t('backup.local.rowSub')}
              chip={t('backup.local.newChip')}
              chipUpdate
              onPress={onOpenBackup}
            />
          </View>
        </PanelFade>
      </ScrollView>
    </PanelContainer>
  );
}

/* ------------------------------------------------------------------ */
/* Cài đặt widget: the three styles, with a live preview. */
/* ------------------------------------------------------------------ */

function widgetStyleName(style: WidgetStyle, t: I18n['t']): string {
  return style === 'today'
    ? t('v2.settings.widgetStyleToday')
    : style === 'month'
      ? t('v2.settings.widgetStyleMonth')
      : t('v2.settings.widgetStyleQuick');
}

/**
 * The widget as the home screen draws it, from the same live numbers: the white card,
 * the cat, the big number and the foot. The Nhanh style's button is drawn, not pressed —
 * the preview only shows.
 */
function WidgetPreview({
  pal,
  dark,
  data,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly data: WidgetData;
}) {
  const { t } = useI18n();
  const cat = <V2Cat width={data.style === 'today' ? 64 : 44} openEyes smile />;
  const footer = (
    <View
      style={{
        borderTopWidth: 1,
        borderStyle: 'dashed',
        borderTopColor: pal.line,
        paddingTop: 10,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      {data.style === 'month' ? (
        <Text style={{ ...body(12.5, 600), color: pal.ink2 }}>
          {t('v2.widget.avgPerDay', { amount: data.avgPerDayText })}
        </Text>
      ) : (
        <>
          <Text style={{ ...body(12, 700), color: pal.ink2 }}>{data.monthFooterLabel}</Text>
          <Text style={{ ...body(13, 800), color: pal.ink }}>{data.monthTotalText}</Text>
        </>
      )}
    </View>
  );
  return (
    <View
      style={{
        backgroundColor: dark ? pal.surface : '#FFFFFF',
        borderWidth: 1,
        borderColor: pal.line,
        borderRadius: 28,
        padding: 16,
        gap: 8,
        boxShadow: '0 8px 24px rgba(120,80,10,.10)',
      }}
    >
      <View
        style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}
      >
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          <Text style={{ ...body(11, 800), letterSpacing: 0.6, color: pal.ink2 }}>
            {data.style === 'today'
              ? data.todayLabel
              : data.style === 'month'
                ? data.monthLabel
                : t('v2.settings.widgetStyleQuick').toLocaleUpperCase()}
          </Text>
          {data.style === 'quick' ? null : (
            <Text
              style={{ ...body(30, 800), fontWeight: '900', letterSpacing: -0.5, color: pal.ink }}
            >
              {data.style === 'today' ? data.todayTotalText : data.monthTotalText}
            </Text>
          )}
          {data.style === 'month' ? (
            <View
              style={{
                alignSelf: 'flex-start',
                backgroundColor: pal.amberSoft,
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 999,
              }}
            >
              <Text style={{ ...body(11.5, 800), color: pal.amberDeep }}>
                {data.monthTotalShort}
              </Text>
            </View>
          ) : null}
        </View>
        {cat}
      </View>
      {data.style === 'today' ? (
        <Text style={{ ...body(12.5, 600), color: pal.ink2, lineHeight: 18 }}>{data.todaySub}</Text>
      ) : null}
      {data.style === 'month' ? (
        <>
          <Text style={{ ...body(12.5, 600), color: pal.ink2, lineHeight: 18 }}>
            {data.monthSub}
          </Text>
          {data.monthUsedFraction !== null && data.monthUsedLabel !== null ? (
            <View style={{ gap: 5 }}>
              <View
                style={{
                  height: 8,
                  borderRadius: 99,
                  backgroundColor: pal.chip,
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    height: 8,
                    borderRadius: 99,
                    backgroundColor: pal.amber,
                    width: `${Math.round(data.monthUsedFraction * 100)}%`,
                  }}
                />
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ ...body(11.5, 700), color: pal.ink2 }}>{data.monthUsedLabel}</Text>
                <Text style={{ ...body(11.5, 700), color: pal.ink2 }}>{data.monthLimitText}</Text>
              </View>
            </View>
          ) : null}
        </>
      ) : null}
      {data.style === 'quick' ? (
        <>
          <View
            style={{
              height: 52,
              borderRadius: 16,
              alignItems: 'center',
              justifyContent: 'center',
              experimental_backgroundImage: pal.gradient,
            }}
          >
            <Text style={{ ...body(16, 800), color: '#fff' }}>{data.quickAddLabel}</Text>
          </View>
          {data.quickRemainingText !== null ? (
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'baseline',
              }}
            >
              <Text style={{ ...body(12.5, 600), color: pal.ink2 }}>
                {data.quickRemainingLabel}
              </Text>
              <Text style={{ ...body(13, 800), color: pal.ink }}>{data.quickRemainingText}</Text>
            </View>
          ) : null}
          <View style={{ gap: 5 }}>
            <View
              style={{
                height: 8,
                borderRadius: 99,
                backgroundColor: pal.chip,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  height: 8,
                  borderRadius: 99,
                  backgroundColor: pal.amber,
                  width: `${Math.round(data.quickUsedFraction * 100)}%`,
                }}
              />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ ...body(11.5, 700), color: pal.ink2 }}>{data.quickUsedLabel}</Text>
              <Text style={{ ...body(11.5, 700), color: pal.ink2 }}>
                {`${Math.round(data.quickUsedFraction * 100)}%`}
              </Text>
            </View>
          </View>
        </>
      ) : null}
      {footer}
    </View>
  );
}

/**
 * "Cài đặt widget": the three styles with a live preview from the person's real numbers.
 * Picking a style applies it at once — the home-screen widget follows — and the panel
 * only has "Xong" at the foot.
 */
export function WidgetPanel({
  pal,
  dark,
  onBack,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly onBack: () => void;
}) {
  const { t, language } = useI18n();
  const toast = useToast();
  const money = useMoney();
  const store = useMoneyStore();
  const format = useMoneyFormat();
  const style = useWidgetStyle();
  const limits = useCategoryLimits();
  const monthKey = money.today.slice(0, 7);
  const monthDays = new Date(
    Number(monthKey.slice(0, 4)),
    Number(monthKey.slice(5, 7)),
    0,
  ).getDate();
  const from = `${monthKey}-01`;
  const to = `${monthKey}-${String(monthDays).padStart(2, '0')}`;
  const rangeKey = `${from}:${to}`;
  const query = useMemo(
    () => async (s: MoneyStore) => ({
      rangeKey,
      spends: await readSpendsBetween(s, from, to),
    }),
    [from, rangeKey, to],
  );
  const result = useStoreQuery(query, undefined, true);
  const spends = result?.rangeKey === rangeKey ? result.spends : money.cycleSpends;
  const monthLimit = useMemo(() => {
    const values = Object.values(limits).filter((v) => typeof v === 'number' && v > 0);
    if (values.length === 0) return null;
    return values.reduce((sum, v) => sum + v, 0);
  }, [limits]);
  const analysis = useAnalysisSettings();
  const t1 = analysis?.t1 ?? ANALYSIS_DEFAULT_T1;
  const data = useMemo(
    () =>
      widgetDataOf({
        money,
        spends,
        monthLimit,
        t1,
        style,
        t,
        language,
        format,
      }),
    [money, spends, monthLimit, t1, style, t, language, format],
  );
  const pick = (next: WidgetStyle) => {
    if (next === style) return;
    setWidgetStyle(next);
    toast(t('v2.settings.widgetChanged', { style: widgetStyleName(next, t) }));
  };
  return (
    <PanelContainer pal={pal}>
      <PanelFade delay={100}>
        <PanelHeader
          pal={pal}
          title={t('v2.settings.widgetTitle')}
          sub={t('v2.settings.widgetSubtitle')}
          chip={widgetStyleName(style, t)}
          onBack={onBack}
        />
      </PanelFade>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 4, paddingBottom: 16, gap: 14 }}
      >
        <PanelFade delay={160}>
          <View style={{ gap: 8 }}>
            <Text style={{ ...body(11, 800), letterSpacing: 1.2, color: pal.ink3 }}>
              {t('v2.settings.widgetPreview')}
            </Text>
            <WidgetPreview pal={pal} dark={dark} data={data} />
          </View>
        </PanelFade>
        <PanelFade delay={160}>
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
            {(['today', 'month', 'quick'] as const).map((option, index) => {
              const on = style === option;
              const tones = { today: 'amber', month: 'blue', quick: 'mint' } as const;
              const icons = { today: 'today', month: 'calendar_month', quick: 'bolt' } as const;
              return (
                <PressScale
                  key={option}
                  highlight
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={widgetStyleName(option, t)}
                  onPress={() => pick(option)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                    minHeight: 62,
                    borderTopWidth: index === 0 ? 0 : 1,
                    borderTopColor: pal.line,
                    backgroundColor: on ? pal.amberSoft : pal.surface,
                  }}
                >
                  <V2IconBadge tone={tones[option]} dark={dark} icon={icons[option]} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={{ ...body(15, on ? 800 : 700), color: pal.ink }}>
                      {widgetStyleName(option, t)}
                    </Text>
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
        </PanelFade>
        <PanelFade delay={160}>
          <View
            style={{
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
            <V2IconBadge tone="blue" dark={dark} icon="info" />
            <Text style={{ flex: 1, minWidth: 0, ...body(12.5), color: pal.ink2, lineHeight: 19 }}>
              {t('v2.settings.widgetExplain')}
            </Text>
          </View>
        </PanelFade>
      </ScrollView>
      <PanelFade delay={200}>
        <PanelFooter pal={pal}>
          <PressScale
            scaleTo={0.98}
            accessibilityRole="button"
            onPress={onBack}
            style={{
              height: 54,
              borderRadius: 20,
              alignItems: 'center',
              justifyContent: 'center',
              experimental_backgroundImage: pal.gradient,
              boxShadow: '0 12px 26px rgba(185,110,4,.32)',
            }}
          >
            <Text style={{ ...body(16, 800), color: '#ffffff' }}>{t('common.done')}</Text>
          </PressScale>
        </PanelFooter>
      </PanelFade>
    </PanelContainer>
  );
}
