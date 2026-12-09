import { parseWalletAmount } from '../capture/wallet-amount';
import {
  SURFACES_VERSION,
  type InboxSpend,
  type LogSpendResult,
  type SurfaceContext,
} from '../contracts/surfaces';
import { currencyOf } from '../money/currency';
import { foreignToHome } from '../travel/home-fx';
import { contextMoney } from './context-money';
import { amountText, fileCategory, safeAfterText } from './file-category';

const titleOf = (name: string, category: string | undefined) =>
  [name, category].filter((part): part is string => !!part).join(' · ');

/** Minor units of a currency as an exact decimal in its own units: 350 cents is "3.50". */
export function decimalOf(minor: number, code: string): string {
  const digits = currencyOf(code).minorDigits;
  return (minor / 10 ** digits).toFixed(digits);
}

/** Logs a Wallet transaction. Voice entry is unsupported. */
export function buildLogSpend(
  spokenOrAmount: string,
  merchant: string | null,
  context: SurfaceContext | null,
  now: Date,
  id: string,
): LogSpendResult {
  const money = contextMoney(context);
  const { home, format } = money;
  const merchantName = (merchant ?? '').trim();
  if (!merchantName) {
    return { item: null, needsAmount: true, amountText: '', title: '', safeAfterText: null };
  }
  const wallet = parseWalletAmount(spokenOrAmount, home);

  const abroad = wallet !== null && wallet.currency !== home.code;
  const printed = wallet && abroad ? decimalOf(wallet.amount, wallet.currency) : null;
  const rate = wallet && abroad ? money.rate(wallet.currency) : null;
  const priced = printed !== null && rate !== null ? foreignToHome(printed, rate, home) : null;
  const amount = wallet
    ? abroad
      ? priced !== null && priced > 0
        ? priced
        : null
      : wallet.amount
    : null;
  const name = merchantName;
  const category = fileCategory(context, name, name, now);
  const foreign: InboxSpend['foreign'] =
    wallet && printed !== null
      ? {
          currency: wallet.currency,
          amount: printed,
          ...(rate !== null && amount !== null ? { rate } : {}),
        }
      : undefined;
  const shown =
    amount !== null
      ? amountText(format, amount)
      : foreign
        ? money.foreignText(foreign.amount, foreign.currency)
        : format.full(0);
  return {
    item: {
      v: SURFACES_VERSION,
      id,
      kind: 'spend',
      source: 'applePay',
      status: 'caught',
      at: now.toISOString(),
      amount,
      ...(home.code === 'VND' ? {} : { currency: home.code }),
      merchant: name,
      categoryId: category?.id ?? null,
      ...(foreign ? { foreign } : {}),
    },
    needsAmount: false,
    amountText: shown,
    title: titleOf(name, category?.name),
    safeAfterText: safeAfterText(context, format, category, amount),
  };
}
