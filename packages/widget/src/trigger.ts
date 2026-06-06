import type { IsotropicConfig } from './config';

export function renderTrigger(
  root: HTMLElement,
  config: IsotropicConfig,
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

  // Float mode — shape determines trigger appearance
  const btn = document.createElement('button');
  const shape = config.triggerShape || 'pill';

  if (shape === 'pill') {
    btn.className = 'tc-trigger tc-trigger-pill';
    btn.textContent = 'Feedback';
  } else if (shape === 'coin') {
    btn.className = 'tc-trigger tc-trigger-coin';
    btn.textContent = '2C';
  } else {
    btn.className = 'tc-trigger tc-trigger-square';
    btn.textContent = '2C';
  }

  btn.style.position = 'fixed';
  btn.style.bottom = '20px';
  btn.style[config.position === 'bottom-right' ? 'right' : 'left'] = '20px';
  btn.addEventListener('click', onOpen);
  root.appendChild(btn);

  setTimeout(() => btn.classList.add('visible'), config.delay);
}
