import { describe, it, expect, vi, beforeEach } from 'vitest';
import { dispatchWebhooks, signPayload } from '../../src/lib/webhook';

describe('signPayload', () => {
  it('produces HMAC-SHA256 hex signature', () => {
    const sig = signPayload('{"test":true}', 'sk_secret');
    expect(sig).toMatch(/^[a-f0-9]{64}$/);
  });

  it('same input produces same signature', () => {
    const a = signPayload('data', 'key');
    const b = signPayload('data', 'key');
    expect(a).toBe(b);
  });
});

describe('dispatchWebhooks', () => {
  beforeEach(() => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true });
  });

  it('POSTs to each webhook URL', async () => {
    await dispatchWebhooks(['https://a.com/hook', 'https://b.com/hook'], { id: '1' }, 'sk_x');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('includes x-isotropic-signature header', async () => {
    await dispatchWebhooks(['https://a.com/hook'], { id: '1' }, 'sk_x');
    const call = (fetch as any).mock.calls[0];
    expect(call[1].headers['x-isotropic-signature']).toBeDefined();
  });
});
