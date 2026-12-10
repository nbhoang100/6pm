import {
  currencyOfForeignQr,
  foreignAmountText,
  isRate,
  type BankInfo,
  type VietQR,
  type VietQRFailure,
  type WritingStyle,
} from '@6pm/domain';

/**
 * How a scanned VietQR gets paid. A transfer to an account or card is paid by scanning it again
 * inside a bank app: 6pm copies the amount and opens that app.
 */
export type PayOptions =
  | { readonly mode: 'wallets'; readonly wallets: readonly BankInfo[] }
  | { readonly mode: 'bankApp'; readonly bank: BankInfo | null };

/** "NGUYEN VAN AN" → "Nguyen Van An": bank QRs carry names in capitals. */
export function titleCase(name: string): string {
  if (name !== name.toUpperCase()) return name;
  return name
    .toLowerCase()
    .replace(/(^|\s)(\p{L})/gu, (_, gap: string, c: string) => gap + c.toUpperCase());
}

/** Whose code it is, short: the receiving bank, or VNPay for its shop codes, or the BIN of a bank 6pm does not know. */
function receiverName(qr: VietQR): string {
  if (qr.bank) return qr.bank.shortName;
  return qr.provider === 'vnpay' ? 'VNPay' : qr.bin;
}

/** "MB Bank · •••• 4821": the receiver and the tail of its account, as a line of detail. */
export function receiverDetail(qr: VietQR): string {
  return [receiverName(qr), qr.accountMasked].filter((part) => part !== '').join(' · ');
}

/** Who the money goes to: the name in the QR, else the receiver and the account's tail. */
export function payeeName(qr: VietQR): string {
  const name = qr.merchantName?.trim();
  if (name) return titleCase(name);
  return receiverDetail(qr).replace(' · ', ' ');
}

/**
 * "฿120" for a foreign QR with an amount, written as the phone writes foreign money; null when it
 * carries none, or no currency 6pm can name.
 */
export function foreignAmountLabel(failure: VietQRFailure, style: WritingStyle): string | null {
  const currency = currencyOfForeignQr(failure);
  if (failure.amount === undefined || currency === null || !isRate(failure.amount)) return null;
  return foreignAmountText({ currency: currency.code, amount: Number(failure.amount) }, style);
}
