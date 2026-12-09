import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { generate, readImage } from '../src/ai/anthropic';

const request = {
  system: 'Offline test',
  prompt: 'Offline test',
  schema: z.object({ greeting: z.string() }),
  maxTokens: 64,
  timeoutMs: 300,
};

describe('SpendMate offline model boundary', () => {
  it('rejects text generation without a network request', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>();

    await expect(
      generate({ apiKey: 'test', fetch }, request),
    ).rejects.toMatchObject({
      code: 'model_unavailable',
    });

    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects image generation without uploading a receipt', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>();

    await expect(
      readImage(
        { apiKey: 'test', fetch },
        { ...request, image: 'test-image' },
      ),
    ).rejects.toMatchObject({
      code: 'model_unavailable',
    });

    expect(fetch).not.toHaveBeenCalled();
  });
});
