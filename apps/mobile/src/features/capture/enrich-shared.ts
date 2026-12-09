import type { InboxSpend } from '@6pm/domain';
import type { ApiClient } from '../api/api-client';
import type { AiModeSettings } from '../privacy/ai-mode';

export const NAME_MERCHANT_TIMEOUT_MS = 0;

export interface EnrichSharedDeps {
  readonly request: ApiClient['request'];
  /** Where 6pm's AI runs: in on-device mode the receipt keeps the name the phone read. */
  readonly settings: AiModeSettings;
  /** The category the user's rule files this merchant under, or null when no rule knows it. */
  readonly ruleCategory: (merchant: string) => Promise<string | null>;
  /** The user's categories now. */
  readonly categories: () => readonly { readonly id: string; readonly name: string }[];
}

/** Keep the receipt exactly as it was read locally. */
export function createEnrichShared(_deps: EnrichSharedDeps) {
  return async (item: InboxSpend): Promise<InboxSpend> => item;
}
