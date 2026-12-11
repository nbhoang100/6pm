import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  ReduceMotion,
  SlideInDown,
  SlideOutDown,
} from 'react-native-reanimated';

import { useI18n } from '../../i18n/i18n';
import { Symbol } from '../../ui/icons/symbol';
import { PressScale } from '../../ui/primitives/press-scale';
import { body } from '../../ui/type/fonts';
import { useToast } from '../../ui/toast/toast-host';
import { CancelSaveRow, type V2Pal } from '../today/spendmate-v2-ui';
import { V2_CURRENCIES } from './settings-v2-model';
import { SheetChoiceRow } from './settings-v2-parts';

/**
 * The bottom sheet of the V2 screens: a scrim and a card sliding up from the bottom.
 * zIndex 60 sits above the slide-in panels (50) so a sheet opened from a panel —
 * the export sheet from Privacy, the category sheet from Categories — covers it.
 * The card rises with the keyboard (iOS): without it the keyboard would cover the
 * sheet's foot — the Hủy/Lưu of the name and category sheets — with no way to reach
 * it, since the sheet's own scroll ends at the tab-bar clearance. `scrollable` is
 * false for a sheet whose own body scrolls (the category sheet's icon grid) and
 * whose actions stay fixed at the foot, as the sketch draws them.
 */
export function SheetShell({
  pal,
  dark,
  bottomPadding,
  onClose,
  scrollable = true,
  children,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly bottomPadding: number;
  readonly onClose: () => void;
  readonly scrollable?: boolean;
  readonly children: React.ReactNode;
}) {
  const { t } = useI18n();
  const closeLabel = t('v2.common.close');
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ position: 'absolute', inset: 0, zIndex: 60, justifyContent: 'flex-end' }}
    >
      <Animated.View
        entering={FadeIn.duration(350).reduceMotion(ReduceMotion.System)}
        exiting={FadeOut.duration(300).reduceMotion(ReduceMotion.System)}
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: dark ? 'rgba(0,0,0,.5)' : 'rgba(10,18,12,.45)',
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          onPress={onClose}
          style={{ flex: 1 }}
        />
      </Animated.View>
      <Animated.View
        entering={SlideInDown.duration(460)
          .easing(Easing.bezier(0.32, 0.72, 0.24, 1))
          .reduceMotion(ReduceMotion.System)}
        exiting={SlideOutDown.duration(460)
          .easing(Easing.bezier(0.32, 0.72, 0.24, 1))
          .reduceMotion(ReduceMotion.System)}
        accessibilityViewIsModal
        style={{
          maxHeight: '92%',
          backgroundColor: pal.surface,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          borderWidth: 1,
          borderColor: pal.line,
          paddingHorizontal: 20,
          paddingTop: 10,
          paddingBottom: bottomPadding,
          boxShadow: pal.shadow,
        }}
      >
        <View
          style={{
            width: 42,
            height: 5,
            borderRadius: 99,
            backgroundColor: pal.line,
            alignSelf: 'center',
            marginBottom: 14,
          }}
        />
        {scrollable ? (
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        ) : (
          children
        )}
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

export function SheetHead({
  pal,
  title,
  onClose,
}: {
  readonly pal: V2Pal;
  readonly title: string;
  readonly onClose: () => void;
}) {
  const { t } = useI18n();
  return (
    <View style={{ position: 'relative' }}>
      <Text
        style={{ ...body(18, 800), color: pal.ink, textAlign: 'center', paddingHorizontal: 40 }}
      >
        {title}
      </Text>
      <PressScale
        accessibilityRole="button"
        accessibilityLabel={t('v2.common.close')}
        onPress={onClose}
        style={{
          position: 'absolute',
          right: 0,
          top: -4,
          width: 34,
          height: 34,
          borderRadius: 17,
          borderWidth: 1.5,
          borderColor: pal.line,
          backgroundColor: pal.surface3,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Symbol name="close" size={15} color={pal.ink2} />
      </PressScale>
    </View>
  );
}

export function SheetHint({ pal, text }: { readonly pal: V2Pal; readonly text: string }) {
  return (
    <Text
      style={{
        ...body(13),
        color: pal.ink2,
        lineHeight: 20,
        marginTop: 4,
        textAlign: 'center',
      }}
    >
      {text}
    </Text>
  );
}

/**
 * "Tên của bạn": a text field with Hủy on the left and Lưu on the right.
 * The empty field shows an example name, never the sheet's own title: the title
 * above already says "Tên của bạn", so repeating it as the placeholder put the
 * same words twice on top of each other whenever the name was empty.
 */
export function NameSheet({
  pal,
  dark,
  bottomPadding,
  initialName,
  onClose,
  onSave,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly bottomPadding: number;
  readonly initialName: string;
  readonly onClose: () => void;
  readonly onSave: (name: string) => void;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const [name, setName] = useState(initialName);
  // Focus only after the sheet has slid in (460ms): focusing at mount opens the
  // keyboard mid-slide and the KeyboardAvoidingView fights the moving card.
  const inputRef = useRef<TextInputInstance>(null);
  useEffect(() => {
    const id = setTimeout(() => inputRef.current?.focus(), 500);
    return () => clearTimeout(id);
  }, []);
  const save = () => {
    const value = name.replace(/\s+/g, ' ').trim();
    if (!value) {
      toast(t('v2.settings.nameEmpty'));
      return;
    }
    onSave(value);
  };
  return (
    <SheetShell pal={pal} dark={dark} bottomPadding={bottomPadding} onClose={onClose}>
      <SheetHead pal={pal} title={t('v2.settings.yourName')} onClose={onClose} />
      <SheetHint pal={pal} text={t('v2.settings.yourNameHint')} />
      <TextInput
        ref={inputRef}
        value={name}
        onChangeText={setName}
        onSubmitEditing={save}
        returnKeyType="done"
        maxLength={30}
        placeholder={t('v2.opening.namePlaceholder')}
        placeholderTextColor={pal.ink3}
        style={{
          marginTop: 14,
          height: 52,
          borderWidth: 1.5,
          borderColor: pal.line,
          borderRadius: 16,
          backgroundColor: pal.surface3,
          paddingHorizontal: 16,
          fontSize: 16,
          fontWeight: '700',
          color: pal.ink,
        }}
      />
      <View style={{ marginTop: 16 }}>
        <CancelSaveRow
          pal={pal}
          saveLabel={t('settings.page.save')}
          onCancel={onClose}
          onSave={save}
        />
      </View>
    </SheetShell>
  );
}

/** "Đơn vị tiền": VND is the only real choice; the rest only report "coming soon". */
export function CurrencySheet({
  pal,
  dark,
  bottomPadding,
  onClose,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly bottomPadding: number;
  readonly onClose: () => void;
}) {
  const { t } = useI18n();
  const toast = useToast();
  return (
    <SheetShell pal={pal} dark={dark} bottomPadding={bottomPadding} onClose={onClose}>
      <SheetHead pal={pal} title={t('settings.currency')} onClose={onClose} />
      <SheetHint pal={pal} text={t('v2.settings.currencyHint')} />
      {V2_CURRENCIES.map((currency) => (
        <SheetChoiceRow
          key={currency.code}
          pal={pal}
          dark={dark}
          tone={currency.tone}
          symbolText={currency.symbol}
          title={`${currency.code} (${currency.symbol})`}
          sub={t(currency.nameKey)}
          selected={!currency.comingSoon}
          dimmed={currency.comingSoon}
          chip={currency.comingSoon ? t('v2.settings.comingSoon') : undefined}
          chipUpdate={currency.comingSoon}
          onPress={() => {
            if (currency.comingSoon) {
              toast(t('v2.settings.comingSoonToast', { label: currency.code }));
              return;
            }
            onClose();
            toast(t('v2.settings.currencyToast', { code: 'VND', symbol: 'đ' }));
          }}
        />
      ))}
      <View style={{ marginTop: 16 }}>
        <PressScale
          scaleTo={0.97}
          accessibilityRole="button"
          onPress={onClose}
          style={{
            height: 50,
            borderRadius: 16,
            backgroundColor: pal.surface3,
            borderWidth: 1.5,
            borderColor: pal.line,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ ...body(15, 800), color: pal.ink }}>{t('v2.common.cancel')}</Text>
        </PressScale>
      </View>
    </SheetShell>
  );
}

/** "Giao diện": Sáng / Tối apply at once; "Tuỳ chọn theme" opens the ten previews. */
export function ThemeSheet({
  pal,
  dark,
  bottomPadding,
  onClose,
  onPickDark,
  onOpenThemes,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly bottomPadding: number;
  readonly onClose: () => void;
  readonly onPickDark: (next: boolean) => void;
  readonly onOpenThemes: () => void;
}) {
  const { t } = useI18n();
  return (
    <SheetShell pal={pal} dark={dark} bottomPadding={bottomPadding} onClose={onClose}>
      <SheetHead pal={pal} title={t('v2.settings.look')} onClose={onClose} />
      <SheetHint pal={pal} text={t('v2.settings.lookHint')} />
      <SheetChoiceRow
        pal={pal}
        dark={dark}
        tone="amber"
        icon="flare"
        title={t('looks.variant.basic.1')}
        sub={t('v2.settings.lightSub')}
        selected={!dark}
        onPress={() => onPickDark(false)}
      />
      <SheetChoiceRow
        pal={pal}
        dark={dark}
        tone="purple"
        icon="bedtime"
        title={t('looks.variant.basic.2')}
        sub={t('v2.settings.darkSub')}
        selected={dark}
        onPress={() => onPickDark(true)}
      />
      <SheetChoiceRow
        pal={pal}
        dark={dark}
        tone="pink"
        icon="palette"
        title={t('v2.settings.themeOptions')}
        sub={t('v2.settings.themeStyles', { count: 10 })}
        chip="10"
        chevron
        onPress={onOpenThemes}
      />
      <View style={{ marginTop: 16 }}>
        <PressScale
          scaleTo={0.97}
          accessibilityRole="button"
          onPress={onClose}
          style={{
            height: 50,
            borderRadius: 16,
            backgroundColor: pal.surface3,
            borderWidth: 1.5,
            borderColor: pal.line,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ ...body(15, 800), color: pal.ink }}>{t('v2.common.cancel')}</Text>
        </PressScale>
      </View>
    </SheetShell>
  );
}

/** "Xoá toàn bộ dữ liệu?": the confirm sheet; Hủy on the left, red Xoá on the right. */
export function DeleteSheet({
  pal,
  dark,
  bottomPadding,
  deleting,
  onClose,
  onConfirm,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly bottomPadding: number;
  readonly deleting: boolean;
  readonly onClose: () => void;
  readonly onConfirm: () => void;
}) {
  const { t } = useI18n();
  return (
    <SheetShell pal={pal} dark={dark} bottomPadding={bottomPadding} onClose={onClose}>
      <View
        style={{
          width: 62,
          height: 62,
          borderRadius: 20,
          backgroundColor: dark ? '#3A1C1C' : '#FDE8E8',
          alignItems: 'center',
          justifyContent: 'center',
          alignSelf: 'center',
          marginBottom: 12,
        }}
      >
        <Symbol name="delete" size={29} color={pal.red} />
      </View>
      <Text
        style={{ ...body(18, 800), color: pal.ink, textAlign: 'center', paddingHorizontal: 40 }}
      >
        {t('v2.settings.deleteConfirmTitle')}
      </Text>
      <SheetHint pal={pal} text={t('v2.settings.deleteConfirmBody')} />
      <View style={{ flexDirection: 'row', gap: 9, marginTop: 16 }}>
        <PressScale
          scaleTo={0.97}
          accessibilityRole="button"
          onPress={onClose}
          style={{
            flex: 1,
            height: 50,
            borderRadius: 16,
            backgroundColor: pal.surface3,
            borderWidth: 1.5,
            borderColor: pal.line,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ ...body(15, 800), color: pal.ink }}>{t('v2.common.cancel')}</Text>
        </PressScale>
        <PressScale
          scaleTo={0.97}
          disabled={deleting}
          accessibilityRole="button"
          accessibilityState={{ busy: deleting }}
          onPress={onConfirm}
          style={{
            flex: 1.6,
            height: 50,
            borderRadius: 16,
            backgroundColor: pal.red,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: deleting ? 0.5 : 1,
            boxShadow: '0 10px 22px rgba(229,72,77,.3)',
          }}
        >
          <Text style={{ ...body(15, 800), color: '#ffffff' }}>
            {deleting ? t('settings.deleting') : t('v2.settings.deleteConfirm')}
          </Text>
        </PressScale>
      </View>
    </SheetShell>
  );
}

/** "Xuất dữ liệu": CSV downloads the file; Sheets opens the same file in Google Sheets. */
export function ExportSheet({
  pal,
  dark,
  bottomPadding,
  busy,
  onClose,
  onCsv,
  onSheets,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly bottomPadding: number;
  readonly busy: boolean;
  readonly onClose: () => void;
  readonly onCsv: () => void;
  readonly onSheets: () => void;
}) {
  const { t } = useI18n();
  return (
    <SheetShell pal={pal} dark={dark} bottomPadding={bottomPadding} onClose={onClose}>
      <SheetHead pal={pal} title={t('export.title')} onClose={onClose} />
      <SheetHint pal={pal} text={t('v2.settings.exportHint')} />
      <SheetChoiceRow
        pal={pal}
        dark={dark}
        tone="mint"
        icon="download"
        title="CSV"
        sub={t('v2.settings.exportCsvSub')}
        chevron
        onPress={busy ? () => undefined : onCsv}
      />
      <SheetChoiceRow
        pal={pal}
        dark={dark}
        tone="blue"
        icon="grid_view"
        title="Sheets"
        sub={t('v2.settings.exportSheetsSub')}
        chevron
        onPress={busy ? () => undefined : onSheets}
      />
    </SheetShell>
  );
}
