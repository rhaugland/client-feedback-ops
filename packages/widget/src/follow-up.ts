export interface FollowUpQuestions {
  primary: string;
  secondary?: string;
}

export function getFollowUpQuestions(sentiment: number): FollowUpQuestions {
  if (sentiment <= 2) {
    return { primary: 'What went wrong?', secondary: 'What were you trying to do?' };
  }
  if (sentiment === 5) {
    return { primary: 'What did you love?' };
  }
  if (sentiment === 4) {
    return { primary: 'What did you enjoy?' };
  }
  return { primary: "What's on your mind?" };
}

export function renderFollowUp(
  container: HTMLElement,
  questions: FollowUpQuestions,
): void {
  container.innerHTML = '';
  const textarea = document.createElement('textarea');
  textarea.className = 'tc-textarea';
  textarea.placeholder = questions.primary;
  textarea.dataset.field = 'primary';
  container.appendChild(textarea);

  if (questions.secondary) {
    const textarea2 = document.createElement('textarea');
    textarea2.className = 'tc-textarea';
    textarea2.placeholder = questions.secondary;
    textarea2.dataset.field = 'secondary';
    textarea2.style.marginTop = '8px';
    container.appendChild(textarea2);
  }
}
