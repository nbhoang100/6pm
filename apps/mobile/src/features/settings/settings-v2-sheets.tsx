import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  ReduceMotion,
  SlideInDown,
  SlideOutDown,
} from 'react-native-reanimated';

import { Symbol } from '../../ui/icons/symbol';
import { PressScale } from '../../ui/primitives/press-scale';
import { body } from '../../ui/type/fonts';
import { useToast } from '../../ui/toast/toast-host';
import { CancelSaveRow, type V2Pal } from '../today/spendmate-v2-ui';
import { V2_CURRENCIES } from './settings-v2-model';
import { SheetChoiceRow } from './settings-v2-parts';

/** The bottom sheet of the V2 screens: a scrim and a card sliding up from the bottom.
 * zIndex 60 sits above the slide-in panels (50) so a sheet opened from a panel —
 * the export sheet from Privacy, the category sheet from Categories — covers it. */
export function SheetShell({
  pal,
  dark,
  bottomPadding,
  onClose,
  children,
}: {
  readonly pal: V2Pal;
  readonly dark: boolean;
  readonly bottomPadding: number;
  readonly onClose: () => void;
  readonly children: React.ReactNode;
}) {
  return (
    <View style={{ position: 'absolute', inset: 0, zIndex: 60, justifyContent: 'flex-end' }}>
      <Animated.View
        entering={FadeIn.duration(220).reduceMotion(ReduceMotion.System)}
        exiting={FadeOut.duration(180).reduceMotion(ReduceMotion.System)}
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: dark ? 'rgba(0,0,0,.5)' : 'rgba(10,18,12,.45)',
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đóng"
          onPress={onClose}
          style={{ flex: 1 }}
        />
      </Animated.View>
      <Animated.View
        entering={SlideInDown.duration(320).reduceMotion(ReduceMotion.System)}
        exiting={SlideOutDown.duration(240).reduceMotion(ReduceMotion.System)}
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
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </Animated.View>
    </View>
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
  return (
    <View style={{ position: 'relative' }}>
      <Text
        style={{ ...body(18, 800), color: pal.ink, textAlign: 'center', paddingHorizontal: 40 }}
      >
        {title}
      </Text>
      <PressScale
        accessibilityRole="button"
        accessibilityLabel="Đóng"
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

/** "Tên của bạn": a text field with Hủy on the left and Lưu on the right. */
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
  const toast = useToast();
  const [name, setName] = useState(initialName);
  const save = () => {
    const value = name.replace(/\s+/g, ' ').trim();
    if (!value) {
      toast('Tên không được để trống');
      return;
    }
    onSave(value);
  };
  return (
    <SheetShell pal={pal} dark={dark} bottomPadding={bottomPadding} onClose={onClose}>
      <SheetHead pal={pal} title="Tên của bạn" onClose={onClose} />
      <SheetHint pal={pal} text="Tên này hiện trên trang chính." />
      <TextInput
        autoFocus
        value={name}
        onChangeText={setName}
        onSubmitEditing={save}
        returnKeyType="done"
        maxLength={30}
        placeholder="Tên của bạn"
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
        <CancelSaveRow pal={pal} saveLabel="Lưu" onCancel={onClose} onSave={save} />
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
  const toast = useToast();
  return (
    <SheetShell pal={pal} dark={dark} bottomPadding={bottomPadding} onClose={onClose}>
      <SheetHead pal={pal} title="Đơn vị tiền" onClose={onClose} />
      <SheetHint pal={pal} text="Đơn vị tiền hiển thị trong SpendMate." />
      {V2_CURRENCIES.map((currency) => (
        <SheetChoiceRow
          key={currency.code}
          pal={pal}
          dark={dark}
          tone={currency.tone}
          symbolText={currency.symbol}
          title={`${currency.code} (${currency.symbol})`}
          sub={currency.name}
          selected={!currency.comingSoon}
          dimmed={currency.comingSoon}
          chip={currency.comingSoon ? 'Đang cập nhật' : undefined}
          chipUpdate={currency.comingSoon}
          onPress={() => {
            if (currency.comingSoon) {
              toast(`${currency.code} đang cập nhật — phiên bản sau nhé`);
              return;
            }
            onClose();
            toast('Đơn vị tiền: VND (đ)');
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
          <Text style={{ ...body(15, 800), color: pal.ink }}>Hủy</Text>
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
  return (
    <SheetShell pal={pal} dark={dark} bottomPadding={bottomPadding} onClose={onClose}>
      <SheetHead pal={pal} title="Giao diện" onClose={onClose} />
      <SheetHint pal={pal} text="Chọn chế độ sáng hoặc tối cho SpendMate." />
      <SheetChoiceRow
        pal={pal}
        dark={dark}
        tone="amber"
        icon="flare"
        title="Sáng"
        sub="Nền kem ấm, dễ đọc ban ngày"
        selected={!dark}
        onPress={() => onPickDark(false)}
      />
      <SheetChoiceRow
        pal={pal}
        dark={dark}
        tone="purple"
        icon="bedtime"
        title="Tối"
        sub="Nền nâu đậm, dịu mắt ban đêm"
        selected={dark}
        onPress={() => onPickDark(true)}
      />
      <SheetChoiceRow
        pal={pal}
        dark={dark}
        tone="pink"
        icon="palette"
        title="Tuỳ chọn theme"
        sub="10 phong cách giao diện"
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
          <Text style={{ ...body(15, 800), color: pal.ink }}>Hủy</Text>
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
        Xoá toàn bộ dữ liệu?
      </Text>
      <SheetHint
        pal={pal}
        text="Toàn bộ chi tiêu, ảnh và cài đặt trên máy sẽ bị xoá. Hành động này không thể hoàn tác."
      />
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
          <Text style={{ ...body(15, 800), color: pal.ink }}>Hủy</Text>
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
            {deleting ? 'Đang xoá…' : 'Xoá'}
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
  return (
    <SheetShell pal={pal} dark={dark} bottomPadding={bottomPadding} onClose={onClose}>
      <SheetHead pal={pal} title="Xuất dữ liệu" onClose={onClose} />
      <SheetHint pal={pal} text="Xuất lịch sử chi tiêu ra file để lưu hoặc chia sẻ." />
      <SheetChoiceRow
        pal={pal}
        dark={dark}
        tone="mint"
        icon="download"
        title="CSV"
        sub="Tải file .csv về máy"
        chevron
        onPress={busy ? () => undefined : onCsv}
      />
      <SheetChoiceRow
        pal={pal}
        dark={dark}
        tone="blue"
        icon="grid_view"
        title="Sheets"
        sub="Mở trong Google Sheets"
        chevron
        onPress={busy ? () => undefined : onSheets}
      />
    </SheetShell>
  );
}
