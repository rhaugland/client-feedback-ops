// packages/widget/src/index.ts
import { resolveConfig, type TwoCentsUserConfig, type TwoCentsConfig } from './config';
import { detectHostTheme } from './theme';
import { createContainer, destroyContainer } from './container';
import { buildStyles } from './styles';
import { renderTrigger } from './trigger';
import { renderPanel, type FeedbackData } from './panel';
import { collectMetadata } from './metadata';
import { submitFeedback } from './api';

export interface TwoCentsInstance {
  open: () => void;
  close: () => void;
  destroy: () => void;
  setUser: (user: Record<string, string>) => void;
}

export function init(options: TwoCentsUserConfig): TwoCentsInstance {
  const detected = detectHostTheme();
  const config: TwoCentsConfig = resolveConfig({
    ...options,
    theme: { ...detected, ...options.theme },
  });

  const { shadowRoot } = createContainer();
  const style = document.createElement('style');
  style.textContent = buildStyles(config.theme);
  shadowRoot.appendChild(style);

  const root = document.createElement('div');
  shadowRoot.appendChild(root);

  let customMeta: Record<string, string> = {};
  const dnt = config.respectDNT && navigator.doNotTrack === '1';

  const panel = renderPanel(root, config, async (data: FeedbackData) => {
    const metadata = collectMetadata(dnt);
    const idempotencyKey = crypto.randomUUID();
    await submitFeedback(config.apiUrl, config.key, {
      type: data.type,
      supportCategory: data.supportCategory,
      sentiment: data.sentiment,
      responses: data.responses,
      metadata: { ...metadata, ...customMeta },
      idempotencyKey,
      customMetadata: config.metadata,
    });
    config.onSubmit?.(data);
    panel.close();
    isOpen = false;
    showThankYou(root);
  });

  let isOpen = false;
  renderTrigger(root, config, () => {
    if (isOpen) { panel.close(); isOpen = false; }
    else { panel.open(); isOpen = true; }
  });

  return {
    open: () => panel.open(),
    close: () => panel.close(),
    destroy: () => destroyContainer(),
    setUser: (user) => { customMeta = { ...customMeta, ...user }; },
  };
}

function showThankYou(root: HTMLElement): void {
  const panel = root.querySelector('.tc-panel');
  if (!panel) return;
  panel.innerHTML = '<div class="tc-thank-you">Thanks! We\'ll get back to you.</div>';
  setTimeout(() => panel.classList.remove('open'), 2000);
}

// Re-export key types for consumers
export type { TwoCentsUserConfig, TwoCentsConfig, ThemeConfig, TriggerShape, WidgetModes } from './config';
export type { FeedbackData } from './panel';
export type { FeedbackPayload } from './api';
export type { Metadata } from './metadata';

// Auto-init from script tag data attributes
if (typeof document !== 'undefined') {
  const script = document.currentScript as HTMLScriptElement | null;
  if (script?.dataset.key) {
    const scriptUrl = new URL(script.src);
    const apiUrl = scriptUrl.origin;
    init({ key: script.dataset.key, apiUrl });
  }
}
