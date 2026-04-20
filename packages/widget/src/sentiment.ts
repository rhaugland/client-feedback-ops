const EMOJIS = ['\u{1F624}', '\u{1F615}', '\u{1F610}', '\u{1F642}', '\u{1F60D}'];
const LABELS = ['Frustrated', 'Disappointed', 'Meh', 'Happy', 'Love it'];

export function renderSentimentPicker(
  container: HTMLElement,
  onSelect: (value: number) => void,
): void {
  const row = document.createElement('div');
  row.className = 'tc-sentiments';

  const selectedLabel = document.createElement('div');
  selectedLabel.className = 'tc-sentiment-label';

  EMOJIS.forEach((emoji, i) => {
    const btn = document.createElement('button');
    btn.className = 'tc-sentiment-btn';
    btn.textContent = emoji;
    btn.setAttribute('aria-label', LABELS[i]);
    btn.addEventListener('mouseenter', () => {
      if (!row.querySelector('.tc-sentiment-btn.selected')) {
        selectedLabel.textContent = LABELS[i];
      }
    });
    btn.addEventListener('mouseleave', () => {
      const sel = row.querySelector('.tc-sentiment-btn.selected');
      if (!sel) {
        selectedLabel.textContent = '';
      }
    });
    btn.addEventListener('click', () => {
      row.querySelectorAll('.tc-sentiment-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedLabel.textContent = LABELS[i];
      onSelect(i + 1);
    });
    row.appendChild(btn);
  });

  container.appendChild(row);
  container.appendChild(selectedLabel);
}
