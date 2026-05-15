import type { TwoCentsConfig } from './config';
import { renderSentimentPicker } from './sentiment';

export interface FeedbackData {
  type: 'feedback' | 'support' | 'fanmail';
  sentiment: number;
  responses: { primary: string; secondary?: string };
  supportCategory?: string;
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
  const hasFanmail = config.modes?.fanmail !== false;
  const hasClient = config.modes?.client === true;

  const dashboardUrl = `${config.apiUrl}/my/${config.key}`;

  type TabKey = 'feedback' | 'support' | 'fanmail';

  const tabs: { key: TabKey; label: string; question: string; enabled: boolean }[] = [
    { key: 'feedback', label: 'Feedback', question: config.feedbackQuestion || "What's broken?", enabled: hasFeedback },
    { key: 'support', label: 'Support', question: 'What do you need help understanding?', enabled: hasSupport },
    { key: 'fanmail', label: 'Fan Mail', question: 'Send us some love', enabled: hasFanmail },
  ];

  const enabledTabs = tabs.filter((t) => t.enabled);

  function renderMain(): void {
    panel.innerHTML = '';

    // Heading
    const heading = document.createElement('div');
    heading.className = 'tc-heading';
    heading.textContent = 'Give your 2 cents';
    panel.appendChild(heading);

    // Emoji sentiment picker
    let sentiment = 0;
    renderSentimentPicker(panel, (value) => {
      sentiment = value;
    });

    // Tabs
    if (enabledTabs.length > 0) {
      const tabBar = document.createElement('div');
      tabBar.className = 'tc-tab-bar';

      const tabContent = document.createElement('div');
      tabContent.className = 'tc-tab-content';

      let activeTab = enabledTabs[0].key;

      function renderTabContent(key: TabKey): void {
        const tab = tabs.find((t) => t.key === key)!;
        tabContent.innerHTML = '';

        const question = document.createElement('div');
        question.className = 'tc-tab-question';
        question.textContent = tab.question;
        tabContent.appendChild(question);

        const textarea = document.createElement('textarea');
        textarea.className = 'tc-textarea';
        textarea.placeholder = 'Type here...';
        tabContent.appendChild(textarea);

        const submitBtn = document.createElement('button');
        submitBtn.className = 'tc-submit';
        submitBtn.type = 'button';
        submitBtn.textContent = 'Send';
        submitBtn.addEventListener('click', () => {
          const text = textarea.value.trim();
          if (!text) return;
          onSubmit({
            type: key,
            sentiment,
            responses: { primary: text },
          });
        });
        tabContent.appendChild(submitBtn);

        setTimeout(() => textarea.focus(), 50);
      }

      function renderTabs(): void {
        tabBar.innerHTML = '';
        for (const tab of enabledTabs) {
          const btn = document.createElement('button');
          btn.className = 'tc-tab-btn' + (tab.key === activeTab ? ' active' : '');
          btn.type = 'button';
          btn.textContent = tab.label;
          btn.addEventListener('click', () => {
            activeTab = tab.key;
            renderTabs();
            renderTabContent(tab.key);
          });
          tabBar.appendChild(btn);
        }
      }

      renderTabs();
      renderTabContent(activeTab);

      panel.appendChild(tabBar);
      panel.appendChild(tabContent);
    }

    // Dashboard link — always show so end users can see what's being worked on
    {
      const link = document.createElement('a');
      link.href = dashboardUrl;
      link.target = '_blank';
      link.rel = 'noopener';
      link.style.cssText = `display:block;width:100%;text-align:center;margin-top:14px;padding:8px 0;font-size:11px;color:${config.theme.accentColor};background:none;border:none;border-top:1px solid #eee;cursor:pointer;font-family:inherit;text-decoration:none;`;
      link.textContent = 'See what we\u2019re working on \u2192';
      panel.appendChild(link);
    }
  }

  // Initial render
  renderMain();
  root.appendChild(panel);

  return {
    open: () => {
      if (!panel.hasChildNodes() || panel.querySelector('.tc-thank-you')) {
        renderMain();
      }
      panel.classList.add('open');
    },
    close: () => panel.classList.remove('open'),
  };
}
