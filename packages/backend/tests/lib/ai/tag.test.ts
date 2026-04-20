import { describe, it, expect, vi } from 'vitest';

vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    messages = {
      create: vi.fn().mockResolvedValue({
        content: [{ type: 'text', text: JSON.stringify(['navigation', 'mobile']) }],
      }),
    };
  },
}));

import { extractTags } from '../../../src/lib/ai/tag';

describe('extractTags', () => {
  it('returns 1-3 tags as array', async () => {
    const tags = await extractTags('The nav menu is broken on mobile');
    expect(tags.length).toBeGreaterThanOrEqual(1);
    expect(tags.length).toBeLessThanOrEqual(3);
  });
});
