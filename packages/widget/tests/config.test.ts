import { describe, it, expect } from 'vitest';
import { resolveConfig, type IsotropicConfig } from '../src/config';

describe('resolveConfig', () => {
  it('requires a key', () => {
    expect(() => resolveConfig({} as any)).toThrow('key is required');
  });

  it('applies defaults when only key provided', () => {
    const config = resolveConfig({ key: 'pk_test' });
    expect(config.mode).toBe('float');
    expect(config.position).toBe('bottom-right');
    expect(config.delay).toBe(3000);
    expect(config.screenshot).toBe(true);
    expect(config.respectDNT).toBe(true);
  });

  it('merges user overrides over defaults', () => {
    const config = resolveConfig({ key: 'pk_test', mode: 'tab', delay: 5000 });
    expect(config.mode).toBe('tab');
    expect(config.delay).toBe(5000);
    expect(config.position).toBe('bottom-right');
  });

  it('merges partial theme overrides', () => {
    const config = resolveConfig({ key: 'pk_test', theme: { accentColor: '#ff0000' } });
    expect(config.theme.accentColor).toBe('#ff0000');
    expect(config.theme.radius).toBe('8px');
  });
});
