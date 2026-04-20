import { describe, it, expect, vi, beforeEach } from 'vitest';
import { submitFeedback } from '../src/api';

describe('submitFeedback', () => {
  beforeEach(() => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true, status: 202 });
  });

  it('POSTs to /api/v1/feedback', async () => {
    await submitFeedback('https://api.test', 'pk_123', {
      sentiment: 4,
      responses: { primary: 'Great!' },
      metadata: { url: 'http://localhost', timestamp: '2026-01-01T00:00:00Z' },
      idempotencyKey: 'uuid-123',
    });
    expect(fetch).toHaveBeenCalledWith(
      'https://api.test/api/v1/feedback',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('includes API key in x-api-key header', async () => {
    await submitFeedback('https://api.test', 'pk_123', {} as any);
    const call = (fetch as any).mock.calls[0];
    expect(call[1].headers['x-api-key']).toBe('pk_123');
  });

  it('includes idempotency key header', async () => {
    await submitFeedback('https://api.test', 'pk_123', { idempotencyKey: 'uuid-abc' } as any);
    const call = (fetch as any).mock.calls[0];
    expect(call[1].headers['x-idempotency-key']).toBe('uuid-abc');
  });
});
