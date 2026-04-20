import type { TwoCentsConfig } from './config';

export function renderTrigger(
  root: HTMLElement,
  config: TwoCentsConfig,
  onOpen: () => void,
): void {
  if (config.mode === 'manual') return;

  if (config.mode === 'tab') {
    const tab = document.createElement('button');
    tab.className = 'tc-tab';
    tab.textContent = 'Feedback';
    tab.style.position = 'fixed';
    tab.style[config.position === 'bottom-right' ? 'right' : 'left'] = '0';
    tab.style.bottom = '50%';
    tab.addEventListener('click', onOpen);
    root.appendChild(tab);
    return;
  }

  // Float mode
  const btn = document.createElement('button');
  btn.className = 'tc-trigger';
  btn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`;
  btn.style.position = 'fixed';
  btn.style.bottom = '20px';
  btn.style[config.position === 'bottom-right' ? 'right' : 'left'] = '20px';
  btn.addEventListener('click', onOpen);
  root.appendChild(btn);

  setTimeout(() => btn.classList.add('visible'), config.delay);
}
