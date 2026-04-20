import type { ThemeConfig } from './config';

const ACCENT_VARS = ['--primary', '--accent', '--brand', '--theme-color', '--color-primary'];
const DEFAULT_ACCENT = '#4F46E5';

export function detectHostTheme(): ThemeConfig {
  const bodyStyles = window.getComputedStyle(document.body);
  const rootStyles = window.getComputedStyle(document.documentElement);

  const accentColor = detectAccentColor(rootStyles) ?? DEFAULT_ACCENT;

  return {
    fontFamily: bodyStyles.fontFamily || 'system-ui, sans-serif',
    textColor: bodyStyles.color || '#1a1a1a',
    backgroundColor: bodyStyles.backgroundColor || '#ffffff',
    accentColor,
    radius: '8px',
  };
}

function detectAccentColor(styles: CSSStyleDeclaration): string | null {
  for (const varName of ACCENT_VARS) {
    const value = styles.getPropertyValue(varName).trim();
    if (value) return value;
  }
  return null;
}
