import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useI18n } from '../../i18n/i18n';
import { useHomeDark } from '../../data/home-theme';
import { useMoney, useMoneyActions } from '../../data/money-provider';
import { setCategoryOrder, useCategoryOrder } from '../../data/category-order';
import { useToast } from '../../ui/toast/toast-host';
import { haptics } from '../../ui/haptics';
import { Symbol } from '../../ui/icons/symbol';
import { EdgeSheet, EdgeSheetScroll, useEdgeSheet } from '../../ui/navigation/edge-sheet';
import { PressScale } from '../../ui/primitives/press-scale';
import { body } from '../../ui/type/fonts';
import { useWaitingPhoto } from '../quick-add/quick-photo';
import { CASH_WALLET } from '../quick-add/wallet-options';
import {
  amountOfDigits,
  displayCategoryName,
  pressAmountKey,
  resolveV2CategoriesWithExtras,
  type AmountKey,
  type ResolvedV2Category,
} from './home-v2-model';
import { CancelSaveRow, CategoryBadge, NumericKeypad, v2Pal, type V2Pal } from './spendmate-v2-ui';

/** How long a press must hold before a category tile lifts for dragging. */
const LIFT_MS = 380;
/** A tile is 76 wide with an 8 gap, so one slot is 84 across. */
const TILE_W = 84;

/**
 * One category tile in the sheet's sideways row: a tap picks it, a long-press lifts it
 * and a sideways drag moves it to another slot, saving the new order for every screen
 * that shows the same list. The row does not scroll while a tile is lifted.
 */
function ReorderCategoryTile({
  category,
  selected,
  badgeSize,
  dark,
  pal,
  slots,
  lifted,
  count,
  onSelect,
  onDragging,
  onReorder,
}: {
  readonly category: ResolvedV2Category;
  readonly selected: boolean;
  readonly badgeSize: number;
  readonly dark: boolean;
  readonly pal: V2Pal;
  readonly slots: SharedValue<Record<string, number>>;
  readonly lifted: SharedValue<string | null>;
  readonly count: number;
  readonly onSelect: (key: string) => void;
  readonly onDragging: (dragging: boolean) => void;
  readonly onReorder: (keys: readonly string[]) => void;
}) {
  const { t } = useI18n();
  const key = category.spec.key;
  const x = useSharedValue(0);
  const startX = useSharedValue(0);
  const drag = useMemo(
    () =>
      Gesture.Pan()
        .activateAfterLongPress(LIFT_MS)
        .onStart(() => {
          const at = (slots.value[key] ?? 0) * TILE_W;
          startX.value = at;
          x.value = at;
          lifted.value = key;
          scheduleOnRN(haptics.tap);
          scheduleOnRN(onDragging, true);
        })
        .onUpdate((e) => {
          const last = Math.max(0, count - 1);
          const next = Math.min(Math.max(startX.value + e.translationX, 0), last * TILE_W);
          x.value = next;
          const slot = Math.round(next / TILE_W);
          if (slot !== slots.value[key]) {
            const ordered = Object.entries(slots.value)
              .sort((a, b) => a[1] - b[1])
              .map(([k]) => k);
            const from = ordered.indexOf(key);
            if (from !== -1) ordered.splice(from, 1);
            ordered.splice(slot, 0, key);
            const nextSlots: Record<string, number> = {};
            ordered.forEach((k, i) => {
              nextSlots[k] = i;
            });
            slots.value = nextSlots;
            scheduleOnRN(haptics.tick);
          }
        })
        .onFinalize(() => {
          if (lifted.value !== key) return;
          const target = (slots.value[key] ?? 0) * TILE_W;
          x.value = withSpring(target, { damping: 20, stiffness: 300 });
          lifted.value = null;
          scheduleOnRN(onDragging, false);
          const ordered = Object.entries(slots.value)
            .sort((a, b) => a[1] - b[1])
            .map(([k]) => k);
          scheduleOnRN(onReorder, ordered);
        }),
    [key, slots, lifted, count, onDragging, onReorder],
  );
  const tap = useMemo(
    () =>
      Gesture.Tap().onEnd((_e, success) => {
        if (success) scheduleOnRN(onSelect, key);
      }),
    [key, onSelect],
  );
  const gesture = useMemo(() => Gesture.Race(drag, tap), [drag, tap]);
  const place = useAnimatedStyle(() => {
    const slotX = (slots.value[key] ?? 0) * TILE_W;
    const isLifted = lifted.value === key;
    return {
      zIndex: isLifted ? 2 : 0,
      transform: [
        {
          translateX: isLifted
            ? x.value
            : withSpring(slotX, { damping: 20, stiffness: 300 }),
        },
        { scale: isLifted ? withSpring(1.08) : withSpring(1) },
      ],
    };
  });
  return (
    <Animated.View style={[{ width: 76 }, place]}>
      <GestureDetector gesture={gesture}>
        <PressScale
          scaleTo={0.96}
          accessibilityRole="button"
          accessibilityState={{ selected }}
          accessibilityLabel={
            category.spec.labelKey ? t(category.spec.labelKey) : category.spec.label
          }
          style={{
            width: 76,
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
          <CategoryBadge spec={category.spec} dark={dark} size={badgeSize} />
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{
              ...body(12, selected ? 800 : 700),
              color: selected ? pal.amberDeep : pal.ink,
              textAlign: 'center',
            }}
          >
            {category.spec.labelKey ? t(category.spec.labelKey) : category.spec.label}
          </Text>
        </PressScale>
      </GestureDetector>
    </Animated.View>
  );
}

const pad = (value: number) => String(value).padStart(2, '0');
export const dayKeyOf = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const dateOfDay = (day: string) => new Date(`${day}T12:00:00`);

function formatAmount(amount: number): string {
  return `${amount.toLocaleString('vi-VN')}đ`;
}

/**
 * Item 1's Add Expense sheet: a fitted bottom sheet (never full screen) with the amount, a
 * photo preview that shows the whole photo, the categories in one sideways row, the compact
 * numeric keypad, Hủy left / Lưu Chi tiêu right. The day is the day it opened for — today
 * unless a day was picked on the calendar — and is not shown or changed here. A photo taken
 * or chosen before the sheet opened waits attached; Hủy lets it go without saving anything.
 */
export function AddExpenseV2({
  day: initialDay,
  waitingPhoto: initialPhoto,
}: {
  readonly day?: string;
  readonly waitingPhoto?: string;
}) {
  const { t, language } = useI18n();
  const edge = useEdgeSheet();
  const snap = useMoney();
  const actions = useMoneyActions();
  const toast = useToast();
  const dark = useHomeDark();
  const pal = v2Pal(dark);
  const safe = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  // The row shows the person's arranged order (long-press drag saves it); Reports keeps
  // its own sketch order, so this order only moves the sheets that share this list.
  const order = useCategoryOrder();
  const categories = resolveV2CategoriesWithExtras(snap.categories, order);
  const [draggingCategory, setDraggingCategory] = useState(false);
  const slots = useSharedValue<Record<string, number>>({});
  const lifted = useSharedValue<string | null>(null);
  useEffect(() => {
    const next: Record<string, number> = {};
    categories.forEach((category, index) => {
      next[category.spec.key] = index;
    });
    slots.value = next;
  }, [categories, slots]);
  const selectCategory = useCallback((key: string) => {
    haptics.tick();
    setCategoryKey(key);
  }, []);
  const [digits, setDigits] = useState('');
  const [categoryKey, setCategoryKey] = useState(categories[0]?.spec.key ?? 'food');
  const [day, setDay] = useState(() =>
    initialDay && /^\d{4}-\d{2}-\d{2}$/.test(initialDay) ? initialDay : snap.today,
  );
  const [saving, setSaving] = useState(false);
  const [retryPhotos, setRetryPhotos] = useState(false);
  const savingRef = useRef(false);
  const savedSpend = useRef<string | null>(null);
  const waitingPhoto = useWaitingPhoto(savingRef, savedSpend, initialPhoto ?? null);
  const amount = amountOfDigits(digits);
  const chosen = categories.find((category) => category.spec.key === categoryKey) ?? categories[0];
  const date = dateOfDay(day);
  // Standing on the bottom edge, Keep stays clear of the home indicator; on Android the sheet
  // already keeps its navigation bar clear, so 8 more is all it takes.
  const footerBottom = edge.drawn
    ? Math.max(22, safe.bottom + 8)
    : Platform.OS === 'android'
      ? Math.max(22 - safe.bottom, 8)
      : 22;

  const dismiss = () => edge.dismiss();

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
    toast(
      t('v2.today.savedToast', {
        amount: formatAmount(amount),
        category: chosen ? displayCategoryName(chosen.row, language) : '',
      }),
    );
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
      const row = await actions.addSpend({
        amount,
        day,
        at,
        categoryId: chosen.row.id,
        merchant: displayCategoryName(chosen.row),
        source: 'manual',
        status: 'kept',
        wallet: CASH_WALLET,
        note: null,
        ...(chosen.makeCategory ? { makeCategory: chosen.makeCategory } : {}),
      });
      savedSpend.current = row.id;
      await finish(row.id);
    } catch {
      savingRef.current = false;
      setSaving(false);
      toast(t('v2.common.saveFailed'));
    }
  };

  if (retryPhotos) {
    return (
      <EdgeSheet sheet={edge}>
        <View
          style={{
            backgroundColor: pal.bg,
            borderTopLeftRadius: 40,
            borderTopRightRadius: 40,
            padding: 24,
            paddingBottom: footerBottom,
            gap: 16,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Symbol name="photo_library" size={38} color={pal.ink2} />
          <Text style={{ ...body(18, 800), color: pal.ink, textAlign: 'center' }}>
            {t('v2.today.photoRetryTitle')}
          </Text>
          <Text style={{ ...body(14, 500), color: pal.ink2, textAlign: 'center' }}>
            {t('v2.today.photoRetryBody')}
          </Text>
          <View style={{ alignSelf: 'stretch' }}>
            <CancelSaveRow
              pal={pal}
              saveLabel={t('v2.today.retryPhotoSave')}
              onCancel={dismiss}
              onSave={() => void save()}
            />
          </View>
        </View>
      </EdgeSheet>
    );
  }

  return (
    <EdgeSheet sheet={edge}>
      <View
        style={{
          backgroundColor: pal.bg,
          borderTopLeftRadius: 40,
          borderTopRightRadius: 40,
          paddingHorizontal: 18,
          paddingTop: 10,
          paddingBottom: 4,
          alignItems: 'center',
          gap: 4,
        }}
      >
        <View
          style={{
            width: 42,
            height: 5,
            borderRadius: 3,
            backgroundColor: pal.surface2,
          }}
        />
        <Text style={{ ...body(17, 800), color: pal.ink }}>{t('v2.today.addTitle')}</Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{
            ...body(waitingPhoto.photo ? 34 : 40, 800),
            fontWeight: '900',
            letterSpacing: -0.8,
            color: amount > 0 ? pal.red : pal.ink3,
          }}
        >
          {formatAmount(amount)}
        </Text>
        <Text style={{ ...body(13, 600), color: pal.ink2 }}>
          {chosen ? displayCategoryName(chosen.row, language) : ''}
        </Text>
      </View>
      <EdgeSheetScroll
        showsVerticalScrollIndicator={false}
        style={{ backgroundColor: pal.bg }}
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingTop: 12,
          paddingBottom: 12,
          gap: 14,
        }}
      >
        {waitingPhoto.photo ? (
          <View
            style={{
              width: Math.min(232, windowWidth * 0.64),
              aspectRatio: 1,
              alignSelf: 'center',
              borderRadius: 22,
              overflow: 'hidden',
              borderWidth: 1,
              borderColor: pal.line,
              backgroundColor: pal.surface3,
            }}
          >
            <Image
              source={{ uri: waitingPhoto.photo }}
              resizeMode="contain"
              style={{ width: '100%', height: '100%' }}
            />
            <PressScale
              scaleTo={0.9}
              accessibilityRole="button"
              accessibilityLabel={t('v2.today.removePhoto')}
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

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          nestedScrollEnabled
          scrollEnabled={!draggingCategory}
          contentContainerStyle={{ gap: 8, paddingHorizontal: 2 }}
        >
          {categories.map((category) => (
            <ReorderCategoryTile
              key={category.spec.key}
              category={category}
              selected={category.spec.key === categoryKey}
              badgeSize={waitingPhoto.photo ? 28 : 38}
              dark={dark}
              pal={pal}
              slots={slots}
              lifted={lifted}
              count={categories.length}
              onSelect={selectCategory}
              onDragging={setDraggingCategory}
              onReorder={setCategoryOrder}
            />
          ))}
        </ScrollView>
      </EdgeSheetScroll>

      <View
        style={{
          paddingHorizontal: 18,
          paddingTop: 10,
          paddingBottom: footerBottom,
          gap: 12,
          backgroundColor: pal.bg,
          borderTopWidth: 1,
          borderTopColor: pal.line,
        }}
      >
        <NumericKeypad
          pal={pal}
          compact={waitingPhoto.photo !== null}
          onKey={(key: AmountKey) => {
            haptics.tick();
            setDigits((current) => pressAmountKey(current, key));
          }}
        />
        <CancelSaveRow
          pal={pal}
          saveLabel={saving ? t('v2.today.saving') : t('v2.today.saveSpend')}
          saveDisabled={amount <= 0 || saving}
          onCancel={cancel}
          onSave={() => void save()}
        />
      </View>
    </EdgeSheet>
  );
}
