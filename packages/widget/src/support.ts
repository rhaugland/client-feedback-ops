export type SupportCategory = 'who' | 'what' | 'where' | 'when' | 'why' | 'how';

interface CategoryDef {
  key: SupportCategory;
  emoji: string;
  label: string;
  starter: string;
}

const CATEGORIES: CategoryDef[] = [
  { key: 'who', emoji: '\u{1F937}', label: 'Who', starter: 'Who can help me with...' },
  { key: 'what', emoji: '\u{1F9D0}', label: 'What', starter: 'What is...' },
  { key: 'where', emoji: '\u{1F50D}', label: 'Where', starter: 'Where do I find...' },
  { key: 'when', emoji: '\u23F0', label: 'When', starter: 'When will...' },
  { key: 'why', emoji: '\u{1F914}', label: 'Why', starter: 'Why does...' },
  { key: 'how', emoji: '\u{1F6E0}\uFE0F', label: 'How', starter: 'How do I...' },
];

export interface SupportData {
  category: SupportCategory;
  message: string;
}

export function renderSupportFlow(
  container: HTMLElement,
  onSubmit: (data: SupportData) => void,
): void {
  container.innerHTML = '';

  const grid = document.createElement('div');
  grid.className = 'tc-categories';

  for (const cat of CATEGORIES) {
    const card = document.createElement('button');
    card.className = 'tc-category-card';
    card.type = 'button';
    card.title = cat.starter;

    const emoji = document.createElement('span');
    emoji.className = 'tc-category-emoji';
    emoji.textContent = cat.emoji;

    const label = document.createElement('span');
    label.className = 'tc-category-label';
    label.textContent = cat.label;

    const hint = document.createElement('span');
    hint.className = 'tc-category-hint';
    hint.textContent = cat.starter;

    card.appendChild(emoji);
    card.appendChild(label);
    card.appendChild(hint);

    card.addEventListener('click', () => {
      renderSupportInput(container, cat, onSubmit);
    });

    grid.appendChild(card);
  }

  container.appendChild(grid);
}

function renderSupportInput(
  container: HTMLElement,
  category: CategoryDef,
  onSubmit: (data: SupportData) => void,
): void {
  container.innerHTML = '';

  const backBtn = document.createElement('button');
  backBtn.className = 'tc-back-btn';
  backBtn.type = 'button';
  backBtn.textContent = '\u2190 Back';
  backBtn.addEventListener('click', () => {
    renderSupportFlow(container, onSubmit);
  });
  container.appendChild(backBtn);

  const label = document.createElement('div');
  label.className = 'tc-support-label';
  label.textContent = `${category.emoji} ${category.label}`;
  container.appendChild(label);

  const textarea = document.createElement('textarea');
  textarea.className = 'tc-textarea';
  textarea.value = category.starter;
  textarea.placeholder = 'Describe your question...';
  container.appendChild(textarea);

  const submitBtn = document.createElement('button');
  submitBtn.className = 'tc-submit';
  submitBtn.type = 'button';
  submitBtn.textContent = 'Send';
  submitBtn.addEventListener('click', () => {
    onSubmit({ category: category.key, message: textarea.value });
  });
  container.appendChild(submitBtn);

  // Focus textarea and place cursor at end
  setTimeout(() => {
    textarea.focus();
    textarea.selectionStart = textarea.selectionEnd = textarea.value.length;
  }, 50);
}
