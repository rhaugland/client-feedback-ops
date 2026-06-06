import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderTrigger } from '../src/trigger';
import type { IsotropicConfig } from '../src/config';

const baseConfig = {
  mode: 'float', position: 'bottom-right', delay: 0,
  theme: { accentColor: '#4F46E5' },
} as unknown as IsotropicConfig;

describe('renderTrigger', () => {
  let root: HTMLElement;
  beforeEach(() => { root = document.createElement('div'); });

  it('renders a float button', () => {
    renderTrigger(root, baseConfig, vi.fn());
    const btn = root.querySelector('.tc-trigger');
    expect(btn).not.toBeNull();
  });

  it('positions bottom-right', () => {
    renderTrigger(root, baseConfig, vi.fn());
    const btn = root.querySelector('.tc-trigger') as HTMLElement;
    expect(btn.style.bottom).toBe('20px');
    expect(btn.style.right).toBe('20px');
  });

  it('calls onOpen when clicked', () => {
    const onOpen = vi.fn();
    renderTrigger(root, baseConfig, onOpen);
    const btn = root.querySelector('.tc-trigger') as HTMLElement;
    btn.click();
    expect(onOpen).toHaveBeenCalled();
  });

  it('renders tab mode with text', () => {
    renderTrigger(root, { ...baseConfig, mode: 'tab' } as any, vi.fn());
    const tab = root.querySelector('.tc-tab');
    expect(tab?.textContent).toBe('Feedback');
  });

  it('renders nothing in manual mode', () => {
    renderTrigger(root, { ...baseConfig, mode: 'manual' } as any, vi.fn());
    expect(root.children.length).toBe(0);
  });
});
