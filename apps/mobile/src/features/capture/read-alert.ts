import type {
  AlertReadAsk,
  AlertReading,
  Currency,
  InboxSpend,
  InboxUnread,
  SecondReadOutcome,
} from '@6pm/domain';

import type { AlertSecondRead, AlertSecondReads } from '../../data/inbox-import';
import type { ApiClient } from '../api/api-client';
import type { ApiFailure } from '../api/api-error';
import { OnDeviceOnly, type AiModeSettings } from '../privacy/ai-mode';

export const READ_ALERT_TIMEOUT_MS = 0;
export const READ_ALERTS_WAIT_MS = 0;
export const STOPS_ASKING: ReadonlySet<ApiFailure> = new Set();

export type AlertReadAnswer = AlertReading & { readonly category: string };

export async function askAlertRead(
  _deps: Pick<ReadAlertsDeps, 'request' | 'categories'>,
  _asked: AlertReadAsk,
  _home: Currency,
  _timeoutMs: number,
): Promise<AlertReadAnswer> {
  throw new OnDeviceOnly('read-alert');
}

export interface ReadAlertsDeps {
  readonly request: ApiClient['request'];
  /** Where 6pm's AI runs: in on-device mode nothing is asked, and every row stays as the phone read it. */
  readonly settings: AiModeSettings;
  /** The category the user's rule files this merchant under, or null when no rule knows it. */
  readonly ruleCategory: (merchant: string) => Promise<string | null>;
  /** The user's categories now. */
  readonly categories: () => readonly { readonly id: string; readonly name: string }[];
  /** The currency the person counts in now. */
  readonly home: () => Currency;
  readonly now?: () => number;
}

export function createReadAlerts(_deps: ReadAlertsDeps) {
  return async (
    items: readonly (InboxSpend | InboxUnread)[],
  ): Promise<AlertSecondReads> => {
    const answers = new Map<string, AlertSecondRead>();
    const outcomes = new Map<string, SecondReadOutcome>();

    for (const item of items) {
      if (item.kind === 'unread') {
        answers.set(item.id, { kind: 'none' });
      }
      if (item.alertWords) outcomes.set(item.id, 'device');
    }

    return { answers, outcomes };
  };
}
