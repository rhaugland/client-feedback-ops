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
  btn.textContent = 'Two Cents';
  btn.style.position = 'fixed';
  btn.style.bottom = '20px';
  btn.style[config.position === 'bottom-right' ? 'right' : 'left'] = '20px';
  btn.addEventListener('click', onOpen);
  root.appendChild(btn);

  setTimeout(() => btn.classList.add('visible'), config.delay);
}
