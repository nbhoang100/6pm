import {
  inboxItemToNewSpend,
  likelyCategoriesAt,
  sightingOfInboxItem,
  type InboxSpend,
  type SecondReadOutcome,
  type SightingChannel,
} from '@6pm/domain';
import type { Language } from '@6pm/i18n';

import { noteReceiptRead } from './first-catch';
import { namedBefore } from './named-before';
import type { moneyActions } from './money-actions';
import type { MoneyStore } from './money-store';
import { stampOnArrival } from './work-actions';
import { workOf } from './work-money';
import { seedStarterCategories } from './onboarding';

export interface InboxImportDeps {
  readonly store: MoneyStore;
  readonly actions: ReturnType<typeof moneyActions>;
  /** Adds what can be learned about a shared receipt before it is saved (the payee's name). */
  readonly enrich: (item: InboxSpend) => Promise<InboxSpend>;
  /**
   * The home currency the app counts in now (ISO 4217); đồng when not given. An item counted in
   * another is kept as a foreign amount, priced when its rate arrives.
   */
  readonly home?: string;
  /**
   * The app's language (the phone's, unless one was picked in Settings): a catch that arrives
   * before onboarding has made the starter categories makes them, named in it.
   */
  readonly language?: Language;
}

/**
 * What the second reader made of one alert: the item to save in place of the phone's (or, for an
 * alert the phone could not read, the payment found in it), or no money that moved. An alert with
 * no answer was not read: a caught one is saved as the phone read it, an unread one waits.
 */
export type AlertSecondRead =
  { readonly kind: 'spend'; readonly item: InboxSpend } | { readonly kind: 'none' };

/**
 * One import's second readings: the answers by item id, and what became of each alert the reader
 * was given (`outcomes`), which goes to the capture log and decides nothing.
 */
export interface AlertSecondReads {
  readonly answers: ReadonlyMap<string, AlertSecondRead>;
  readonly outcomes: ReadonlyMap<string, SecondReadOutcome>;
}


/** How long an alert the phone could not read waits for the second reader before it is let go. */
export const UNREAD_ALERT_WAIT_MS = 48 * 60 * 60_000;

/**
 * Saves one captured spend through `ingest`: never twice (the same message, a repeat
 * tap or the same receipt again is skipped, and null returned), named first when it is a receipt,
 * then filed and captured with the duplicate merge. Returns the spend it was saved as (the one it
 * merged into, when it did). Scan saves the receipts it reads through here too, as `receiptPhoto`.
 * A bank alert's `secondRead` is what became of its second reading, kept by the capture log.
 */
export async function saveInboxSpend(
  deps: Pick<InboxImportDeps, 'store' | 'actions' | 'enrich' | 'home' | 'language'>,
  incoming: InboxSpend,
  channel?: SightingChannel,
  secondRead?: SecondReadOutcome,
): Promise<string | null> {
  const { store, actions } = deps;
  let item = incoming;
  // A bank alert's payee the person named before is called what they called it, and filed where
  // they filed it.
  const named = async (alert: InboxSpend): Promise<InboxSpend> => {
    if (alert.source !== 'alert') return alert;
    const before = await namedBefore(store.db, alert.merchant, store.getSnapshot().today).catch(
      () => null,
    );
    if (!before) return alert;
    const filed = store.getSnapshot().categories.some((c) => c.id === before.categoryId);
    return {
      ...alert,
      merchant: before.merchant,
      categoryId: filed ? before.categoryId : alert.categoryId,
    };
  };
  const sighting = sightingOfInboxItem(incoming, channel);
  const { step, capture } = await actions.ingest({
    sighting,
    handed: incoming,
    message: incoming,
    ...(secondRead !== undefined ? { secondRead } : {}),
    inbox: {
      item: incoming,
      // The first catch can land while onboarding is still open, before it has made the categories.
      ready: async () => {
        const language = deps.language;
        if (!language || store.getSnapshot().categories.length > 0) return;
        await store.exclusive(async () => {
          if (await seedStarterCategories(store, language)) {
            await store.loadInTurn(store.getSnapshot().today);
          }
        });
      },
    },
    spend: async () => {
      const snap = store.getSnapshot();
      item = incoming.source === 'shared' ? await deps.enrich(incoming) : await named(incoming);
      const categoryIds = new Set(snap.categories.map((c) => c.id));
      const likely = likelyCategoriesAt(new Date(item.at).getHours()).map((n) => n.toLowerCase());
      return inboxItemToNewSpend(item, {
        ruleCategoryId: await actions.ruleCategory(item.merchant).catch(() => null),
        fallbackCategoryId:
          snap.categories.find((c) => likely.includes(c.id))?.id ??
          snap.categories[0]?.id ??
          'food',
        categoryIds,
        ...(deps.home ? { home: deps.home } : {}),
        // Work's banks say whether money in is work, so it keeps the bank it came into.
        ...(workOf(snap) === null ? {} : { walletIn: true }),
      });
    },
  });
  if (!capture) return null;
  // A new payment or money in, for someone with work money, is inked as work when it is known to
  // be; a refund, a reversal or an own transfer is what capture said it is, never takings.
  if (step === 'newRow' && sighting.what !== 'refund' && capture.row.moneyIn !== 'refund') {
    await stampOnArrival(store, actions, capture.row);
  }
  if (!capture.merged && item.source === 'shared') {
    await noteReceiptRead(store.db, capture.row, item.receipt);
  }
  return capture.row.id;
}

