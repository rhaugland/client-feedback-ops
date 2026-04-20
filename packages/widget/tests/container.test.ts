import { describe, it, expect, afterEach } from 'vitest';
import { createContainer, destroyContainer } from '../src/container';

describe('createContainer', () => {
  afterEach(() => destroyContainer());

  it('attaches a shadow root to the DOM', () => {
    const { shadowRoot } = createContainer();
    expect(shadowRoot).toBeDefined();
  });

  it('host element is in the DOM', () => {
    const { host } = createContainer();
    expect(document.body.contains(host)).toBe(true);
    expect(host.style.position).toBe('fixed');
  });

  it('destroyContainer removes host from DOM', () => {
    const { host } = createContainer();
    destroyContainer();
    expect(document.body.contains(host)).toBe(false);
  });

  it('calling createContainer twice returns same instance', () => {
    const a = createContainer();
    const b = createContainer();
    expect(a.host).toBe(b.host);
  });
});
