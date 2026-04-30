import type { TwoCentsConfig } from './config';
import { renderSentimentPicker } from './sentiment';
import { getFollowUpQuestions, renderFollowUp } from './follow-up';
import { renderSupportFlow, type SupportData, type SupportCategory } from './support';

export interface FeedbackData {
  type: 'feedback' | 'support';
  sentiment: number;
  responses: { primary: string; secondary?: string };
  supportCategory?: SupportCategory;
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

  const hasFeedback = config.modes?.feedback !== false;
  const hasSupport = config.modes?.support !== false;

  function renderModeSelector(): void {
    // If only one mode enabled, skip selector and go straight to that flow
    if (hasFeedback && !hasSupport) {
      renderFeedbackFlow(false);
      return;
    }
    if (hasSupport && !hasFeedback) {
      renderSupportMode(false);
      return;
    }

    panel.innerHTML = '';

    const heading = document.createElement('div');
    heading.className = 'tc-heading';
    heading.textContent = 'Give your 2 cents';
    panel.appendChild(heading);

    const selector = document.createElement('div');
    selector.className = 'tc-mode-selector';

    // Feedback card
    const feedbackCard = document.createElement('button');
    feedbackCard.className = 'tc-mode-card';
    feedbackCard.type = 'button';
    feedbackCard.innerHTML = `
      <span class="tc-mode-icon">\u{1F4AC}</span>
      <span class="tc-mode-label">Feedback</span>
      <span class="tc-mode-desc">Share your thoughts</span>
    `;
    feedbackCard.addEventListener('click', () => renderFeedbackFlow());
    selector.appendChild(feedbackCard);

    // Support card
    const supportCard = document.createElement('button');
    supportCard.className = 'tc-mode-card';
    supportCard.type = 'button';
    supportCard.innerHTML = `
      <span class="tc-mode-icon">\u{1F64B}</span>
      <span class="tc-mode-label">Support</span>
      <span class="tc-mode-desc">Get help</span>
    `;
    supportCard.addEventListener('click', () => renderSupportMode());
    selector.appendChild(supportCard);

    panel.appendChild(selector);
  }

  function renderFeedbackFlow(showBack = true): void {
    panel.innerHTML = '';

    if (showBack) {
      const backBtn = document.createElement('button');
      backBtn.className = 'tc-back-btn';
      backBtn.type = 'button';
      backBtn.textContent = '\u2190 Back';
      backBtn.addEventListener('click', () => renderModeSelector());
      panel.appendChild(backBtn);
    }

    const heading = document.createElement('div');
    heading.className = 'tc-heading';
    heading.textContent = 'Give your 2 cents';
    panel.appendChild(heading);

    let sentiment = 0;
    const followUpContainer = document.createElement('div');
    const submitBtn = document.createElement('button');
    submitBtn.className = 'tc-submit';
    submitBtn.type = 'button';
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
      onSubmit({ type: 'feedback', sentiment, responses: { primary, secondary } });
    });
  }

  function renderSupportMode(showBack = true): void {
    panel.innerHTML = '';

    if (showBack) {
      const backBtn = document.createElement('button');
      backBtn.className = 'tc-back-btn';
      backBtn.type = 'button';
      backBtn.textContent = '\u2190 Back';
      backBtn.addEventListener('click', () => renderModeSelector());
      panel.appendChild(backBtn);
    }

    const heading = document.createElement('div');
    heading.className = 'tc-heading';
    heading.textContent = 'How can we help?';
    panel.appendChild(heading);

    const supportContainer = document.createElement('div');
    panel.appendChild(supportContainer);

    renderSupportFlow(supportContainer, (data: SupportData) => {
      onSubmit({
        type: 'support',
        sentiment: 0,
        responses: { primary: data.message },
        supportCategory: data.category,
      });
    });
  }

  // Initial render
  renderModeSelector();

  root.appendChild(panel);

  return {
    open: () => {
      renderModeSelector();
      panel.classList.add('open');
    },
    close: () => panel.classList.remove('open'),
  };
}
