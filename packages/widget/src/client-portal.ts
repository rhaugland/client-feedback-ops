import type { IsotropicConfig } from './config';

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

// Friendly labels — no dev jargon
const categoryLabels: Record<string, { emoji: string; label: string }> = {
  bug: { emoji: '\u{1F527}', label: 'We fixed something' },
  ux_issue: { emoji: '\u{2728}', label: 'We made it better' },
  feature_request: { emoji: '\u{1F381}', label: 'Something new' },
  question: { emoji: '\u{1F4E3}', label: 'Quick update' },
};

const statusLabels: Record<string, { emoji: string; label: string; color: string; bg: string }> = {
  open: { emoji: '\u{1F4E9}', label: 'Received', color: '#B8860B', bg: '#FEF3E2' },
  in_progress: { emoji: '\u{1F528}', label: 'Working on it', color: '#4338CA', bg: '#E0E7FF' },
  resolved: { emoji: '\u{2705}', label: 'All done!', color: '#1A7F6D', bg: '#E8F5F2' },
};

function friendlyTime(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  return new Date(dateStr).toLocaleDateString();
}

export async function fetchClientData(config: IsotropicConfig): Promise<ClientData | null> {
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
  config: IsotropicConfig,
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
  heading.textContent = 'Hi there \u{1F44B}';
  container.appendChild(heading);

  const sub = document.createElement('div');
  sub.style.cssText = 'text-align:center;font-size:11px;color:#888;margin-bottom:12px;';
  sub.textContent = 'Here\'s what\'s happening with your requests';
  container.appendChild(sub);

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
      err.textContent = 'Something went wrong. Try again in a moment.';
      container.appendChild(err);
      return;
    }

    renderContent(container, config, data, storedEmail);
  });
}

function renderContent(
  container: HTMLElement,
  config: IsotropicConfig,
  data: ClientData,
  currentEmail: string,
): void {
  // Email lookup — friendly language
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
  emailBtn.textContent = 'Find my stuff';
  emailBtn.style.cssText = `font-size:11px;padding:6px 12px;border:none;border-radius:6px;background:${config.theme.accentColor};color:#fff;cursor:pointer;font-family:inherit;font-weight:500;`;
  emailBtn.addEventListener('click', () => {
    const val = emailInput.value.trim();
    if (val && val.includes('@')) {
      localStorage.setItem(`tc_client_email_${config.key}`, val);
      const parent = container.parentElement!;
      renderClientPortal(parent, config, () => {});
    }
  });

  emailRow.appendChild(emailInput);
  emailRow.appendChild(emailBtn);
  emailSection.appendChild(emailRow);

  const emailHint = document.createElement('div');
  emailHint.style.cssText = 'font-size:10px;color:#aaa;margin-top:4px;';
  emailHint.textContent = 'Pop in your email to check on your requests';
  emailSection.appendChild(emailHint);

  container.appendChild(emailSection);

  // Tabs — friendly names
  const tabs = document.createElement('div');
  tabs.style.cssText = 'display:flex;gap:0;border-bottom:1px solid #eee;margin-bottom:12px;';

  type PortalTab = 'updates' | 'tickets' | 'progress';
  let activeTab: PortalTab = 'updates';

  const tabContent = document.createElement('div');

  const tabItems: { key: PortalTab; label: string; count: number }[] = [
    { key: 'updates', label: "What's New", count: data.changelog.length },
    { key: 'tickets', label: 'Your Requests', count: data.tickets.length },
  ];
  if (data.onboarding) {
    tabItems.push({
      key: 'progress',
      label: 'Getting Started',
      count: data.onboarding.completed,
    });
  }

  function renderTab(key: PortalTab) {
    activeTab = key;
    tabs.querySelectorAll('button').forEach((btn) => {
      const isActive = btn.getAttribute('data-tab') === key;
      btn.style.color = isActive ? config.theme.accentColor : '#888';
      btn.style.borderBottom = isActive ? `2px solid ${config.theme.accentColor}` : '2px solid transparent';
      btn.style.fontWeight = isActive ? '600' : '400';
    });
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

function renderUpdates(container: HTMLElement, changelog: ChangelogItem[], config: IsotropicConfig): void {
  if (changelog.length === 0) {
    container.innerHTML = '<div style="text-align:center;padding:20px 0;font-size:13px;color:#888;">Nothing new yet — check back soon!</div>';
    return;
  }

  changelog.forEach((item) => {
    const row = document.createElement('div');
    row.style.cssText = 'padding:10px;border-radius:8px;background:#f8f8f6;margin-bottom:8px;';

    const cat = categoryLabels[item.category || ''] || { emoji: '\u{1F4E3}', label: 'Quick update' };

    const header = document.createElement('div');
    header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;';
    header.innerHTML = `
      <span style="font-size:11px;font-weight:600;color:${config.theme.accentColor};">
        ${cat.emoji} ${cat.label}
      </span>
      <span style="font-size:10px;color:#aaa;">${friendlyTime(item.date)}</span>
    `;

    const text = document.createElement('div');
    text.style.cssText = 'font-size:12px;line-height:1.5;color:#333;';
    text.textContent = item.text.length > 120 ? item.text.slice(0, 120) + '...' : item.text;

    row.appendChild(header);
    row.appendChild(text);
    container.appendChild(row);
  });
}

function renderTickets(container: HTMLElement, tickets: Ticket[], config: IsotropicConfig): void {
  if (tickets.length === 0) {
    container.innerHTML = '<div style="text-align:center;padding:20px 0;font-size:13px;color:#888;">No requests yet. Enter your email above to check on anything you\'ve sent us.</div>';
    return;
  }

  tickets.forEach((ticket) => {
    const row = document.createElement('div');
    row.style.cssText = 'padding:10px;border-radius:8px;border:1px solid #eee;margin-bottom:8px;';

    const st = statusLabels[ticket.status] || statusLabels.open;

    // Status pill
    const statusPill = document.createElement('div');
    statusPill.style.cssText = `display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:600;padding:3px 8px;border-radius:10px;background:${st.bg};color:${st.color};margin-bottom:6px;`;
    statusPill.textContent = `${st.emoji} ${st.label}`;
    row.appendChild(statusPill);

    // Timestamp
    const time = document.createElement('span');
    time.style.cssText = 'font-size:10px;color:#aaa;float:right;margin-top:4px;';
    time.textContent = friendlyTime(ticket.date);
    row.appendChild(time);

    // Their message
    const text = document.createElement('div');
    text.style.cssText = 'font-size:12px;line-height:1.5;color:#333;margin-bottom:6px;clear:both;';
    text.textContent = ticket.text.length > 100 ? ticket.text.slice(0, 100) + '...' : ticket.text;
    row.appendChild(text);

    // Queue position — friendly coffee-shop style
    if (ticket.queuePosition && ticket.status !== 'resolved') {
      const queue = document.createElement('div');
      queue.style.cssText = 'font-size:11px;padding:6px 10px;border-radius:8px;background:#FEF3E2;color:#B8860B;margin-bottom:6px;display:flex;align-items:center;gap:6px;';
      const posText = ticket.queuePosition === 1
        ? "\u{2615} You're up next!"
        : `\u{2615} You're #${ticket.queuePosition} in line`;
      queue.textContent = posText;
      row.appendChild(queue);
    }

    // Replies — feel like messages, not "team replies"
    if (ticket.replies.length > 0) {
      const repliesDiv = document.createElement('div');
      repliesDiv.style.cssText = 'border-top:1px solid #eee;padding-top:6px;margin-top:4px;';

      ticket.replies.slice(0, 2).forEach((reply) => {
        const replyRow = document.createElement('div');
        replyRow.style.cssText = 'font-size:11px;line-height:1.5;color:#555;padding:6px 8px;background:#f8f8f6;border-radius:8px;margin-top:4px;';

        const author = document.createElement('div');
        author.style.cssText = 'font-size:10px;font-weight:600;color:#888;margin-bottom:2px;';
        author.textContent = `${reply.author} replied \u{00B7} ${friendlyTime(reply.date)}`;
        replyRow.appendChild(author);

        const body = document.createElement('div');
        body.textContent = reply.body.length > 100 ? reply.body.slice(0, 100) + '...' : reply.body;
        replyRow.appendChild(body);

        repliesDiv.appendChild(replyRow);
      });

      row.appendChild(repliesDiv);
    }

    container.appendChild(row);
  });
}

function renderProgress(container: HTMLElement, progress: OnboardingProgress, config: IsotropicConfig): void {
  const pct = Math.round((progress.completed / progress.total) * 100);

  // Friendly intro
  const intro = document.createElement('div');
  intro.style.cssText = 'font-size:12px;color:#555;text-align:center;margin-bottom:10px;';
  if (pct === 100) {
    intro.textContent = "You're all set! Nothing left to do.";
  } else if (pct >= 50) {
    intro.textContent = "You're almost there! Just a few more steps.";
  } else {
    intro.textContent = "Let's get you set up — here's what's left:";
  }
  container.appendChild(intro);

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
    ? `<span style="color:${config.theme.accentColor};font-weight:600;">\u{1F389} All done!</span>`
    : `<span style="font-weight:600;">${progress.completed} of ${progress.total}</span> <span style="color:#888;">steps done</span>`;
  container.appendChild(summary);

  // Step list
  progress.stages.forEach((stage) => {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;margin-bottom:4px;background:#f8f8f6;';

    const check = document.createElement('span');
    check.style.cssText = 'font-size:14px;flex-shrink:0;';
    check.textContent = stage.completed ? '\u2705' : '\u{25CB}';

    const label = document.createElement('span');
    label.style.cssText = `font-size:12px;${stage.completed ? 'color:#888;text-decoration:line-through;' : 'color:#333;'}`;
    label.textContent = stage.question;

    row.appendChild(check);
    row.appendChild(label);
    container.appendChild(row);
  });
}
