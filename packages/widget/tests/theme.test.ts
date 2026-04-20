import { describe, it, expect, beforeEach } from 'vitest';
import { detectHostTheme } from '../src/theme';

describe('detectHostTheme', () => {
  beforeEach(() => {
    document.body.style.fontFamily = 'Arial, sans-serif';
    document.body.style.color = 'rgb(51, 51, 51)';
    document.body.style.backgroundColor = 'rgb(245, 245, 245)';
    document.documentElement.style.setProperty('--primary', '#e63946');
  });

  it('reads font-family from body', () => {
    const theme = detectHostTheme();
    expect(theme.fontFamily).toBe('Arial, sans-serif');
  });

  it('reads text color from body', () => {
    const theme = detectHostTheme();
    expect(theme.textColor).toBe('rgb(51, 51, 51)');
  });

  it('reads background color from body', () => {
    const theme = detectHostTheme();
    expect(theme.backgroundColor).toBe('rgb(245, 245, 245)');
  });

  it('reads --primary CSS variable as accentColor', () => {
    const theme = detectHostTheme();
    expect(theme.accentColor).toBe('#e63946');
  });

  it('falls back to default accent when no CSS var found', () => {
    document.documentElement.style.removeProperty('--primary');
    const theme = detectHostTheme();
    expect(theme.accentColor).toBe('#4F46E5');
  });
});
