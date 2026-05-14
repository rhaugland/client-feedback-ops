import type { TwoCentsConfig } from './config';
import { renderSentimentPicker } from './sentiment';
import { getFollowUpQuestions, renderFollowUp } from './follow-up';
import { renderSupportFlow, type SupportData, type SupportCategory } from './support';
import { fetchOnboardingState, getNextStage, renderOnboardingFlow } from './onboarding';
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
  const hasOnboarding = config.modes?.onboarding === true;
  const hasClient = config.modes?.client === true;

  const enabledModes = [hasFeedback, hasSupport, hasOnboarding, hasClient].filter(Boolean).length;

  function renderModeSelector(): void {
    // If only one mode enabled, skip selector and go straight to that flow
    if (enabledModes === 1) {
      if (hasFeedback) { renderFeedbackFlow(false); return; }
      if (hasSupport) { renderSupportMode(false); return; }
      if (hasOnboarding) { renderOnboardingMode(false); return; }
      if (hasClient) { window.open(dashboardUrl, '_blank', 'noopener'); return; }
    }

    panel.innerHTML = '';

    const heading = document.createElement('div');
    heading.className = 'tc-heading';
    heading.textContent = 'Give your 2 cents';
    panel.appendChild(heading);

    const selector = document.createElement('div');
    selector.className = 'tc-mode-selector';

    if (hasFeedback) {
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
    }

    if (hasSupport) {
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
    }

    if (hasOnboarding) {
      const onboardingCard = document.createElement('button');
      onboardingCard.className = 'tc-mode-card';
      onboardingCard.type = 'button';
      onboardingCard.innerHTML = `
        <span class="tc-mode-icon">\u{1F680}</span>
        <span class="tc-mode-label">Get Started</span>
        <span class="tc-mode-desc">Quick setup guide</span>
      `;
      onboardingCard.addEventListener('click', () => renderOnboardingMode());
      selector.appendChild(onboardingCard);
    }

    if (hasClient) {
      const clientCard = document.createElement('a');
      clientCard.className = 'tc-mode-card';
      clientCard.href = dashboardUrl;
      clientCard.target = '_blank';
      clientCard.rel = 'noopener';
      clientCard.style.textDecoration = 'none';
      clientCard.innerHTML = `
        <span class="tc-mode-icon">\u{1F4CB}</span>
        <span class="tc-mode-label">Your Dashboard</span>
        <span class="tc-mode-desc">Updates & ticket status</span>
      `;
      selector.appendChild(clientCard);
    }

    panel.appendChild(selector);
  }

  const dashboardUrl = `${config.apiUrl}/my/${config.key}`;

  function appendDashboardLink(target: HTMLElement): void {
    if (!hasClient) return;
    const link = document.createElement('a');
    link.href = dashboardUrl;
    link.target = '_blank';
    link.rel = 'noopener';
    link.style.cssText = `display:block;width:100%;text-align:center;margin-top:14px;padding:8px 0;font-size:11px;color:${config.theme.accentColor};background:none;border:none;border-top:1px solid #eee;cursor:pointer;font-family:inherit;text-decoration:none;`;
    link.textContent = 'See what\u2019s up \u2192';
    target.appendChild(link);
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

    appendDashboardLink(panel);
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

    appendDashboardLink(panel);
  }

  function renderOnboardingMode(showBack = true): void {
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
    heading.textContent = 'Quick setup';
    panel.appendChild(heading);

    const loadingMsg = document.createElement('div');
    loadingMsg.style.cssText = 'text-align:center;font-size:13px;color:#888;padding:20px 0;';
    loadingMsg.textContent = 'Loading...';
    panel.appendChild(loadingMsg);

    fetchOnboardingState(config).then((state) => {
      loadingMsg.remove();
      if (!state) {
        const noStages = document.createElement('div');
        noStages.style.cssText = 'text-align:center;font-size:13px;color:#888;padding:20px 0;';
        noStages.textContent = 'Onboarding not configured yet.';
        panel.appendChild(noStages);
        return;
      }

      const stage = getNextStage(state, config.key);
      if (!stage) {
        const done = document.createElement('div');
        done.style.cssText = 'text-align:center;padding:20px 0;';
        done.innerHTML = '<div style="font-size:32px;margin-bottom:8px;">\u2705</div><div style="font-size:14px;font-weight:500;">All done! Thanks for completing the setup.</div>';
        panel.appendChild(done);
        return;
      }

      const flowContainer = document.createElement('div');
      panel.appendChild(flowContainer);

      function showStage(s: typeof stage): void {
        if (!s) {
          flowContainer.innerHTML = '<div style="text-align:center;padding:20px 0;"><div style="font-size:32px;margin-bottom:8px;">\u{1F389}</div><div style="font-size:14px;font-weight:500;">You\'re all set! Thanks for the input.</div></div>';
          setTimeout(() => panel.classList.remove('open'), 2500);
          return;
        }
        renderOnboardingFlow(flowContainer, config, state!, s, () => {
          const next = getNextStage(state!, config.key);
          showStage(next!);
        });
      }

      showStage(stage);
      appendDashboardLink(panel);
    });
  }

  // Initial render
  renderModeSelector();

  root.appendChild(panel);

  return {
    open: () => {
      // Only reset to mode selector if panel has no content (first open or after submit)
      if (!panel.hasChildNodes() || panel.querySelector('.tc-thank-you')) {
        renderModeSelector();
      }
      panel.classList.add('open');
    },
    close: () => panel.classList.remove('open'),
  };
}
