import type {
  ColumnRole,
  ImportTarget,
  Sheet,
} from '@6pm/domain';

import type { ApiClient } from '../api/api-client';
import type { AiModeSettings } from '../privacy/ai-mode';

export async function askColumns(
  _request: ApiClient['request'],
  _settings: AiModeSettings,
  _sheet: Sheet,
  _header: number,
): Promise<ColumnRole[] | null> {
  return null;
}

export async function askLabels(
  _request: ApiClient['request'],
  _settings: AiModeSettings,
  _labels: readonly string[],
): Promise<Readonly<Record<string, ImportTarget>>> {
  return {};
}
