import type { IsotropicConfig } from './config';

export function showTicketConfirmation(
  root: HTMLElement,
  config: IsotropicConfig,
  replyToken: string,
  feedbackText: string,
  onDone: () => void,
): void {
  const panel = root.querySelector('.tc-panel') as HTMLElement;
  if (!panel) return;

  const apiUrl = config.apiUrl;
  const portalUrl = `${apiUrl}/my/${config.key}?track=${encodeURIComponent(replyToken)}&tab=tickets`;
  const autoName = feedbackText.slice(0, 50);

  panel.innerHTML = '';

  // Title
  const title = document.createElement('div');
  title.className = 'tc-confirm-title';
  title.textContent = 'Ticket submitted!';
  panel.appendChild(title);

  // Position (filled in after fetch)
  const positionEl = document.createElement('div');
  positionEl.className = 'tc-confirm-position';
  positionEl.textContent = 'Finding your place in line...';
  panel.appendChild(positionEl);

  // Tracking link section
  const linkLabel = document.createElement('div');
  linkLabel.className = 'tc-confirm-label';
  linkLabel.textContent = 'Keep track of it here';
  panel.appendChild(linkLabel);

  const linkRow = document.createElement('div');
  linkRow.className = 'tc-confirm-link-row';

  const linkInput = document.createElement('input');
  linkInput.type = 'text';
  linkInput.readOnly = true;
  linkInput.value = portalUrl;
  linkInput.className = 'tc-confirm-link-input';
  linkRow.appendChild(linkInput);

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'tc-confirm-copy-btn';
  copyBtn.textContent = 'Copy';
  copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(portalUrl).then(() => {
      copyBtn.textContent = 'Copied!';
      setTimeout(() => { copyBtn.textContent = 'Copy'; }, 2000);
    });
  });
  linkRow.appendChild(copyBtn);
  panel.appendChild(linkRow);

  // Name section
  const nameLabel = document.createElement('div');
  nameLabel.className = 'tc-confirm-label';
  nameLabel.style.marginTop = '16px';
  nameLabel.textContent = 'Name your ticket';
  panel.appendChild(nameLabel);

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'tc-confirm-name-input';
  nameInput.placeholder = 'e.g. Login button bug';
  nameInput.maxLength = 100;
  panel.appendChild(nameInput);

  const autoNameHint = document.createElement('div');
  autoNameHint.className = 'tc-confirm-auto-name';
  autoNameHint.textContent = autoName;
  panel.appendChild(autoNameHint);

  // Email section
  const emailLabel = document.createElement('div');
  emailLabel.className = 'tc-confirm-label';
  emailLabel.style.marginTop = '12px';
  emailLabel.textContent = 'Get notified when it updates';
  panel.appendChild(emailLabel);

  const emailInput = document.createElement('input');
  emailInput.type = 'email';
  emailInput.className = 'tc-confirm-name-input';
  emailInput.placeholder = 'your@email.com (optional)';
  emailInput.maxLength = 254;
  panel.appendChild(emailInput);

  // Done button
  const doneBtn = document.createElement('button');
  doneBtn.type = 'button';
  doneBtn.className = 'tc-submit';
  doneBtn.textContent = 'Done';
  doneBtn.addEventListener('click', () => {
    const name = nameInput.value.trim() || autoName;
    const email = emailInput.value.trim();
    fetch(`${apiUrl}/api/v1/portal/name-ticket`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: replyToken, name, ...(email ? { email } : {}) }),
    }).catch(() => {});
    onDone();
  });
  panel.appendChild(doneBtn);

  // Also save name on Enter key or blur
  let nameSaved = false;
  function saveName() {
    const name = nameInput.value.trim();
    if (!name || nameSaved) return;
    nameSaved = true;
    fetch(`${apiUrl}/api/v1/portal/name-ticket`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: replyToken, name }),
    }).catch(() => {});
  }

  nameInput.addEventListener('blur', saveName);
  nameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveName();
      nameInput.blur();
    }
  });

  // Fetch position
  fetch(`${apiUrl}/api/v1/portal/ticket-status?token=${encodeURIComponent(replyToken)}`)
    .then((res) => res.ok ? res.json() : null)
    .then((data) => {
      if (data && data.position > 0) {
        positionEl.innerHTML = `Your ticket is <strong>#${data.position}</strong> in line out of ${data.total}`;
      } else if (data) {
        positionEl.textContent = 'Your ticket has been submitted';
      }
    })
    .catch(() => {
      positionEl.textContent = 'Your ticket has been submitted';
    });
}
