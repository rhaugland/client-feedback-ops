import { describe, it, expect, vi } from 'vitest';

vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    messages = {
      create: vi.fn().mockResolvedValue({
        content: [{ type: 'text', text: 'bug' }],
      }),
    };
  },
}));

import { categorizeFeedback } from '../../../src/lib/ai/categorize';

describe('categorizeFeedback', () => {
  it('returns a valid category', async () => {
    const result = await categorizeFeedback('The page crashes when I click submit');
    expect(['bug', 'feature_request', 'ux_issue', 'praise', 'question', 'other']).toContain(result);
  });
});
