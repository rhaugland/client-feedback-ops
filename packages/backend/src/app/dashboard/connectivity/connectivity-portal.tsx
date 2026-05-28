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
  monitor: {
    connected: boolean;
    enabled: boolean;
    errorCount: number;
  };
}

type CardKey = 'widget' | 'costs' | 'slack' | 'monitor';

const CARD_ICONS: Record<CardKey, React.ReactNode> = {
  widget: <svg width="20" height="20" viewBox="0 0 16 16" fill="none"><path d="M8 1.5v3M12.5 3.5l-2 2M3.5 3.5l2 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /><rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.3" /><path d="M6 10h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
  costs: <svg width="20" height="20" viewBox="0 0 16 16" fill="none"><path d="M8 1v14M5.5 3.5C5.5 3.5 6.5 2.5 8 2.5s3 1 3 2.25S9.5 7 8 7s-3 .75-3 2.25S6.5 13.5 8 13.5s2.5-1 2.5-1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  slack: <svg width="20" height="20" viewBox="0 0 16 16" fill="none"><path d="M3.5 10a1.5 1.5 0 113 0v3.5a1.5 1.5 0 11-3 0V10zM10 3.5a1.5 1.5 0 110 3H6.5a1.5 1.5 0 110-3H10zM13.5 10a1.5 1.5 0 110 3H10a1.5 1.5 0 110-3h3.5zM6 2.5a1.5 1.5 0 113 0V6a1.5 1.5 0 11-3 0V2.5z" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  monitor: <svg width="20" height="20" viewBox="0 0 16 16" fill="none"><path d="M8 1.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13z" stroke="currentColor" strokeWidth="1.3" /><path d="M8 4v4l2.5 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /><path d="M12.5 2.5l1 1M3.5 2.5l-1 1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
};

const CARDS: { key: CardKey; label: string; description: string }[] = [
  { key: 'widget', label: 'Widget', description: 'Feedback & support widget for your website' },
  { key: 'costs', label: 'Cost Analysis', description: 'Track AI, API, and hosting costs' },
  { key: 'slack', label: 'Slack', description: 'Get notified when feedback arrives' },
  { key: 'monitor', label: 'Site Monitor', description: 'Capture JS errors and failed requests from your site' },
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
  const [logoDragging, setLogoDragging] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  // Monitor inline state
  const [monitorEnabled, setMonitorEnabled] = useState(false);
  const [monitorSaving, setMonitorSaving] = useState(false);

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
        if (data.monitor) {
          setMonitorEnabled(data.monitor.enabled);
        }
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
        body: JSON.stringify({ projectId: selectedProjectId, widgetShape, widgetColors, widgetModes }),
      });
      fetchStatus(selectedProjectId);
    } finally {
      setWidgetSaving(false);
    }
  }

  function extractColorsFromImage(file: File) {
    const img = new Image();
    const url = URL.createObjectURL(file);
    setLogoPreview(url);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const size = 64;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, size, size);
      const data = ctx.getImageData(0, 0, size, size).data;

      // Bucket colors, skip near-white and near-black
      const buckets = new Map<string, number>();
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
        if (a < 128) continue; // skip transparent
        const lum = (r * 0.299 + g * 0.587 + b * 0.114);
        if (lum > 240 || lum < 15) continue; // skip near-white/black
        // Quantize to reduce noise
        const qr = Math.round(r / 32) * 32;
        const qg = Math.round(g / 32) * 32;
        const qb = Math.round(b / 32) * 32;
        const key = `${qr},${qg},${qb}`;
        buckets.set(key, (buckets.get(key) || 0) + 1);
      }

      // Sort by frequency, pick top color as accent
      const sorted = [...buckets.entries()].sort((a, b) => b[1] - a[1]);
      if (sorted.length > 0) {
        const [r, g, b] = sorted[0][0].split(',').map(Number);
        const hex = '#' + [r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('');
        // Determine if logo is light or dark overall to pick bg/text
        const accentLum = r * 0.299 + g * 0.587 + b * 0.114;
        setWidgetColors({
          accent: hex,
          bg: accentLum > 128 ? '#1a1a1a' : '#ffffff',
          text: accentLum > 128 ? '#ffffff' : '#1a1a1a',
        });
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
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
                          background: connected
                            ? '#DCFCE7'
                            : card.key === 'monitor' && status?.monitor?.enabled
                            ? '#EFF6FF'
                            : '#F3F4F6',
                          color: connected
                            ? '#166534'
                            : card.key === 'monitor' && status?.monitor?.enabled
                            ? '#1D4ED8'
                            : '#6B7280',
                        }}
                      >
                        {connected
                          ? 'Connected'
                          : card.key === 'monitor' && status?.monitor?.enabled
                          ? 'Enabled'
                          : 'Not Connected'}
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
                            {/* Logo drop zone */}
                            <div
                              onDragOver={(e) => { e.preventDefault(); setLogoDragging(true); }}
                              onDragLeave={() => setLogoDragging(false)}
                              onDrop={(e) => {
                                e.preventDefault();
                                setLogoDragging(false);
                                const file = e.dataTransfer.files[0];
                                if (file && file.type.startsWith('image/')) extractColorsFromImage(file);
                              }}
                              onClick={() => {
                                const input = document.createElement('input');
                                input.type = 'file';
                                input.accept = 'image/*';
                                input.onchange = () => {
                                  const file = input.files?.[0];
                                  if (file) extractColorsFromImage(file);
                                };
                                input.click();
                              }}
                              className="flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all"
                              style={{
                                border: `2px dashed ${logoDragging ? '#9B7ED8' : 'var(--border)'}`,
                                background: logoDragging ? '#F0EBFF' : 'var(--bg, #FAF8F5)',
                              }}
                            >
                              {logoPreview ? (
                                <img src={logoPreview} alt="Logo" style={{ width: 32, height: 32, borderRadius: 6, objectFit: 'contain' }} />
                              ) : (
                                <div style={{ width: 32, height: 32, borderRadius: 6, background: 'var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 3v10M3 8h10" stroke="var(--text-muted)" strokeWidth="1.5" strokeLinecap="round" /></svg>
                                </div>
                              )}
                              <div>
                                <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                                  Drop a logo to extract brand colors
                                </span>
                                <span className="text-[10px] block" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>
                                  or click to browse
                                </span>
                              </div>
                            </div>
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

                      {/* ── Site Monitor expanded ── */}
                      {card.key === 'monitor' && (
                        <div className="flex flex-col gap-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-[12px] font-medium" style={{ color: 'var(--text)' }}>
                                Error Monitoring
                              </p>
                              <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                {monitorEnabled
                                  ? 'Errors are being captured and will appear in your inbox'
                                  : 'Enable to start capturing errors from your site'}
                              </p>
                            </div>
                            <button
                              onClick={() => setMonitorEnabled(!monitorEnabled)}
                              className="relative rounded-full transition-colors"
                              style={{
                                width: 40,
                                height: 22,
                                background: monitorEnabled ? '#9B7ED8' : 'var(--border)',
                                border: 'none',
                                cursor: 'pointer',
                                flexShrink: 0,
                              }}
                            >
                              <span
                                className="absolute rounded-full bg-white transition-transform"
                                style={{
                                  width: 16,
                                  height: 16,
                                  top: 3,
                                  left: monitorEnabled ? 21 : 3,
                                }}
                              />
                            </button>
                          </div>

                          {monitorEnabled && status?.monitor && status.monitor.errorCount > 0 && (
                            <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                              {status.monitor.errorCount} error{status.monitor.errorCount === 1 ? '' : 's'} captured.{' '}
                              <a href="/dashboard" className="font-medium" style={{ color: '#9B7ED8' }}>
                                View in Inbox &rarr;
                              </a>
                            </p>
                          )}

                          <p className="text-[11px]" style={{ color: 'var(--text-muted)', opacity: 0.7 }}>
                            No additional installation required &mdash; monitoring uses your existing widget script tag.
                          </p>

                          <button
                            onClick={async () => {
                              setMonitorSaving(true);
                              try {
                                await fetch('/api/v1/projects/widget', {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ projectId: selectedProjectId, monitorEnabled }),
                                });
                                fetchStatus(selectedProjectId);
                              } finally {
                                setMonitorSaving(false);
                              }
                            }}
                            disabled={monitorSaving}
                            className="self-start px-4 py-2 rounded-lg text-sm font-medium text-white"
                            style={{ background: '#9B7ED8', border: 'none', cursor: 'pointer', opacity: monitorSaving ? 0.6 : 1 }}
                          >
                            {monitorSaving ? 'Saving...' : 'Save'}
                          </button>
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
