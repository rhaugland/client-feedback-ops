const HOST_ID = 'isotropic-widget-host';
let hostEl: HTMLElement | null = null;
let shadow: ShadowRoot | null = null;

export function createContainer(): { host: HTMLElement; shadowRoot: ShadowRoot } {
  if (hostEl) return { host: hostEl, shadowRoot: shadow! };

  hostEl = document.createElement('div');
  hostEl.id = HOST_ID;
  hostEl.style.position = 'fixed';
  hostEl.style.zIndex = '2147483647';
  hostEl.style.top = '0';
  hostEl.style.left = '0';
  hostEl.style.width = '0';
  hostEl.style.height = '0';
  hostEl.style.overflow = 'visible';

  shadow = hostEl.attachShadow({ mode: 'open' });
  document.body.appendChild(hostEl);

  return { host: hostEl, shadowRoot: shadow };
}

export function destroyContainer(): void {
  if (hostEl && document.body.contains(hostEl)) {
    document.body.removeChild(hostEl);
  }
  hostEl = null;
  shadow = null;
}
