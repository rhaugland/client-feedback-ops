import type { IsotropicConfig } from './config';
import { renderSentimentPicker } from './sentiment';

export interface FeedbackData {
  type: 'feedback' | 'support';
  sentiment: number;
  responses: { primary: string; secondary?: string };
  supportCategory?: string;
  imageFile?: File;
}

export function renderPanel(
  root: HTMLElement,
  config: IsotropicConfig,
  onSubmit: (data: FeedbackData) => void,
): { open: () => void; close: () => void } {
  const panel = document.createElement('div');
  panel.className = 'tc-panel';
  panel.style[config.position === 'bottom-right' ? 'right' : 'left'] = '20px';
  panel.style.bottom = '72px';

  const hasFeedback = config.modes?.feedback !== false;
  const hasSupport = config.modes?.support !== false;
  const hasClient = config.modes?.client === true;

  const dashboardUrl = `${config.apiUrl}/my/${config.key}`;

  type TabKey = 'feedback' | 'support';

  const tabs: { key: TabKey; label: string; question: string; enabled: boolean }[] = [
    { key: 'feedback', label: 'Feedback', question: config.feedbackQuestion || 'What could we do better?', enabled: hasFeedback },
    { key: 'support', label: 'Support', question: 'What do you need help understanding?', enabled: hasSupport },
  ];

  const enabledTabs = tabs.filter((t) => t.enabled);

  function renderMain(): void {
    panel.innerHTML = '';

    // Heading
    const heading = document.createElement('div');
    heading.className = 'tc-heading';
    heading.textContent = 'Share Your Feedback';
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

        // Image attachment state
        let attachedFile: File | null = null;

        // Textarea wrapper (for drop zone)
        const textareaWrap = document.createElement('div');
        textareaWrap.className = 'tc-textarea-wrap';
        textareaWrap.style.position = 'relative';

        const textarea = document.createElement('textarea');
        textarea.className = 'tc-textarea';
        textarea.placeholder = 'Type here...';
        textareaWrap.appendChild(textarea);

        // Drop overlay
        const dropOverlay = document.createElement('div');
        dropOverlay.className = 'tc-drop-overlay';
        dropOverlay.innerHTML = '<span class="tc-drop-icon">\u{1F4F7}</span><span>Drop image here</span>';
        dropOverlay.style.display = 'none';
        textareaWrap.appendChild(dropOverlay);

        tabContent.appendChild(textareaWrap);

        // Image preview area
        const previewArea = document.createElement('div');
        previewArea.className = 'tc-image-preview-area';
        previewArea.style.display = 'none';
        tabContent.appendChild(previewArea);

        function showPreview(file: File): void {
          attachedFile = file;
          previewArea.innerHTML = '';
          previewArea.style.display = 'flex';

          const thumb = document.createElement('img');
          thumb.className = 'tc-image-thumb';
          thumb.src = URL.createObjectURL(file);

          const info = document.createElement('div');
          info.className = 'tc-image-info';
          info.innerHTML = `<span class="tc-image-name">${file.name.length > 20 ? file.name.slice(0, 17) + '...' : file.name}</span><span class="tc-image-size">${(file.size / 1024).toFixed(0)}KB</span>`;

          const removeBtn = document.createElement('button');
          removeBtn.className = 'tc-image-remove';
          removeBtn.type = 'button';
          removeBtn.textContent = '\u2715';
          removeBtn.addEventListener('click', () => {
            attachedFile = null;
            previewArea.style.display = 'none';
            previewArea.innerHTML = '';
          });

          previewArea.appendChild(thumb);
          previewArea.appendChild(info);
          previewArea.appendChild(removeBtn);
        }

        function handleFiles(files: FileList | null): void {
          if (!files || files.length === 0) return;
          const file = files[0];
          const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
          if (!allowed.includes(file.type)) return;
          if (file.size > 5 * 1024 * 1024) return; // 5MB max
          showPreview(file);
        }

        // Drag and drop
        textareaWrap.addEventListener('dragenter', (e) => {
          e.preventDefault();
          dropOverlay.style.display = 'flex';
        });
        textareaWrap.addEventListener('dragover', (e) => {
          e.preventDefault();
        });
        textareaWrap.addEventListener('dragleave', (e) => {
          e.preventDefault();
          if (!textareaWrap.contains(e.relatedTarget as Node)) {
            dropOverlay.style.display = 'none';
          }
        });
        textareaWrap.addEventListener('drop', (e) => {
          e.preventDefault();
          dropOverlay.style.display = 'none';
          handleFiles(e.dataTransfer?.files || null);
        });

        // Paste image
        textarea.addEventListener('paste', (e) => {
          const items = e.clipboardData?.items;
          if (!items) return;
          for (let i = 0; i < items.length; i++) {
            const item = items[i];
            if (item.type.startsWith('image/')) {
              const file = item.getAsFile();
              if (file) {
                const dt = new DataTransfer();
                dt.items.add(file);
                handleFiles(dt.files);
                break;
              }
            }
          }
        });

        // Attach button + Submit row
        const actionRow = document.createElement('div');
        actionRow.className = 'tc-action-row';

        const attachBtn = document.createElement('button');
        attachBtn.className = 'tc-attach-btn';
        attachBtn.type = 'button';
        attachBtn.title = 'Attach screenshot';
        attachBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M14 10v2.667A1.334 1.334 0 0112.667 14H3.333A1.334 1.334 0 012 12.667V10M11.333 5.333L8 2M8 2L4.667 5.333M8 2v8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = 'image/png,image/jpeg,image/webp,image/gif';
        fileInput.style.display = 'none';
        fileInput.addEventListener('change', () => handleFiles(fileInput.files));
        attachBtn.addEventListener('click', () => fileInput.click());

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
            imageFile: attachedFile || undefined,
          });
        });

        actionRow.appendChild(attachBtn);
        actionRow.appendChild(fileInput);
        actionRow.appendChild(submitBtn);
        tabContent.appendChild(actionRow);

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
