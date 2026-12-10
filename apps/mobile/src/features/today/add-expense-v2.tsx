import { useRef, useState } from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useHomeDark } from '../../data/home-theme';
import { useMoney, useMoneyActions } from '../../data/money-provider';
import { useToast } from '../../ui/toast/toast-host';
import { haptics } from '../../ui/haptics';
import { Symbol } from '../../ui/icons/symbol';
import { PressScale } from '../../ui/primitives/press-scale';
import { body } from '../../ui/type/fonts';
import { useWaitingPhoto } from '../quick-add/quick-photo';
import { CASH_WALLET } from '../quick-add/wallet-options';
import {
  amountOfDigits,
  displayCategoryName,
  pressAmountKey,
  resolveV2Categories,
  type AmountKey,
} from './home-v2-model';
import { CancelSaveRow, CategoryBadge, NumericKeypad, v2Pal } from './spendmate-v2-ui';

const pad = (value: number) => String(value).padStart(2, '0');
export const dayKeyOf = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const dateOfDay = (day: string) => new Date(`${day}T12:00:00`);

function formatAmount(amount: number): string {
  return `${amount.toLocaleString('vi-VN')}đ`;
}

function DatePicker({
  pal,
  day,
  onPick,
  onClose,
}: {
  readonly pal: ReturnType<typeof v2Pal>;
  readonly day: string;
  readonly onPick: (day: string) => void;
  readonly onClose: () => void;
}) {
  const initial = dateOfDay(day);
  const [anchor, setAnchor] = useState(
    () => new Date(initial.getFullYear(), initial.getMonth(), 1, 12),
  );
  const leading = (anchor.getDay() + 6) % 7;
  const monthDays = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate();
  const weeks = Math.ceil((leading + monthDays) / 7);
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1 - leading, 12);
  return (
    <View
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 20,
        backgroundColor: 'rgba(43,29,8,.38)',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 22,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Đóng chọn ngày"
        onPress={onClose}
        style={{ position: 'absolute', inset: 0 }}
      />
      <View
        style={{
          width: '100%',
          maxWidth: 360,
          backgroundColor: pal.surface,
          borderWidth: 1,
          borderColor: pal.line,
          borderRadius: 26,
          padding: 18,
          gap: 12,
          boxShadow: pal.shadow,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <PressScale
            scaleTo={0.9}
            accessibilityRole="button"
            accessibilityLabel="Tháng trước"
            onPress={() => setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() - 1, 1, 12))}
            style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}
          >
            <Symbol name="chevron_left" size={24} color={pal.ink2} />
          </PressScale>
          <Text
            style={{
              ...body(16, 800),
              color: pal.ink,
              flex: 1,
              textAlign: 'center',
            }}
          >
            Tháng {anchor.getMonth() + 1}, {anchor.getFullYear()}
          </Text>
          <PressScale
            scaleTo={0.9}
            accessibilityRole="button"
            accessibilityLabel="Tháng sau"
            onPress={() => setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1, 12))}
            style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}
          >
            <Symbol name="chevron_right" size={24} color={pal.ink2} />
          </PressScale>
        </View>
        <View style={{ flexDirection: 'row' }}>
          {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((label) => (
            <Text
              key={label}
              style={{
                ...body(11, 700),
                color: pal.ink3,
                flex: 1,
                textAlign: 'center',
              }}
            >
              {label}
            </Text>
          ))}
        </View>
        <View style={{ gap: 5 }}>
          {Array.from({ length: weeks }, (_, week) => (
            <View key={week} style={{ flexDirection: 'row', gap: 5 }}>
              {Array.from({ length: 7 }, (_, index) => {
                const date = new Date(first);
                date.setDate(first.getDate() + week * 7 + index);
                const key = dayKeyOf(date);
                const inMonth = date.getMonth() === anchor.getMonth();
                const selected = key === day;
                return (
                  <PressScale
                    key={key}
                    scaleTo={0.92}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`Ngày ${date.getDate()} tháng ${date.getMonth() + 1}`}
                    onPress={() => onPick(key)}
                    style={{
                      flex: 1,
                      height: 40,
                      borderRadius: 12,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: selected ? pal.amberSoft : pal.surface3,
                      borderWidth: selected ? 1.5 : 1,
                      borderColor: selected ? pal.amber : pal.line,
                      opacity: inMonth ? 1 : 0.38,
                    }}
                  >
                    <Text
                      style={{
                        ...body(14, selected ? 800 : 600),
                        color: selected ? pal.amberDeep : pal.ink,
                      }}
                    >
                      {date.getDate()}
                    </Text>
                  </PressScale>
                );
              })}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

/**
 * Item 1's Add Expense sheet: amount, the eight sketch categories in a 4x2 grid, date and
 * note, the compact numeric keypad, Hủy left / Lưu Chi tiêu right. A photo taken or chosen
 * before the sheet opened waits attached; Hủy lets it go without saving anything.
 */
export function AddExpenseV2({
  day: initialDay,
  waitingPhoto: initialPhoto,
}: {
  readonly day?: string;
  readonly waitingPhoto?: string;
}) {
  const router = useRouter();
  const snap = useMoney();
  const actions = useMoneyActions();
  const toast = useToast();
  const dark = useHomeDark();
  const pal = v2Pal(dark);
  const safe = useSafeAreaInsets();
  const categories = resolveV2Categories(snap.categories);
  const [digits, setDigits] = useState('');
  const [categoryKey, setCategoryKey] = useState(categories[0]?.spec.key ?? 'food');
  const [day, setDay] = useState(() =>
    initialDay && /^\d{4}-\d{2}-\d{2}$/.test(initialDay) ? initialDay : snap.today,
  );
  const [note, setNote] = useState('');
  const [pickingDate, setPickingDate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [retryPhotos, setRetryPhotos] = useState(false);
  const savingRef = useRef(false);
  const savedSpend = useRef<string | null>(null);
  const waitingPhoto = useWaitingPhoto(savingRef, savedSpend, initialPhoto ?? null);
  const amount = amountOfDigits(digits);
  const chosen = categories.find((category) => category.spec.key === categoryKey) ?? categories[0];
  const date = dateOfDay(day);
  const dateLabel =
    day === snap.today
      ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} · HÔM NAY`
      : `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

  const dismiss = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const cancel = () => {
    if (savingRef.current) return;
    waitingPhoto.drop();
    dismiss();
  };

  const finish = async (spendId: string) => {
    const complete = await waitingPhoto.keepWith(spendId);
    if (!complete) {
      setRetryPhotos(true);
      setSaving(false);
      savingRef.current = false;
      return;
    }
    haptics.success();
    toast(`Đã lưu −${formatAmount(amount)} · ${chosen ? displayCategoryName(chosen.row) : ''}`);
    dismiss();
  };

  const save = async () => {
    if (savingRef.current || !chosen) return;
    if (savedSpend.current) {
      savingRef.current = true;
      setSaving(true);
      await finish(savedSpend.current);
      return;
    }
    if (amount <= 0) return;
    savingRef.current = true;
    setSaving(true);
    try {
      const now = new Date();
      const at =
        day === snap.today
          ? now
          : new Date(
              date.getFullYear(),
              date.getMonth(),
              date.getDate(),
              now.getHours(),
              now.getMinutes(),
              now.getSeconds(),
            );
      const trimmedNote = note.trim();
      const row = await actions.addSpend({
        amount,
        day,
        at,
        categoryId: chosen.row.id,
        merchant: displayCategoryName(chosen.row),
        source: 'manual',
        status: 'kept',
        wallet: CASH_WALLET,
        note: trimmedNote ? trimmedNote : null,
        ...(chosen.makeCategory ? { makeCategory: chosen.makeCategory } : {}),
      });
      savedSpend.current = row.id;
      await finish(row.id);
    } catch {
      savingRef.current = false;
      setSaving(false);
      toast('Chưa lưu được, Boss thử lại nhé');
    }
  };

  if (retryPhotos) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: pal.bg,
          padding: 24,
          paddingBottom: Math.max(24, safe.bottom + 12),
          gap: 16,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Symbol name="photo_library" size={38} color={pal.ink2} />
        <Text style={{ ...body(18, 800), color: pal.ink, textAlign: 'center' }}>
          Chi tiêu đã lưu, ảnh chưa lưu được
        </Text>
        <Text style={{ ...body(14, 500), color: pal.ink2, textAlign: 'center' }}>
          Hãy thử lưu lại ảnh còn lại nhé.
        </Text>
        <View style={{ alignSelf: 'stretch' }}>
          <CancelSaveRow
            pal={pal}
            saveLabel="Thử lưu ảnh lại"
            onCancel={dismiss}
            onSave={() => void save()}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: pal.bg }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingTop: 18,
          paddingBottom: 12,
          gap: 14,
        }}
      >
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text style={{ ...body(17, 800), color: pal.ink }}>Thêm Chi Tiêu</Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{
              ...body(40, 800),
              fontWeight: '900',
              letterSpacing: -0.8,
              color: amount > 0 ? pal.red : pal.ink3,
            }}
          >
            {formatAmount(amount)}
          </Text>
          <Text style={{ ...body(13, 600), color: pal.ink2 }}>
            {chosen ? displayCategoryName(chosen.row) : ''}
          </Text>
        </View>

        {waitingPhoto.photo ? (
          <View
            style={{
              height: 92,
              borderRadius: 20,
              overflow: 'hidden',
              borderWidth: 1,
              borderColor: pal.line,
              backgroundColor: pal.surface3,
            }}
          >
            <Image
              source={{ uri: waitingPhoto.photo }}
              resizeMode="cover"
              style={{ width: '100%', height: '100%' }}
            />
            <PressScale
              scaleTo={0.9}
              accessibilityRole="button"
              accessibilityLabel="Bỏ ảnh đính kèm"
              onPress={() => waitingPhoto.drop(waitingPhoto.photo ?? undefined)}
              style={{
                position: 'absolute',
                top: 8,
                right: 8,
                width: 30,
                height: 30,
                borderRadius: 15,
                backgroundColor: 'rgba(23,17,6,.72)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Symbol name="close" size={17} color="#FFFFFF" />
            </PressScale>
          </View>
        ) : null}

        <View style={{ gap: 8 }}>
          {[0, 1].map((rowIndex) => (
            <View key={rowIndex} style={{ flexDirection: 'row', gap: 8 }}>
              {categories.slice(rowIndex * 4, rowIndex * 4 + 4).map((category) => {
                const selected = category.spec.key === categoryKey;
                return (
                  <PressScale
                    key={category.spec.key}
                    scaleTo={0.96}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={category.spec.label}
                    onPress={() => {
                      haptics.tick();
                      setCategoryKey(category.spec.key);
                    }}
                    style={{
                      flex: 1,
                      minHeight: 72,
                      borderRadius: 18,
                      paddingVertical: 9,
                      paddingHorizontal: 4,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      backgroundColor: selected ? pal.amberSoft : pal.surface,
                      borderWidth: selected ? 1.5 : 1,
                      borderColor: selected ? pal.amber : pal.line,
                    }}
                  >
                    <CategoryBadge spec={category.spec} dark={dark} size={38} />
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={{
                        ...body(12, selected ? 800 : 700),
                        color: selected ? pal.amberDeep : pal.ink,
                        textAlign: 'center',
                      }}
                    >
                      {category.spec.label}
                    </Text>
                  </PressScale>
                );
              })}
            </View>
          ))}
        </View>

        <View
          style={{
            backgroundColor: pal.surface,
            borderWidth: 1,
            borderColor: pal.line,
            borderRadius: 20,
            overflow: 'hidden',
          }}
        >
          <PressScale
            scaleTo={0.99}
            accessibilityRole="button"
            accessibilityLabel={`Ngày chi tiêu: ${dateLabel}`}
            onPress={() => setPickingDate(true)}
            style={{
              minHeight: 52,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 11,
              paddingHorizontal: 14,
            }}
          >
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 12,
                backgroundColor: pal.amberSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Symbol name="calendar_month" size={19} color={pal.amberDeep} />
            </View>
            <Text style={{ ...body(14.5, 700), color: pal.ink, flex: 1 }}>{dateLabel}</Text>
            <Symbol name="chevron_right" size={20} color={pal.ink3} />
          </PressScale>
          <View style={{ height: 1, backgroundColor: pal.line, marginLeft: 59 }} />
          <View
            style={{
              minHeight: 52,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 11,
              paddingHorizontal: 14,
            }}
          >
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 12,
                backgroundColor: dark ? '#2B2140' : '#E9E2F7',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Symbol name="note" size={19} color={dark ? '#C0AEE8' : '#6D4FA1'} />
            </View>
            <TextInput
              value={note}
              onChangeText={setNote}
              maxLength={80}
              returnKeyType="done"
              accessibilityLabel="Thêm ghi chú"
              placeholder="Ví dụ: Cà phê với bạn bè…"
              placeholderTextColor={pal.ink3}
              style={{
                flex: 1,
                minHeight: 52,
                color: pal.ink,
                fontSize: 14.5,
                fontWeight: '600',
              }}
            />
          </View>
        </View>
      </ScrollView>

      <View
        style={{
          paddingHorizontal: 18,
          paddingTop: 10,
          paddingBottom: Math.max(18, safe.bottom + 8),
          gap: 12,
          backgroundColor: pal.bg,
          borderTopWidth: 1,
          borderTopColor: pal.line,
        }}
      >
        <NumericKeypad
          pal={pal}
          onKey={(key: AmountKey) => {
            haptics.tick();
            setDigits((current) => pressAmountKey(current, key));
          }}
        />
        <CancelSaveRow
          pal={pal}
          saveLabel={saving ? 'Đang lưu…' : 'Lưu Chi tiêu'}
          saveDisabled={amount <= 0 || saving}
          onCancel={cancel}
          onSave={() => void save()}
        />
      </View>

      {pickingDate ? (
        <DatePicker
          pal={pal}
          day={day}
          onClose={() => setPickingDate(false)}
          onPick={(next) => {
            setDay(next);
            setPickingDate(false);
          }}
        />
      ) : null}
    </View>
  );
}
