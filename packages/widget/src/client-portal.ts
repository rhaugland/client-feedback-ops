import type { TwoCentsConfig } from './config';

interface ChangelogItem {
  id: string;
  category: string | null;
  text: string;
  date: string;
}

interface Ticket {
  id: string;
  status: string;
  category: string | null;
  text: string;
  date: string;
  queuePosition: number | null;
  replies: { body: string; author: string; date: string }[];
}

interface OnboardingProgress {
  total: number;
  completed: number;
  stages: { question: string; completed: boolean }[];
}

interface ClientData {
  changelog: ChangelogItem[];
  tickets: Ticket[];
  onboarding: OnboardingProgress | null;
}

const categoryLabels: Record<string, { emoji: string; label: string }> = {
  bug: { emoji: '\u{1F41B}', label: 'Bug Fix' },
  ux_issue: { emoji: '\u{1F3A8}', label: 'UX Improvement' },
  feature_request: { emoji: '\u2728', label: 'New Feature' },
  question: { emoji: '\u{1F4DD}', label: 'Update' },
};

const statusLabels: Record<string, { emoji: string; label: string; color: string }> = {
  open: { emoji: '\u{1F7E1}', label: 'Open', color: '#B8860B' },
  in_progress: { emoji: '\u{1F535}', label: 'In Progress', color: '#4338CA' },
  resolved: { emoji: '\u{2705}', label: 'Resolved', color: '#1A7F6D' },
};

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export async function fetchClientData(config: TwoCentsConfig): Promise<ClientData | null> {
  const email = localStorage.getItem(`tc_client_email_${config.key}`) || '';
  const sessionId = localStorage.getItem(`tc_onboard_${config.key}`) || '';

  const params = new URLSearchParams({ key: config.key });
  if (email) params.set('email', email);
  if (sessionId) params.set('sessionId', sessionId);

  try {
    const res = await fetch(`${config.apiUrl}/api/v1/client?${params}`);
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export function renderClientPortal(
  container: HTMLElement,
  config: TwoCentsConfig,
  onBack: () => void,
): void {
  container.innerHTML = '';

  const backBtn = document.createElement('button');
  backBtn.className = 'tc-back-btn';
  backBtn.type = 'button';
  backBtn.textContent = '\u2190 Back';
  backBtn.addEventListener('click', onBack);
  container.appendChild(backBtn);

  const heading = document.createElement('div');
  heading.className = 'tc-heading';
  heading.textContent = 'Your Dashboard';
  container.appendChild(heading);

  const sub = document.createElement('div');
  sub.style.cssText = 'text-align:center;font-size:11px;color:#888;margin-bottom:12px;';
  sub.textContent = 'See what we\'ve been working on';
  container.appendChild(sub);

  // Email input for support lookup
  const storedEmail = localStorage.getItem(`tc_client_email_${config.key}`) || '';

  const loadingMsg = document.createElement('div');
  loadingMsg.style.cssText = 'text-align:center;font-size:13px;color:#888;padding:16px 0;';
  loadingMsg.textContent = 'Loading...';
  container.appendChild(loadingMsg);

  fetchClientData(config).then((data) => {
    loadingMsg.remove();
    if (!data) {
      const err = document.createElement('div');
      err.style.cssText = 'text-align:center;font-size:13px;color:#888;padding:16px 0;';
      err.textContent = 'Could not load data.';
      container.appendChild(err);
      return;
    }

    renderContent(container, config, data, storedEmail);
  });
}

function renderContent(
  container: HTMLElement,
  config: TwoCentsConfig,
  data: ClientData,
  currentEmail: string,
): void {
  // Email section for support ticket lookup
  const emailSection = document.createElement('div');
  emailSection.style.cssText = 'margin-bottom:14px;';

  const emailRow = document.createElement('div');
  emailRow.style.cssText = 'display:flex;gap:6px;';

  const emailInput = document.createElement('input');
  emailInput.type = 'email';
  emailInput.placeholder = 'your@email.com';
  emailInput.value = currentEmail;
  emailInput.style.cssText = 'flex:1;font-size:12px;padding:6px 10px;border:1px solid #ddd;border-radius:6px;outline:none;font-family:inherit;';

  const emailBtn = document.createElement('button');
  emailBtn.type = 'button';
  emailBtn.textContent = 'Look up';
  emailBtn.style.cssText = `font-size:11px;padding:6px 12px;border:none;border-radius:6px;background:${config.theme.accentColor};color:#fff;cursor:pointer;font-family:inherit;font-weight:500;`;
  emailBtn.addEventListener('click', () => {
    const val = emailInput.value.trim();
    if (val && val.includes('@')) {
      localStorage.setItem(`tc_client_email_${config.key}`, val);
      // Re-render with new email
      const parent = container.parentElement!;
      renderClientPortal(parent, config, () => {});
    }
  });

  emailRow.appendChild(emailInput);
  emailRow.appendChild(emailBtn);
  emailSection.appendChild(emailRow);

  const emailHint = document.createElement('div');
  emailHint.style.cssText = 'font-size:10px;color:#aaa;margin-top:4px;';
  emailHint.textContent = 'Enter your email to see your support tickets';
  emailSection.appendChild(emailHint);

  container.appendChild(emailSection);

  // Tabs
  const tabs = document.createElement('div');
  tabs.style.cssText = 'display:flex;gap:0;border-bottom:1px solid #eee;margin-bottom:12px;';

  type PortalTab = 'updates' | 'tickets' | 'progress';
  let activeTab: PortalTab = 'updates';

  const tabContent = document.createElement('div');

  const tabItems: { key: PortalTab; label: string; count: number }[] = [
    { key: 'updates', label: '\u{2728} Updates', count: data.changelog.length },
    { key: 'tickets', label: '\u{1F3AB} Tickets', count: data.tickets.length },
  ];
  if (data.onboarding) {
    tabItems.push({
      key: 'progress',
      label: '\u{1F680} Setup',
      count: data.onboarding.completed,
    });
  }

  function renderTab(key: PortalTab) {
    activeTab = key;
    // Update tab styles
    tabs.querySelectorAll('button').forEach((btn) => {
      const isActive = btn.getAttribute('data-tab') === key;
      btn.style.color = isActive ? config.theme.accentColor : '#888';
      btn.style.borderBottom = isActive ? `2px solid ${config.theme.accentColor}` : '2px solid transparent';
      btn.style.fontWeight = isActive ? '600' : '400';
    });
    // Render content
    tabContent.innerHTML = '';
    if (key === 'updates') renderUpdates(tabContent, data.changelog, config);
    if (key === 'tickets') renderTickets(tabContent, data.tickets, config);
    if (key === 'progress' && data.onboarding) renderProgress(tabContent, data.onboarding, config);
  }

  tabItems.forEach((t) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('data-tab', t.key);
    btn.style.cssText = 'flex:1;padding:8px 4px;font-size:11px;border:none;background:none;cursor:pointer;font-family:inherit;margin-bottom:-1px;transition:all 0.15s;';
    btn.textContent = `${t.label} (${t.count})`;
    btn.addEventListener('click', () => renderTab(t.key));
    tabs.appendChild(btn);
  });

  container.appendChild(tabs);
  container.appendChild(tabContent);

  renderTab('updates');
}

function renderUpdates(container: HTMLElement, changelog: ChangelogItem[], config: TwoCentsConfig): void {
  if (changelog.length === 0) {
    container.innerHTML = '<div style="text-align:center;padding:20px 0;font-size:13px;color:#888;">No updates yet. Check back soon!</div>';
    return;
  }

  changelog.forEach((item) => {
    const row = document.createElement('div');
    row.style.cssText = 'padding:10px;border-radius:8px;background:#f8f8f6;margin-bottom:8px;';

    const cat = categoryLabels[item.category || ''] || { emoji: '\u{1F4DD}', label: 'Update' };

    const header = document.createElement('div');
    header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;';
    header.innerHTML = `
      <span style="font-size:11px;font-weight:600;color:${config.theme.accentColor};">
        ${cat.emoji} ${cat.label}
      </span>
      <span style="font-size:10px;color:#aaa;">${timeAgo(item.date)}</span>
    `;

    const text = document.createElement('div');
    text.style.cssText = 'font-size:12px;line-height:1.5;color:#333;';
    text.textContent = item.text.length > 120 ? item.text.slice(0, 120) + '...' : item.text;

    row.appendChild(header);
    row.appendChild(text);
    container.appendChild(row);
  });
}

function renderTickets(container: HTMLElement, tickets: Ticket[], config: TwoCentsConfig): void {
  if (tickets.length === 0) {
    container.innerHTML = '<div style="text-align:center;padding:20px 0;font-size:13px;color:#888;">No tickets found. Enter your email above to look up your support requests.</div>';
    return;
  }

  tickets.forEach((ticket) => {
    const row = document.createElement('div');
    row.style.cssText = 'padding:10px;border-radius:8px;border:1px solid #eee;margin-bottom:8px;';

    const st = statusLabels[ticket.status] || statusLabels.open;

    const header = document.createElement('div');
    header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;';
    header.innerHTML = `
      <span style="font-size:11px;font-weight:600;color:${st.color};">
        ${st.emoji} ${st.label}
      </span>
      <span style="font-size:10px;color:#aaa;">${timeAgo(ticket.date)}</span>
    `;

    const text = document.createElement('div');
    text.style.cssText = 'font-size:12px;line-height:1.5;color:#333;margin-bottom:6px;';
    text.textContent = ticket.text.length > 100 ? ticket.text.slice(0, 100) + '...' : ticket.text;

    row.appendChild(header);
    row.appendChild(text);

    // Queue position for open tickets
    if (ticket.queuePosition && ticket.status !== 'resolved') {
      const queue = document.createElement('div');
      queue.style.cssText = `font-size:11px;padding:4px 8px;border-radius:6px;background:#FEF3E2;color:#B8860B;display:inline-block;margin-bottom:6px;`;
      queue.textContent = `#${ticket.queuePosition} in queue`;
      row.appendChild(queue);
    }

    // Recent replies
    if (ticket.replies.length > 0) {
      const repliesDiv = document.createElement('div');
      repliesDiv.style.cssText = 'border-top:1px solid #eee;padding-top:6px;margin-top:4px;';

      const repliesLabel = document.createElement('div');
      repliesLabel.style.cssText = 'font-size:10px;font-weight:600;color:#888;margin-bottom:4px;text-transform:uppercase;letter-spacing:0.5px;';
      repliesLabel.textContent = 'Team Reply';
      repliesDiv.appendChild(repliesLabel);

      ticket.replies.slice(0, 2).forEach((reply) => {
        const replyRow = document.createElement('div');
        replyRow.style.cssText = 'font-size:11px;line-height:1.5;color:#555;padding:4px 0;';
        replyRow.innerHTML = `<strong>${reply.author}</strong>: ${reply.body.length > 80 ? reply.body.slice(0, 80) + '...' : reply.body}`;
        repliesDiv.appendChild(replyRow);
      });

      row.appendChild(repliesDiv);
    }

    container.appendChild(row);
  });
}

function renderProgress(container: HTMLElement, progress: OnboardingProgress, config: TwoCentsConfig): void {
  const pct = Math.round((progress.completed / progress.total) * 100);

  // Progress bar
  const barOuter = document.createElement('div');
  barOuter.style.cssText = 'height:8px;border-radius:4px;background:#eee;margin-bottom:8px;overflow:hidden;';
  const barInner = document.createElement('div');
  barInner.style.cssText = `height:100%;border-radius:4px;background:${config.theme.accentColor};width:${pct}%;transition:width 0.3s;`;
  barOuter.appendChild(barInner);
  container.appendChild(barOuter);

  const summary = document.createElement('div');
  summary.style.cssText = 'text-align:center;font-size:12px;margin-bottom:12px;';
  summary.innerHTML = pct === 100
    ? `<span style="color:${config.theme.accentColor};font-weight:600;">\u2705 All done!</span>`
    : `<span style="font-weight:600;">${progress.completed}/${progress.total}</span> <span style="color:#888;">steps completed (${pct}%)</span>`;
  container.appendChild(summary);

  // Step list
  progress.stages.forEach((stage, i) => {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;margin-bottom:4px;background:#f8f8f6;';

    const check = document.createElement('span');
    check.style.cssText = `font-size:14px;flex-shrink:0;`;
    check.textContent = stage.completed ? '\u2705' : '\u{25CB}';

    const label = document.createElement('span');
    label.style.cssText = `font-size:12px;${stage.completed ? 'color:#888;text-decoration:line-through;' : 'color:#333;'}`;
    label.textContent = stage.question;

    row.appendChild(check);
    row.appendChild(label);
    container.appendChild(row);
  });
}
