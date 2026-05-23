'use client';

import { useState, useEffect, useCallback } from 'react';

interface Project {
  id: string;
  name: string;
}

interface ConnectivityStatus {
  widget: {
    connected: boolean;
    apiKeyPublic: string;
    apiKeySecret: string;
    widgetShape: string;
    widgetColors: { accent: string; bg: string; text: string };
    widgetModes: { feedback: boolean; support: boolean; onboarding?: boolean; client?: boolean };
    logoUrl: string | null;
  };
  costs: {
    connected: boolean;
    apiKeySecret: string;
    entryCount: number;
  };
  slack: {
    connected: boolean;
    webhookUrl: string;
  };
  gmail: {
    connected: boolean;
    email: string | null;
    lastSyncAt: string | null;
  };
  outlook: {
    connected: boolean;
    email: string | null;
    lastSyncAt: string | null;
  };
  polls: {
    connected: boolean;
    count: number;
  };
  forms: {
    connected: boolean;
    count: number;
  };
}

type CardKey = 'widget' | 'costs' | 'slack' | 'gmail' | 'outlook' | 'polls' | 'forms';

const CARD_ICONS: Record<CardKey, React.ReactNode> = {
  widget: <svg width="20" height="20" viewBox="0 0 16 16" fill="none"><path d="M8 1.5v3M12.5 3.5l-2 2M3.5 3.5l2 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /><rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.3" /><path d="M6 10h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
  costs: <svg width="20" height="20" viewBox="0 0 16 16" fill="none"><path d="M8 1v14M5.5 3.5C5.5 3.5 6.5 2.5 8 2.5s3 1 3 2.25S9.5 7 8 7s-3 .75-3 2.25S6.5 13.5 8 13.5s2.5-1 2.5-1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  slack: <svg width="20" height="20" viewBox="0 0 16 16" fill="none"><path d="M3.5 10a1.5 1.5 0 113 0v3.5a1.5 1.5 0 11-3 0V10zM10 3.5a1.5 1.5 0 110 3H6.5a1.5 1.5 0 110-3H10zM13.5 10a1.5 1.5 0 110 3H10a1.5 1.5 0 110-3h3.5zM6 2.5a1.5 1.5 0 113 0V6a1.5 1.5 0 11-3 0V2.5z" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  gmail: <svg width="20" height="20" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="3.5" width="13" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.3" /><path d="M1.5 5.5l6.5 4 6.5-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  outlook: <svg width="20" height="20" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="3.5" width="13" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.3" /><path d="M1.5 5.5l6.5 4 6.5-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /><circle cx="12" cy="11" r="2" stroke="currentColor" strokeWidth="1" /></svg>,
  polls: <svg width="20" height="20" viewBox="0 0 16 16" fill="none"><rect x="2" y="3" width="3" height="10" rx="1" stroke="currentColor" strokeWidth="1.3" /><rect x="6.5" y="6" width="3" height="7" rx="1" stroke="currentColor" strokeWidth="1.3" /><rect x="11" y="1" width="3" height="12" rx="1" stroke="currentColor" strokeWidth="1.3" /></svg>,
  forms: <svg width="20" height="20" viewBox="0 0 16 16" fill="none"><rect x="2" y="1.5" width="12" height="13" rx="2" stroke="currentColor" strokeWidth="1.3" /><path d="M5 5h6M5 8h6M5 11h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
};

const CARDS: { key: CardKey; label: string; description: string }[] = [
  { key: 'widget', label: 'Widget', description: 'Feedback & support widget for your website' },
  { key: 'costs', label: 'Cost Analysis', description: 'Track AI, API, and hosting costs' },
  { key: 'slack', label: 'Slack', description: 'Get notified when feedback arrives' },
  { key: 'gmail', label: 'Gmail', description: 'Sync emails into your inbox' },
  { key: 'outlook', label: 'Microsoft 365', description: 'Sync Outlook emails into your inbox' },
  { key: 'polls', label: 'Polls', description: 'Create and manage polls for your users' },
  { key: 'forms', label: 'Forms', description: 'Collect structured feedback with custom forms' },
];

export function ConnectivityPortal({
  projects,
  appUrl,
}: {
  projects: Project[];
  appUrl: string;
}) {
  const [selectedProjectId, setSelectedProjectId] = useState<string>(projects[0]?.id || '');
  const [status, setStatus] = useState<ConnectivityStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandedCard, setExpandedCard] = useState<CardKey | null>(null);

  // Slack inline state
  const [slackWebhook, setSlackWebhook] = useState('');
  const [slackSaving, setSlackSaving] = useState(false);
  const [slackTesting, setSlackTesting] = useState(false);
  const [slackMessage, setSlackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Widget inline state
  const [widgetShape, setWidgetShape] = useState('pill');
  const [widgetColors, setWidgetColors] = useState({ accent: '#9B7ED8', bg: '#ffffff', text: '#1a1a1a' });
  const [widgetModes, setWidgetModes] = useState({ feedback: true, support: true, onboarding: false, client: false });
  const [widgetSaving, setWidgetSaving] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Sync state for email providers
  const [syncing, setSyncing] = useState<string | null>(null);
  const [syncResult, setSyncResult] = useState<string | null>(null);

  const fetchStatus = useCallback(async (projectId: string) => {
    if (!projectId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/connectivity/status?projectId=${projectId}`);
      if (res.ok) {
        const data: ConnectivityStatus = await res.json();
        setStatus(data);
        setSlackWebhook(data.slack.webhookUrl);
        setWidgetShape(data.widget.widgetShape || 'pill');
        setWidgetColors(data.widget.widgetColors || { accent: '#9B7ED8', bg: '#ffffff', text: '#1a1a1a' });
        const m = data.widget.widgetModes;
        setWidgetModes({ feedback: m.feedback, support: m.support, onboarding: m.onboarding ?? false, client: m.client ?? false });
      }
    } catch {
      setStatus(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedProjectId) fetchStatus(selectedProjectId);
  }, [selectedProjectId, fetchStatus]);

  function copyCode(text: string, field: string) {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  }

  function toggleCard(key: CardKey) {
    setExpandedCard(expandedCard === key ? null : key);
    setSlackMessage(null);
    setSyncResult(null);
  }

  function isConnected(key: CardKey): boolean {
    if (!status) return false;
    return status[key].connected;
  }

  // ── Slack actions ──
  async function saveSlack() {
    setSlackSaving(true);
    setSlackMessage(null);
    try {
      const res = await fetch('/api/v1/projects/slack', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: selectedProjectId, slackWebhookUrl: slackWebhook }),
      });
      if (res.ok) {
        setSlackMessage({ type: 'success', text: slackWebhook ? 'Webhook saved' : 'Webhook removed' });
        fetchStatus(selectedProjectId);
      } else {
        const data = await res.json();
        setSlackMessage({ type: 'error', text: data.error || 'Failed to save' });
      }
    } catch {
      setSlackMessage({ type: 'error', text: 'Network error' });
    } finally {
      setSlackSaving(false);
    }
  }

  async function testSlack() {
    setSlackTesting(true);
    setSlackMessage(null);
    try {
      const res = await fetch('/api/v1/projects/slack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: selectedProjectId }),
      });
      if (res.ok) {
        setSlackMessage({ type: 'success', text: 'Test message sent — check your Slack channel!' });
      } else {
        const data = await res.json();
        setSlackMessage({ type: 'error', text: data.error || 'Test failed' });
      }
    } catch {
      setSlackMessage({ type: 'error', text: 'Network error' });
    } finally {
      setSlackTesting(false);
    }
  }

  // ── Widget actions ──
  async function saveWidget() {
    setWidgetSaving(true);
    try {
      await fetch('/api/v1/projects/widget', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ widgetShape, widgetColors, widgetModes }),
      });
      fetchStatus(selectedProjectId);
    } finally {
      setWidgetSaving(false);
    }
  }

  // ── Email actions ──
  async function handleSync(provider: 'gmail' | 'outlook') {
    setSyncing(provider);
    setSyncResult(null);
    try {
      const res = await fetch(`/api/v1/${provider}/sync`, { method: 'POST' });
      const data = await res.json();
      const total = data.synced?.reduce((s: number, r: any) => s + r.processed, 0) || 0;
      setSyncResult(`Synced ${total} new message${total !== 1 ? 's' : ''}`);
      fetchStatus(selectedProjectId);
    } catch {
      setSyncResult('Sync failed. Please try again.');
    } finally {
      setSyncing(null);
    }
  }

  async function handleDisconnect(provider: 'gmail' | 'outlook') {
    if (!confirm(`Disconnect ${provider === 'gmail' ? 'Gmail' : 'Microsoft 365'}? Your synced emails will remain but no new emails will sync.`)) return;
    await fetch(`/api/v1/${provider}/disconnect`, { method: 'POST' });
    fetchStatus(selectedProjectId);
  }

  const snippetCode = status
    ? `<script type="module" src="${appUrl}/v1/widget.js" data-key="${status.widget.apiKeyPublic}"></script>`
    : '';

  if (projects.length === 0) {
    return (
      <div className="card p-12 text-center">
        <div className="mb-4" style={{ color: 'var(--text-muted)' }}>
          <svg width="48" height="48" viewBox="0 0 16 16" fill="none"><rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.3" /><path d="M2 6h12M6 6v8" stroke="currentColor" strokeWidth="1.3" /></svg>
        </div>
        <h2 className="text-xl font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>No projects yet</h2>
        <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
          Create a project to start connecting your integrations.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      {/* Project selector */}
      <div className="mb-6">
        <label className="text-xs font-semibold uppercase tracking-wider block mb-2" style={{ color: 'var(--text-muted)' }}>
          Project
        </label>
        <select
          value={selectedProjectId}
          onChange={(e) => {
            setSelectedProjectId(e.target.value);
            setExpandedCard(null);
          }}
          className="px-4 py-2.5 rounded-xl text-sm font-medium w-full max-w-xs"
          style={{
            border: '1px solid var(--border)',
            background: 'var(--card-bg, #fff)',
            outline: 'none',
            fontFamily: 'inherit',
            color: 'var(--text)',
          }}
        >
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="flex items-center gap-2 py-8">
          <div className="w-4 h-4 border-2 border-[#9B7ED8] border-t-transparent rounded-full animate-spin" />
          <span className="text-sm" style={{ color: 'var(--text-muted)' }}>Loading integrations...</span>
        </div>
      )}

      {/* Product card grid */}
      {!loading && status && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {CARDS.map((card) => {
            const connected = isConnected(card.key);
            const expanded = expandedCard === card.key;

            return (
              <div
                key={card.key}
                className={`rounded-xl transition-all ${expanded ? 'md:col-span-2 lg:col-span-3' : ''}`}
                style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border, #E5E1DB)' }}
              >
                {/* Card header — always visible */}
                <button
                  onClick={() => toggleCard(card.key)}
                  className="w-full p-5 flex items-center gap-4 text-left"
                  style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  <span style={{ color: 'var(--text-muted)' }}>{CARD_ICONS[card.key]}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold" style={{ color: '#6B6560' }}>{card.label}</h3>
                      <span
                        className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                        style={{
                          background: connected ? '#DCFCE7' : '#F3F4F6',
                          color: connected ? '#166534' : '#6B7280',
                        }}
                      >
                        {connected ? 'Connected' : 'Not Connected'}
                      </span>
                    </div>
                    <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted, #9B9690)' }}>{card.description}</p>
                  </div>
                  <svg
                    width="12" height="12" viewBox="0 0 12 12" fill="none"
                    style={{ transform: expanded ? 'rotate(90deg)' : '', transition: 'transform 0.15s', flexShrink: 0 }}
                  >
                    <path d="M4 2l4 4-4 4" stroke="var(--text-muted, #9B9690)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>

                {/* Expanded content */}
                {expanded && (
                  <div className="px-5 pb-5" style={{ borderTop: '1px solid var(--border, #E5E1DB)' }}>
                    <div className="pt-4">

                      {/* ── Widget expanded ── */}
                      {card.key === 'widget' && (
                        <div className="flex flex-col gap-4">
                          <div>
                            <label className="text-xs font-semibold block mb-2" style={{ color: 'var(--text-muted)' }}>Embed Code</label>
                            <div className="relative">
                              <pre className="text-[11px] p-3 rounded-lg overflow-x-auto" style={{ background: 'var(--bg, #FAF8F5)', border: '1px solid var(--border)', fontFamily: 'monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                                {snippetCode}
                              </pre>
                              <button
                                onClick={() => copyCode(snippetCode, 'embed')}
                                className="absolute top-2 right-2 text-[10px] font-medium px-2 py-1 rounded-lg"
                                style={{ background: copiedField === 'embed' ? '#F0EBFF' : '#fff', border: '1px solid var(--border)', cursor: 'pointer', color: copiedField === 'embed' ? '#9B7ED8' : 'var(--text-muted)' }}
                              >
                                {copiedField === 'embed' ? 'Copied!' : 'Copy'}
                              </button>
                            </div>
                          </div>

                          <div>
                            <label className="text-xs font-semibold block mb-2" style={{ color: 'var(--text-muted)' }}>Shape</label>
                            <div className="flex gap-2">
                              {(['pill', 'coin', 'square'] as const).map((s) => (
                                <button
                                  key={s}
                                  onClick={() => setWidgetShape(s)}
                                  className="text-[11px] font-medium px-3 py-1.5 rounded-lg"
                                  style={{
                                    border: 'none',
                                    background: widgetShape === s ? '#9B7ED8' : 'var(--bg, #FAF8F5)',
                                    color: widgetShape === s ? '#fff' : 'var(--text-muted)',
                                    cursor: 'pointer',
                                    boxShadow: widgetShape === s ? 'none' : 'inset 0 0 0 1px var(--border)',
                                  }}
                                >
                                  {s.charAt(0).toUpperCase() + s.slice(1)}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="flex flex-col gap-2">
                            <label className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Colors</label>
                            {[
                              { label: 'Accent', key: 'accent' as const },
                              { label: 'Background', key: 'bg' as const },
                              { label: 'Text', key: 'text' as const },
                            ].map((c) => (
                              <div key={c.key} className="flex items-center gap-3">
                                <span className="text-[11px] w-20" style={{ color: 'var(--text-muted)' }}>{c.label}</span>
                                <input
                                  type="color"
                                  value={widgetColors[c.key]}
                                  onChange={(e) => setWidgetColors((prev) => ({ ...prev, [c.key]: e.target.value }))}
                                  className="w-7 h-7 rounded cursor-pointer border-0 p-0"
                                />
                                <input
                                  type="text"
                                  value={widgetColors[c.key]}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    if (/^#[0-9a-fA-F]{0,6}$/.test(v)) setWidgetColors((prev) => ({ ...prev, [c.key]: v }));
                                  }}
                                  className="text-[11px] font-mono px-2 py-1 rounded"
                                  style={{ background: 'var(--bg)', border: '1px solid var(--border)', width: 80 }}
                                />
                              </div>
                            ))}
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Modes</label>
                            {[
                              { key: 'feedback' as const, label: 'Feedback' },
                              { key: 'support' as const, label: 'Support' },
                            ].map((m) => (
                              <label key={m.key} className="flex items-center gap-2 text-[12px] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={(widgetModes as any)[m.key] ?? true}
                                  onChange={(e) => setWidgetModes((prev) => ({ ...prev, [m.key]: e.target.checked }))}
                                />
                                {m.label}
                              </label>
                            ))}
                          </div>

                          <button
                            onClick={saveWidget}
                            disabled={widgetSaving}
                            className="self-start px-4 py-2 rounded-lg text-sm font-medium text-white"
                            style={{ background: '#9B7ED8', border: 'none', cursor: 'pointer', opacity: widgetSaving ? 0.6 : 1 }}
                          >
                            {widgetSaving ? 'Saving...' : 'Save'}
                          </button>
                        </div>
                      )}

                      {/* ── Cost Analysis expanded ── */}
                      {card.key === 'costs' && (
                        <div className="flex flex-col gap-4">
                          <div>
                            <label className="text-xs font-semibold block mb-2" style={{ color: 'var(--text-muted)' }}>Secret API Key</label>
                            <div className="flex items-center gap-2">
                              <code className="text-[11px] px-3 py-2 rounded-lg flex-1" style={{ background: 'var(--bg, #FAF8F5)', border: '1px solid var(--border)', fontFamily: 'monospace' }}>
                                {status.costs.apiKeySecret.slice(0, 12)}...{status.costs.apiKeySecret.slice(-4)}
                              </code>
                              <button
                                onClick={() => copyCode(status.costs.apiKeySecret, 'cost-key')}
                                className="text-[10px] font-medium px-2.5 py-1.5 rounded-lg"
                                style={{ background: copiedField === 'cost-key' ? '#F0EBFF' : 'var(--bg)', border: '1px solid var(--border)', cursor: 'pointer', color: copiedField === 'cost-key' ? '#9B7ED8' : 'var(--text-muted)' }}
                              >
                                {copiedField === 'cost-key' ? 'Copied!' : 'Copy'}
                              </button>
                            </div>
                          </div>

                          <div>
                            <label className="text-xs font-semibold block mb-2" style={{ color: 'var(--text-muted)' }}>Quick Start</label>
                            <pre className="text-[11px] p-3 rounded-lg overflow-x-auto" style={{ background: 'var(--bg, #FAF8F5)', border: '1px solid var(--border)', fontFamily: 'monospace', whiteSpace: 'pre-wrap' }}>
{`import { TwoCents } from './two-cents-costs';
const tc = new TwoCents('${status.costs.apiKeySecret.slice(0, 8)}...');

// After AI calls:
tc.openai(response);
tc.anthropic(response);

// API & hosting:
tc.api('Stripe', '/api/charge', 0.03);
tc.hosting('Vercel', 20.00);`}
                            </pre>
                          </div>

                          {status.costs.entryCount > 0 && (
                            <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                              {status.costs.entryCount} cost {status.costs.entryCount === 1 ? 'entry' : 'entries'} logged.{' '}
                              <a href="/dashboard?view=costs" className="font-medium" style={{ color: '#9B7ED8' }}>View Costs Dashboard →</a>
                            </p>
                          )}
                        </div>
                      )}

                      {/* ── Slack expanded ── */}
                      {card.key === 'slack' && (
                        <div className="flex flex-col gap-3">
                          <div>
                            <label className="text-xs font-semibold block mb-2" style={{ color: 'var(--text-muted)' }}>Webhook URL</label>
                            <div className="flex gap-2">
                              <input
                                type="url"
                                value={slackWebhook}
                                onChange={(e) => setSlackWebhook(e.target.value)}
                                placeholder="https://hooks.slack.com/services/..."
                                className="flex-1 text-[12px] rounded-lg"
                                style={{ padding: '10px 12px', border: '1px solid var(--border)', background: 'var(--bg)', outline: 'none', fontFamily: 'ui-monospace, monospace' }}
                              />
                              <button
                                onClick={saveSlack}
                                disabled={slackSaving || slackWebhook === status.slack.webhookUrl}
                                className="px-4 py-2 rounded-lg text-[12px] font-medium text-white"
                                style={{ background: slackWebhook !== status.slack.webhookUrl ? '#9B7ED8' : '#ccc', border: 'none', cursor: slackWebhook !== status.slack.webhookUrl ? 'pointer' : 'default', opacity: slackSaving ? 0.5 : 1 }}
                              >
                                {slackSaving ? '...' : 'Save'}
                              </button>
                            </div>
                          </div>

                          {status.slack.connected && (
                            <button
                              onClick={testSlack}
                              disabled={slackTesting || slackWebhook !== status.slack.webhookUrl}
                              className="self-start text-[12px] font-medium px-3 py-1.5 rounded-lg"
                              style={{ background: 'var(--bg)', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-muted)', opacity: slackTesting ? 0.5 : 1 }}
                            >
                              {slackTesting ? 'Sending...' : 'Send test message'}
                            </button>
                          )}

                          {slackMessage && (
                            <div
                              className="text-[12px] font-medium px-3 py-2 rounded-lg"
                              style={{
                                background: slackMessage.type === 'success' ? '#DCFCE7' : '#FEE2E2',
                                color: slackMessage.type === 'success' ? '#166534' : '#991B1B',
                              }}
                            >
                              {slackMessage.text}
                            </div>
                          )}
                        </div>
                      )}

                      {/* ── Gmail expanded ── */}
                      {card.key === 'gmail' && (
                        <div>
                          {!status.gmail.connected ? (
                            <a
                              href="/api/v1/gmail/auth"
                              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium no-underline"
                              style={{ background: '#9B7ED8', color: '#fff' }}
                            >
                              Connect Gmail
                            </a>
                          ) : (
                            <div className="flex flex-col gap-3">
                              <div>
                                <p className="text-sm font-medium">{status.gmail.email}</p>
                                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                                  {status.gmail.lastSyncAt
                                    ? `Last synced ${new Date(status.gmail.lastSyncAt).toLocaleString()}`
                                    : 'Never synced'}
                                </p>
                              </div>
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleSync('gmail')}
                                  disabled={syncing === 'gmail'}
                                  className="px-3 py-1.5 rounded-lg text-[12px] font-medium"
                                  style={{ background: 'var(--bg)', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-muted)', opacity: syncing === 'gmail' ? 0.5 : 1 }}
                                >
                                  {syncing === 'gmail' ? 'Syncing...' : 'Sync now'}
                                </button>
                                <button
                                  onClick={() => handleDisconnect('gmail')}
                                  className="px-3 py-1.5 rounded-lg text-[12px] font-medium"
                                  style={{ background: '#FEE2E2', border: 'none', cursor: 'pointer', color: '#991B1B' }}
                                >
                                  Disconnect
                                </button>
                              </div>
                              {syncResult && syncing === null && (
                                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{syncResult}</p>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* ── Microsoft 365 expanded ── */}
                      {card.key === 'outlook' && (
                        <div>
                          {!status.outlook.connected ? (
                            <a
                              href="/api/v1/outlook/auth"
                              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium no-underline"
                              style={{ background: '#9B7ED8', color: '#fff' }}
                            >
                              Connect Microsoft 365
                            </a>
                          ) : (
                            <div className="flex flex-col gap-3">
                              <div>
                                <p className="text-sm font-medium">{status.outlook.email}</p>
                                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                                  {status.outlook.lastSyncAt
                                    ? `Last synced ${new Date(status.outlook.lastSyncAt).toLocaleString()}`
                                    : 'Never synced'}
                                </p>
                              </div>
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleSync('outlook')}
                                  disabled={syncing === 'outlook'}
                                  className="px-3 py-1.5 rounded-lg text-[12px] font-medium"
                                  style={{ background: 'var(--bg)', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-muted)', opacity: syncing === 'outlook' ? 0.5 : 1 }}
                                >
                                  {syncing === 'outlook' ? 'Syncing...' : 'Sync now'}
                                </button>
                                <button
                                  onClick={() => handleDisconnect('outlook')}
                                  className="px-3 py-1.5 rounded-lg text-[12px] font-medium"
                                  style={{ background: '#FEE2E2', border: 'none', cursor: 'pointer', color: '#991B1B' }}
                                >
                                  Disconnect
                                </button>
                              </div>
                              {syncResult && syncing === null && (
                                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{syncResult}</p>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* ── Polls expanded ── */}
                      {card.key === 'polls' && (
                        <div className="flex flex-col gap-3">
                          <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                            {status.polls.count > 0
                              ? `${status.polls.count} poll${status.polls.count === 1 ? '' : 's'} created for this project.`
                              : 'No polls yet for this project.'}
                          </p>
                          <a
                            href="/dashboard/polls"
                            className="inline-flex items-center gap-2 self-start px-4 py-2 rounded-lg text-sm font-medium no-underline"
                            style={{ background: 'var(--accent)', color: '#fff' }}
                          >
                            {status.polls.count > 0 ? 'Manage Polls' : 'Create a Poll'}
                          </a>
                        </div>
                      )}

                      {/* ── Forms expanded ── */}
                      {card.key === 'forms' && (
                        <div className="flex flex-col gap-3">
                          <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                            {status.forms.count > 0
                              ? `${status.forms.count} form${status.forms.count === 1 ? '' : 's'} created for this project.`
                              : 'No forms yet for this project.'}
                          </p>
                          <a
                            href="/dashboard/forms"
                            className="inline-flex items-center gap-2 self-start px-4 py-2 rounded-lg text-sm font-medium no-underline"
                            style={{ background: 'var(--accent)', color: '#fff' }}
                          >
                            {status.forms.count > 0 ? 'Manage Forms' : 'Create a Form'}
                          </a>
                        </div>
                      )}

                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
