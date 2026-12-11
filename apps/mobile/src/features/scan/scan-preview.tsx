import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';

import type { BankInfo, CategoryRow, VietQR } from '@6pm/domain';

import { useHomeDark } from '../../data/home-theme';
import { useMoney } from '../../data/money-provider';
import { useI18n } from '../../i18n/i18n';
import { moneyFormatFor, useMoneyFormat } from '../../money/use-money-format';
import { VND } from '@6pm/domain';
import { haptics } from '../../ui/haptics';
import { Symbol } from '../../ui/icons/symbol';
import { PressScale } from '../../ui/primitives/press-scale';
import { body } from '../../ui/type/fonts';
import { useTravel } from '../travel/travel-provider';
import {
  amountOfDigits,
  digitsOfAmount,
  displayCategoryName,
  pressAmountKey,
  resolveV2CategoriesWithExtras,
  type AmountKey,
} from '../today/home-v2-model';
import { CancelSaveRow, CategoryBadge, NumericKeypad, v2Pal } from '../today/spendmate-v2-ui';
import { receiverDetail, type PayOptions } from './pay-options';
import { dongInHome } from './priced-spend';
import { ScanCard } from './scan-card';

/**
 * The scanned QR as the sketch's Thanh toán QR sheet: recipient, editable amount on the
 * compact numeric keypad, the categories (built-ins plus any added in Settings), an optional
 * note, Hủy left / Lưu Chi tiêu right. Hủy returns to the scanner without saving; Lưu hands
 * off to the bank app through the existing real payment flow (pending spend first, kept once
 * payment is confirmed).
 */
export function ScanPreview({
  qr,
  payee,
  categoryId,
  options: _options,
  onPay,
  onCancel,
}: {
  readonly qr: VietQR;
  readonly payee: string;
  readonly categoryId: string;
  readonly options: PayOptions;
  readonly onPay: (
    amount: number,
    bank: BankInfo | null,
    categoryId: string,
    note: string | null,
    makeCategory?: CategoryRow,
  ) => void;
  readonly onCancel: () => void;
}) {
  const { t, language } = useI18n();
  const { categories } = useMoney();
  const money = useMoneyFormat();
  const dark = useHomeDark();
  const pal = v2Pal(dark);
  const { dongQuote } = useTravel();
  const dong = moneyFormatFor(VND, language);
  const resolved = resolveV2CategoriesWithExtras(categories);
  const initial = resolved.find((category) => category.row.id === categoryId) ?? resolved[0];
  const [categoryKey, setCategoryKey] = useState(initial?.spec.key ?? 'food');
  const chosen = resolved.find((category) => category.spec.key === categoryKey) ?? initial;
  const [digits, setDigits] = useState(() => digitsOfAmount(qr.amount ?? 0));
  const [note, setNote] = useState(qr.note ?? '');
  const amount = amountOfDigits(digits);
  const inHome =
    money.currency.code === VND.code || amount <= 0
      ? null
      : dongInHome(amount, money.currency, dongQuote);

  return (
    <ScanCard dark={dark}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={{ maxHeight: 620 }}
        contentContainerStyle={{ gap: 12 }}
      >
        <View style={{ alignItems: 'center', gap: 3 }}>
          <Text style={{ ...body(17, 800), fontWeight: '900', color: pal.ink }}>
            {t('v2.scan.title')}
          </Text>
          <Text numberOfLines={1} style={{ ...body(13, 600), color: pal.ink2 }}>
            {payee}
            {receiverDetail(qr) ? ` · ${receiverDetail(qr)}` : ''}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{
              ...body(38, 800),
              fontWeight: '900',
              letterSpacing: -0.8,
              color: amount > 0 ? pal.red : pal.ink3,
              marginTop: 4,
            }}
          >
            {dong.full(amount)}
          </Text>
          {inHome !== null && inHome.amount > 0 ? (
            <Text style={{ ...body(13, 600), color: pal.ink2 }}>≈ {money.full(inHome.amount)}</Text>
          ) : null}
        </View>

        <View style={{ gap: 8 }}>
          {Array.from({ length: Math.ceil(resolved.length / 4) }, (_, rowIndex) => (
            <View key={rowIndex} style={{ flexDirection: 'row', gap: 8 }}>
              {resolved.slice(rowIndex * 4, rowIndex * 4 + 4).map((category) => {
                const selected = category.spec.key === categoryKey;
                return (
                  <PressScale
                    key={category.spec.key}
                    scaleTo={0.96}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={
                      category.spec.labelKey ? t(category.spec.labelKey) : category.spec.label
                    }
                    onPress={() => {
                      haptics.tick();
                      setCategoryKey(category.spec.key);
                    }}
                    style={{
                      flex: 1,
                      minHeight: 66,
                      borderRadius: 17,
                      paddingVertical: 8,
                      paddingHorizontal: 3,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 5,
                      backgroundColor: selected ? pal.amberSoft : pal.surface,
                      borderWidth: selected ? 1.5 : 1,
                      borderColor: selected ? pal.amber : pal.line,
                    }}
                  >
                    <CategoryBadge spec={category.spec} dark={dark} size={36} />
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={{
                        ...body(11.5, selected ? 800 : 700),
                        color: selected ? pal.amberDeep : pal.ink,
                        textAlign: 'center',
                      }}
                    >
                      {category.spec.labelKey ? t(category.spec.labelKey) : category.spec.label}
                    </Text>
                  </PressScale>
                );
              })}
            </View>
          ))}
        </View>

        <View
          style={{
            minHeight: 50,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 11,
            paddingHorizontal: 14,
            backgroundColor: pal.surface,
            borderWidth: 1,
            borderColor: pal.line,
            borderRadius: 18,
          }}
        >
          <Symbol name="note" size={20} color={pal.ink2} />
          <TextInput
            value={note}
            onChangeText={setNote}
            maxLength={80}
            returnKeyType="done"
            accessibilityLabel={t('v2.scan.notePlaceholder')}
            placeholder={t('v2.scan.notePlaceholder')}
            placeholderTextColor={pal.ink3}
            style={{
              flex: 1,
              minHeight: 50,
              color: pal.ink,
              fontSize: 14.5,
              fontWeight: '600',
            }}
          />
        </View>

        <NumericKeypad
          pal={pal}
          onKey={(key: AmountKey) => {
            haptics.tick();
            setDigits((current) => pressAmountKey(current, key));
          }}
        />
        <Text style={{ ...body(12, 600), color: pal.ink2, textAlign: 'center' }}>
          {chosen
            ? t('v2.scan.bankNote', { category: displayCategoryName(chosen.row, language) })
            : ''}
        </Text>
        <CancelSaveRow
          pal={pal}
          saveLabel={t('v2.today.saveSpend')}
          saveDisabled={amount <= 0 || !chosen}
          onCancel={onCancel}
          onSave={() => {
            if (amount <= 0 || !chosen) return;
            haptics.tap();
            onPay(
              amount,
              null,
              chosen.row.id,
              note.trim() ? note.trim() : null,
              chosen.makeCategory,
            );
          }}
        />
      </ScrollView>
    </ScanCard>
  );
}
