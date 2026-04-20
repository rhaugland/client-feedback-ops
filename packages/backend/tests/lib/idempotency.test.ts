import { describe, it, expect } from 'vitest';
import { IdempotencyStore } from '../../src/lib/idempotency';

describe('IdempotencyStore', () => {
  it('returns false for first use of a key', () => {
    const store = new IdempotencyStore(300_000);
    expect(store.isDuplicate('key-1')).toBe(false);
  });

  it('returns true for repeated key', () => {
    const store = new IdempotencyStore(300_000);
    store.isDuplicate('key-1');
    expect(store.isDuplicate('key-1')).toBe(true);
  });

  it('allows key reuse after TTL expires', async () => {
    const store = new IdempotencyStore(50);
    store.isDuplicate('key-1');
    await new Promise((r) => setTimeout(r, 60));
    expect(store.isDuplicate('key-1')).toBe(false);
  });
});
