import { describe, it, expect } from 'vitest';
import { collectMetadata } from '../src/metadata';

describe('collectMetadata', () => {
  it('returns page URL', () => {
    const meta = collectMetadata(false);
    expect(meta.url).toBeDefined();
  });

  it('returns viewport dimensions', () => {
    const meta = collectMetadata(false);
    expect(meta.viewport).toMatch(/\d+x\d+/);
  });

  it('returns timestamp as ISO string', () => {
    const meta = collectMetadata(false);
    expect(() => new Date(meta.timestamp)).not.toThrow();
  });

  it('returns minimal metadata when DNT is true', () => {
    const meta = collectMetadata(true);
    expect(meta.url).toBeDefined();
    expect(meta.timestamp).toBeDefined();
    expect(meta.viewport).toBeUndefined();
    expect(meta.userAgent).toBeUndefined();
  });
});
