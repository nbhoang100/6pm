import type { z } from 'zod';

import { ApiError } from '../errors';

/**
 * Claude, through Anthropic's own SDK: every model call the server makes. Each call asks for
 * structured output (a JSON schema), opts into Anthropic's server-side fallback when the model has
 * one, and checks the stop reason before reading anything.
 *
 * Receipt photos: Haiku read every total of the real receipts Opus did and one more, at a fortieth
 * of the price; the shop names it makes up are dropped on the phone unless the photo's own text
 * shows them. Text routes (reading Ask questions, wording lines, naming merchants, choosing
 * category icons) start on Haiku too; each route names its model, so one can move up alone.
 */
export const anthropicModel: AnthropicModel = 'claude-haiku-5-5';

/**
 * The models a call may run on. Only those Anthropic offers a server-side fallback for opt into
 * it, which re-runs a declined request on the model recommended for the decline's category.
 */
export const anthropicModels = {
  'claude-opus-5-5': { fallback: true },
  'claude-sonnet-5-5': { fallback: true },
  'claude-haiku-5-5': { fallback: false },
} as const;
export type AnthropicModel = keyof typeof anthropicModels;
/** The models a receipt read may run on: any of them. */
export type VisionModel = AnthropicModel;
export const visionModels = anthropicModels;

export type AnthropicConfig = {
  readonly apiKey: string | undefined;
  /** The network boundary, replaced by recorded answers in tests. */
  readonly fetch?: typeof fetch;
};

export type StructuredRequest<Schema extends z.ZodType> = {
  readonly system: string;
  /** The text of the user turn (after the image, for an image read). */
  readonly prompt: string;
  /** The output's shape: sent as the JSON schema, and checked again on the way back. */
  readonly schema: Schema;
  readonly maxTokens: number;
  /** Per attempt; one more attempt follows a busy provider or a dropped connection. */
  readonly timeoutMs: number;
  /** Attempts after the first: 1 unless the caller cannot wait for a second. */
  readonly retries?: number;
  /**
   * The whole call, every attempt and the wait between them, ends by then with `model_timeout`.
   * A route the phone waits on sets it, so a second attempt never outlives the phone's wait.
   */
  readonly totalMs?: number;
  /** `anthropicModel` unless the route names another. */
  readonly model?: AnthropicModel;
};

export type ImageReadRequest<Schema extends z.ZodType> = StructuredRequest<Schema> & {
  /** Base64 JPEG, without a `data:` prefix. */
  readonly image: string;
};

export type ImageRead<T> = {
  /** Null when the model declined, after any fallback model also declined. */
  readonly output: T | null;
  /** The model that answered (a fallback model when one served the request). */
  readonly model: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
};


function unavailable(): ApiError {
  return new ApiError(
    'model_unavailable',
    'AI is disabled in SpendMate',
    { reason: 'offline_only' },
  );
}

export async function readImage<Schema extends z.ZodType>(
  _config: AnthropicConfig,
  _request: ImageReadRequest<Schema>,
): Promise<ImageRead<z.infer<Schema>>> {
  throw unavailable();
}

export type Generated<T> = {
  readonly output: T;
  readonly model: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
};

/**
 * One text call with structured output. Unlike an image read, a decline fails as
 * `model_unavailable` (reason `refusal`): the phone then answers from its own tiers.
 */
export async function generate<Schema extends z.ZodType>(
  _config: AnthropicConfig,
  _request: StructuredRequest<Schema>,
): Promise<Generated<z.infer<Schema>>> {
  throw unavailable();
}
