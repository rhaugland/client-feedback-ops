// packages/widget/src/index.ts
import { resolveConfig, type IsotropicUserConfig, type IsotropicConfig } from './config';
import { detectHostTheme } from './theme';
import { createContainer, destroyContainer } from './container';
import { buildStyles } from './styles';
import { renderTrigger } from './trigger';
import { renderPanel, type FeedbackData } from './panel';
import { collectMetadata } from './metadata';
import { submitFeedback } from './api';
import { showTicketConfirmation } from './confirmation';

export interface IsotropicInstance {
  open: () => void;
  close: () => void;
  destroy: () => void;
  setUser: (user: Record<string, string>) => void;
}

export function init(options: IsotropicUserConfig): IsotropicInstance {
  const config: IsotropicConfig = resolveConfig(options);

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

    // Upload image and get AI analysis if attached
    let screenshotUrl: string | undefined;
    let imageAnalysis: string | undefined;
    if (data.imageFile) {
      try {
        const form = new FormData();
        form.append('file', data.imageFile, data.imageFile.name);
        form.append('analyze', 'true');
        const uploadRes = await fetch(`${config.apiUrl}/api/v1/feedback/screenshot`, {
          method: 'POST',
          headers: { 'x-api-key': config.key },
          body: form,
        });
        if (uploadRes.ok) {
          const uploadData = await uploadRes.json();
          screenshotUrl = uploadData.url;
          imageAnalysis = uploadData.analysis || undefined;
        }
      } catch {
        // Continue without image if upload fails
      }
    }

    const result = await submitFeedback(config.apiUrl, config.key, {
      type: data.type,
      supportCategory: data.supportCategory,
      sentiment: data.sentiment,
      responses: data.responses,
      metadata: { ...metadata, ...customMeta },
      idempotencyKey,
      screenshotUrl,
      imageAnalysis,
      customMetadata: config.metadata,
    });
    config.onSubmit?.(data);

    if (result.replyToken) {
      showTicketConfirmation(root, config, result.replyToken, data.responses.primary, () => {
        panel.close();
        isOpen = false;
        sessionStorage.removeItem('tc_widget_open');
      });
    } else {
      panel.close();
      isOpen = false;
      sessionStorage.removeItem('tc_widget_open');
      showThankYou(root);
    }
  });

  let isOpen = false;
  renderTrigger(root, config, () => {
    if (isOpen) { panel.close(); isOpen = false; sessionStorage.removeItem('tc_widget_open'); }
    else { panel.open(); isOpen = true; sessionStorage.setItem('tc_widget_open', '1'); }
  });

  // Restore open state from previous page
  if (sessionStorage.getItem('tc_widget_open') === '1') {
    panel.open();
    isOpen = true;
  }

  return {
    open: () => { panel.open(); isOpen = true; sessionStorage.setItem('tc_widget_open', '1'); },
    close: () => { panel.close(); isOpen = false; sessionStorage.removeItem('tc_widget_open'); },
    destroy: () => { destroyContainer(); sessionStorage.removeItem('tc_widget_open'); },
    setUser: (user) => { customMeta = { ...customMeta, ...user }; },
  };
}

function showThankYou(root: HTMLElement): void {
  const panel = root.querySelector('.tc-panel');
  if (!panel) return;
  panel.innerHTML = '<div class="tc-thank-you">Thanks! We\'ll get back to you.</div>';
  setTimeout(() => panel.classList.remove('open'), 2000);
}

// Render client portal standalone (used by dashboard preview iframe)
export function _renderClientPortal(container: HTMLElement, options: { key: string; apiUrl: string; theme: { accentColor: string; backgroundColor: string; textColor: string } }) {
  import('./client-portal').then(({ renderClientPortal }) => {
    const config = resolveConfig({
      key: options.key,
      apiUrl: options.apiUrl,
      theme: options.theme,
    });
    // Inject base styles
    const style = document.createElement('style');
    style.textContent = `
      * { box-sizing: border-box; }
      body { font-family: 'DM Sans', system-ui, sans-serif; }
      .tc-back-btn { background:none;border:none;cursor:pointer;font-size:12px;color:#888;padding:4px 0;margin-bottom:8px;font-family:inherit; }
      .tc-heading { font-size:16px;font-weight:600;text-align:center;margin-bottom:8px; }
    `;
    document.head.appendChild(style);
    renderClientPortal(container, config, () => {});
  });
}

// Re-export key types for consumers
export type { IsotropicUserConfig, IsotropicConfig, ThemeConfig, TriggerShape, WidgetModes } from './config';
export type { FeedbackData } from './panel';
export type { FeedbackPayload, FeedbackResponse } from './api';
export type { Metadata } from './metadata';

// Auto-init from script tag data attributes, fetching server-side config
if (typeof document !== 'undefined') {
  const script = document.currentScript as HTMLScriptElement | null;
  if (script?.dataset.key) {
    const scriptUrl = new URL(script.src);
    const apiUrl = scriptUrl.origin;
    const key = script.dataset.key;
    fetch(`${apiUrl}/api/v1/widget-config?key=${encodeURIComponent(key)}`)
      .then((r) => r.ok ? r.json() : null)
      .then((cfg) => {
        init({
          key,
          apiUrl,
          ...(cfg ? {
            triggerShape: cfg.shape,
            theme: cfg.theme,
            modes: cfg.modes,
          } : {}),
        });

        // Activate site monitor if enabled
        if (cfg?.monitor) {
          import('./monitor').then(({ startMonitor }) => {
            startMonitor(apiUrl, key);
          });
        }
      })
      .catch(() => {
        // Fallback to defaults if config fetch fails
        init({ key, apiUrl });
      });
  }
}
