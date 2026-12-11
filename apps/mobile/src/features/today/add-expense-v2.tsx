import { useCallback, useRef, useState } from 'react';
import { Image, Platform, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useI18n } from '../../i18n/i18n';
import { useHomeDark } from '../../data/home-theme';
import { useMoney, useMoneyActions } from '../../data/money-provider';
import { useCategoryOrder } from '../../data/category-order';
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

/**
 * One category tile in the sheet's 4×2 grid: a tap picks it. The grid is static —
 * no drag, no spring — so the icons sit still when the sheet opens.
 */
function CategoryTile({
  category,
  selected,
  badgeSize,
  dark,
  pal,
  onSelect,
}: {
  readonly category: ResolvedV2Category;
  readonly selected: boolean;
  readonly badgeSize: number;
  readonly dark: boolean;
  readonly pal: V2Pal;
  readonly onSelect: (key: string) => void;
}) {
  const { t } = useI18n();
  return (
    <PressScale
      scaleTo={0.96}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={category.spec.labelKey ? t(category.spec.labelKey) : category.spec.label}
      onPress={() => onSelect(category.spec.key)}
      style={{
        flexGrow: 1,
        flexBasis: '23%',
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
 * photo preview that shows the whole photo, the categories in a 4×2 grid, the compact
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
  // The grid shows the person's arranged order; Reports keeps its own sketch order,
  // so this order only moves the sheets that share this list.
  const order = useCategoryOrder();
  const categories = resolveV2CategoriesWithExtras(snap.categories, order);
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

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {categories.map((category) => (
            <CategoryTile
              key={category.spec.key}
              category={category}
              selected={category.spec.key === categoryKey}
              badgeSize={waitingPhoto.photo ? 28 : 38}
              dark={dark}
              pal={pal}
              onSelect={selectCategory}
            />
          ))}
        </View>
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
