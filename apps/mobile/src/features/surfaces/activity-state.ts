import { SURFACES_VERSION, type MoneyFormat, type SpendRow } from '@6pm/domain';
import { planInk, type Palette } from '@6pm/theme';

import type { I18n } from '../../i18n/i18n';
import { glyphOf } from './surface-glyph';

/**
 * What a Live Activity shows, as the JSON in its content state. Every word and number is worded by
 * the app in its language and every colour comes from the look; Swift only lays it out. The
 * activity's `key` is what it follows (the spend's id).
 */

/** A QR payment handed to a bank and not confirmed yet: "Waiting · tap when paid". */
export interface PendingPayState {
  readonly v: typeof SURFACES_VERSION;
  readonly spendId: string;
  readonly caption: string;
  /** "45.000₫ to Phở Hòa". */
  readonly title: string;
  /** The amount in pieces, so the Lock Screen sets the symbol smaller: "45.000" and "₫". */
  readonly amount: { readonly prefix: string; readonly number: string; readonly suffix: string };
  /** Under the amount: "to Phở Hòa". */
  readonly detail: string;
  /** The expanded island's caption: `caption`. */
  readonly bankCaption: string;
  /** When the bank app was asked to open, for "2 min ago". */
  readonly since: string;
  /** "45k", beside the companion in the compact island. */
  readonly short: string;
  readonly paid: string;
  /** The tick drawn before "Paid", as its Material Symbols character. */
  readonly paidIcon: string;
  /** Where a tap outside the Paid button goes: the spend's details. */
  readonly path: string;
  /** The companion's mood (its pictures are in the App Group), or null in serious mode. */
  readonly companion: 'think' | null;
  readonly accent: string;
  readonly onAccent: string;
}

export function pendingPayState(
  spend: Pick<SpendRow, 'id' | 'amount' | 'merchant' | 'at'>,
  context: {
    readonly t: I18n['t'];
    /** Money in the home currency. */
    readonly format: MoneyFormat;
    readonly palette: Palette;
    readonly serious: boolean;
  },
): PendingPayState {
  const { t, format, palette, serious } = context;
  const { prefix, number, suffix } = format.parts(spend.amount);
  return {
    v: SURFACES_VERSION,
    spendId: spend.id,
    caption: t('surfaces.activity.waiting'),
    title: t('surfaces.activity.to', {
      amount: format.full(spend.amount),
      merchant: spend.merchant,
    }),
    amount: { prefix, number, suffix: suffix.trim() },
    detail: t('surfaces.activity.toMerchant', { merchant: spend.merchant }),
    bankCaption: t('surfaces.activity.waiting'),
    since: spend.at,
    short: format.short(spend.amount),
    paid: t('surfaces.activity.paid'),
    paidIcon: glyphOf('check'),
    path: `/app/spend/${encodeURIComponent(spend.id)}`,
    companion: null,
    accent: palette.accent,
    onAccent: planInk.onAccent,
  };
}
