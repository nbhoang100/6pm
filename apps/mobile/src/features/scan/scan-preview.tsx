import { useState } from 'react';
import { Text, View } from 'react-native';

import {
  homeKeypad,
  keypadHomeMinor,
  pressKey,
  VND,
  type BankInfo,
  type VietQR,
} from '@6pm/domain';

import { useMoney } from '../../data/money-provider';
import { useI18n } from '../../i18n/i18n';
import { moneyFormatFor, useMoneyFormat } from '../../money/use-money-format';
import { CategoryTile } from '../../ui/category-tile';
import { haptics } from '../../ui/haptics';
import { isSymbolName } from '../../ui/icons/symbol';
import { Keypad } from '../../ui/keypad';
import { FitWidth } from '../../ui/layout/fit-width';
import { useTheme } from '../../ui/theme/theme';
import { useTravel } from '../travel/travel-provider';
import { body, display, leading, tabular } from '../../ui/type/fonts';
import { receiverDetail, type PayOptions } from './pay-options';
import { dongInHome } from './priced-spend';
import { CardButton, ScanCard } from './scan-card';
import { scanColours as c } from './scan-colours';

/**
 * The scanned QR as a payment: who it goes to, the amount (typed here when the QR leaves it
 * open), the note the payee wrote, and the button that hands off to the bank app.
 */
export function ScanPreview({
  qr,
  payee,
  categoryId,
  options,
  onPay,
}: {
  readonly qr: VietQR;
  readonly payee: string;
  readonly categoryId: string;
  readonly options: PayOptions;
  readonly onPay: (amount: number, bank: BankInfo | null) => void;
}) {
  const { t, language } = useI18n();
  const { categories } = useMoney();
  const money = useMoneyFormat();
  const { palette } = useTheme();
  const { dongQuote } = useTravel();
  // A VietQR is đồng, whatever the home currency: typed, shown and paid in đồng.
  const dong = moneyFormatFor(VND, language);
  const category = categories.find((x) => x.id === categoryId);
  const [keys, setKeys] = useState(() => homeKeypad(VND));
  const amount = qr.amount ?? keypadHomeMinor(keys);
  const parts = dong.parts(amount);
  // Away from a đồng home, what it comes to at home, under the đồng.
  const inHome =
    money.currency.code === VND.code || amount <= 0
      ? null
      : dongInHome(amount, money.currency, dongQuote);

  return (
    <ScanCard>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <CategoryTile
          icon={category && isSymbolName(category.icon) ? category.icon : 'payments'}
          hue={category?.hue ?? 45}
          size={48}
          radius={16}
          glyph={27}
        />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text numberOfLines={1} style={{ ...body(18, 650, -0.02), color: c.cardInk }}>
            {payee}
          </Text>
          <Text numberOfLines={1} style={{ ...body(13), color: c.cardSoft }}>
            {[receiverDetail(qr), category?.name].filter(Boolean).join(' · ')}
          </Text>
        </View>
      </View>
      <View style={{ gap: 4 }}>
        <FitWidth height={64}>
          <View
            accessible
            accessibilityLabel={dong.full(amount)}
            style={{ flexDirection: 'row', alignItems: 'baseline' }}
          >
            <Text
              style={{
                ...leading(display(64 * palette.numK, 500, -0.02), 64 * palette.numK, true),
                ...tabular,
                color: c.cardInk,
              }}
            >
              {parts.number}
            </Text>
            <Text style={{ ...display(29, 500), marginLeft: 4, opacity: 0.6, color: c.cardInk }}>
              {parts.suffix}
            </Text>
          </View>
        </FitWidth>
        {inHome !== null && inHome.amount > 0 ? (
          <Text style={{ ...body(14), ...tabular, color: c.cardSoft }}>
            {t('inbox.inDong', { amount: money.full(inHome.amount) })}
          </Text>
        ) : null}
        {qr.amount === null ? (
          <Text style={{ ...body(14), color: c.cardSoft }}>{t('scan.howMuch')}</Text>
        ) : null}
        {qr.note ? (
          <Text numberOfLines={2} style={{ ...body(14), color: c.cardSoft }}>
            {t('scan.note', { note: qr.note })}
          </Text>
        ) : null}
      </View>
      {qr.amount === null ? (
        <Keypad
          onPress={(key) => setKeys((k) => pressKey(k, key))}
          ink={c.cardInk}
          keyBg={c.keyBg}
        />
      ) : null}
      <Text style={{ ...body(14), color: c.cardSoft }}>{t('scan.merchantHint')}</Text>
      <View style={{ opacity: amount > 0 ? 1 : 0.4 }}>
        <CardButton
          solid
          height={56}
          label={t('scan.payInBank')}
          onPress={() => {
            if (amount <= 0) return;
            haptics.tap();
            onPay(amount, null);
          }}
        />
      </View>
    </ScanCard>
  );
}
