const EMOJIS = ['\u{1F624}', '\u{1F615}', '\u{1F610}', '\u{1F642}', '\u{1F60D}'];

export function renderSentimentPicker(
  container: HTMLElement,
  onSelect: (value: number) => void,
): void {
  const row = document.createElement('div');
  row.className = 'tc-sentiments';

  EMOJIS.forEach((emoji, i) => {
    const btn = document.createElement('button');
    btn.className = 'tc-sentiment-btn';
    btn.textContent = emoji;
    btn.setAttribute('aria-label', `Sentiment ${i + 1} of 5`);
    btn.addEventListener('click', () => {
      row.querySelectorAll('.tc-sentiment-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      onSelect(i + 1);
    });
    row.appendChild(btn);
  });

  container.appendChild(row);
}
