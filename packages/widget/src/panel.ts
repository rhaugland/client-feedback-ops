import type { TwoCentsConfig } from './config';
import { renderSentimentPicker } from './sentiment';
import { getFollowUpQuestions, renderFollowUp } from './follow-up';

export interface FeedbackData {
  sentiment: number;
  responses: { primary: string; secondary?: string };
}

export function renderPanel(
  root: HTMLElement,
  config: TwoCentsConfig,
  onSubmit: (data: FeedbackData) => void,
): { open: () => void; close: () => void } {
  const panel = document.createElement('div');
  panel.className = 'tc-panel';
  panel.style[config.position === 'bottom-right' ? 'right' : 'left'] = '20px';
  panel.style.bottom = '72px';

  const heading = document.createElement('div');
  heading.className = 'tc-heading';
  heading.textContent = 'Give your 2 cents';
  panel.appendChild(heading);

  let sentiment = 0;
  const followUpContainer = document.createElement('div');
  const submitBtn = document.createElement('button');
  submitBtn.className = 'tc-submit';
  submitBtn.textContent = 'Send';
  submitBtn.style.display = 'none';

  renderSentimentPicker(panel, (value) => {
    sentiment = value;
    const questions = getFollowUpQuestions(value);
    renderFollowUp(followUpContainer, questions);
    submitBtn.style.display = 'block';
  });

  panel.appendChild(followUpContainer);
  panel.appendChild(submitBtn);

  submitBtn.addEventListener('click', () => {
    const textareas = followUpContainer.querySelectorAll('textarea');
    const primary = (textareas[0] as HTMLTextAreaElement)?.value || '';
    const secondary = (textareas[1] as HTMLTextAreaElement)?.value;
    onSubmit({ sentiment, responses: { primary, secondary } });
  });

  root.appendChild(panel);

  return {
    open: () => panel.classList.add('open'),
    close: () => panel.classList.remove('open'),
  };
}
