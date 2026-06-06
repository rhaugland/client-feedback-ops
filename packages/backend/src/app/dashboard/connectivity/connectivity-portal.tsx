'use client';

import { useState, useEffect, useCallback } from 'react';

interface Project {
  id: string;
  name: string;
}

interface ScheduleWindow {
  days: number[];
  start: string;
  end: string;
}

interface MonitorSchedule {
  enabled: boolean;
  timezone: string;
  windows: ScheduleWindow[];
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
    schedule: MonitorSchedule | null;
    errorCount: number;
  };
}

type CardKey = 'widget' | 'costs' | 'monitor';

const CARD_ICONS: Record<CardKey, React.ReactNode> = {
  widget: <svg width="20" height="20" viewBox="0 0 16 16" fill="none"><path d="M8 1.5v3M12.5 3.5l-2 2M3.5 3.5l2 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /><rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.3" /><path d="M6 10h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
  costs: <svg width="20" height="20" viewBox="0 0 16 16" fill="none"><path d="M8 1v14M5.5 3.5C5.5 3.5 6.5 2.5 8 2.5s3 1 3 2.25S9.5 7 8 7s-3 .75-3 2.25S6.5 13.5 8 13.5s2.5-1 2.5-1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  monitor: <svg width="20" height="20" viewBox="0 0 16 16" fill="none"><path d="M8 1.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13z" stroke="currentColor" strokeWidth="1.3" /><path d="M8 4v4l2.5 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /><path d="M12.5 2.5l1 1M3.5 2.5l-1 1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
};

const CARDS: { key: CardKey; label: string; description: string }[] = [
  { key: 'widget', label: 'Widget', description: 'Feedback & support widget for your website' },
  { key: 'costs', label: 'Cost Analysis', description: 'Track AI, API, and hosting costs' },
  { key: 'monitor', label: 'Site Monitor', description: 'Capture JS errors and failed requests from your site' },
];

interface ProjectState {
  status: ConnectivityStatus | null;
  loading: boolean;
  expandedCard: CardKey | null;
  widgetShape: string;
  widgetColors: { accent: string; bg: string; text: string };
  widgetModes: { feedback: boolean; support: boolean; onboarding: boolean; client: boolean };
  widgetSaving: boolean;
  monitorEnabled: boolean;
  monitorSchedule: MonitorSchedule;
  monitorSaving: boolean;
}

function defaultState(): ProjectState {
  return {
    status: null,
    loading: false,
    expandedCard: null,
    widgetShape: 'pill',
    widgetColors: { accent: '#f05324', bg: '#ffffff', text: '#1a1a1a' },
    widgetModes: { feedback: true, support: true, onboarding: false, client: false },
    widgetSaving: false,
    monitorEnabled: false,
    monitorSchedule: { enabled: false, timezone: 'America/Chicago', windows: [] },
    monitorSaving: false,
  };
}

export function ConnectivityPortal({
  projects,
  appUrl,
}: {
  projects: Project[];
  appUrl: string;
}) {
  const [states, setStates] = useState<Record<string, ProjectState>>(() => {
    const initial: Record<string, ProjectState> = {};
    for (const p of projects) initial[p.id] = defaultState();
    return initial;
  });
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [logoDragging, setLogoDragging] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  function updateState(projectId: string, updates: Partial<ProjectState>) {
    setStates((prev) => ({ ...prev, [projectId]: { ...prev[projectId], ...updates } }));
  }

  const fetchStatus = useCallback(async (projectId: string) => {
    updateState(projectId, { loading: true });
    try {
      const res = await fetch(`/api/v1/connectivity/status?projectId=${projectId}`);
      if (res.ok) {
        const data: ConnectivityStatus = await res.json();
        const m = data.widget.widgetModes;
        updateState(projectId, {
          status: data,
          loading: false,
          widgetShape: data.widget.widgetShape || 'pill',
          widgetColors: data.widget.widgetColors || { accent: '#f05324', bg: '#ffffff', text: '#1a1a1a' },
          widgetModes: { feedback: m.feedback, support: m.support, onboarding: m.onboarding ?? false, client: m.client ?? false },
          monitorEnabled: data.monitor?.enabled ?? false,
          monitorSchedule: data.monitor?.schedule ?? { enabled: false, timezone: 'America/Chicago', windows: [] },
        });
      } else {
        updateState(projectId, { status: null, loading: false });
      }
    } catch {
      updateState(projectId, { status: null, loading: false });
    }
  }, []);

  useEffect(() => {
    for (const p of projects) fetchStatus(p.id);
  }, [projects, fetchStatus]);

  function copyCode(text: string, field: string) {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  }

  function extractColorsFromImage(file: File, projectId: string) {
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
      const buckets = new Map<string, number>();
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
        if (a < 128) continue;
        const lum = (r * 0.299 + g * 0.587 + b * 0.114);
        if (lum > 240 || lum < 15) continue;
        const qr = Math.round(r / 32) * 32;
        const qg = Math.round(g / 32) * 32;
        const qb = Math.round(b / 32) * 32;
        const key = `${qr},${qg},${qb}`;
        buckets.set(key, (buckets.get(key) || 0) + 1);
      }
      const sorted = [...buckets.entries()].sort((a, b) => b[1] - a[1]);
      if (sorted.length > 0) {
        const [r, g, b] = sorted[0][0].split(',').map(Number);
        const hex = '#' + [r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('');
        const accentLum = r * 0.299 + g * 0.587 + b * 0.114;
        updateState(projectId, {
          widgetColors: {
            accent: hex,
            bg: accentLum > 128 ? '#1a1a1a' : '#ffffff',
            text: accentLum > 128 ? '#ffffff' : '#1a1a1a',
          },
        });
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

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

  const showHeaders = projects.length > 1;

  return (
    <div className="max-w-4xl flex flex-col gap-8">
      {projects.map((project) => {
        const ps = states[project.id] || defaultState();
        const { status } = ps;

        const snippetCode = status
          ? `<script type="module" src="${appUrl}/v1/widget.js" data-key="${status.widget.apiKeyPublic}"></script>`
          : '';

        return (
          <div key={project.id}>
            {/* Project header when showing multiple */}
            {showHeaders && (
              <h2
                className="text-lg font-bold mb-4 pb-2"
                style={{ fontFamily: 'var(--font-heading)', color: 'var(--text)', borderBottom: '2px solid var(--border)' }}
              >
                {project.name}
              </h2>
            )}

            {/* Loading */}
            {ps.loading && (
              <div className="flex items-center gap-2 py-8">
                <div className="w-4 h-4 border-2 border-[#f05324] border-t-transparent rounded-full animate-spin" />
                <span className="text-sm" style={{ color: 'var(--text-muted)' }}>Loading integrations...</span>
              </div>
            )}

            {/* Cards grid */}
            {!ps.loading && status && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {CARDS.map((card) => {
                  const connected = status[card.key].connected;
                  const expanded = ps.expandedCard === card.key;

                  return (
                    <div
                      key={card.key}
                      className={`rounded-xl transition-all ${expanded ? 'md:col-span-2 lg:col-span-3' : ''}`}
                      style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border, #E5E1DB)' }}
                    >
                      {/* Card header */}
                      <button
                        onClick={() => updateState(project.id, { expandedCard: expanded ? null : card.key })}
                        className="w-full p-5 flex items-center gap-4 text-left"
                        style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                      >
                        <span style={{ color: 'var(--text-muted)' }}>{CARD_ICONS[card.key]}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold" style={{ color: '#73778c' }}>{card.label}</h3>
                            <span
                              className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                              style={{
                                background: connected || (card.key === 'monitor' && status?.monitor?.enabled)
                                  ? '#DCFCE7' : '#F3F4F6',
                                color: connected || (card.key === 'monitor' && status?.monitor?.enabled)
                                  ? '#166534' : '#6B7280',
                              }}
                            >
                              {connected || (card.key === 'monitor' && status?.monitor?.enabled) ? 'Connected' : 'Not Connected'}
                            </span>
                          </div>
                          <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted, #9B9690)' }}>{card.description}</p>
                        </div>
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none"
                          style={{ transform: expanded ? 'rotate(90deg)' : '', transition: 'transform 0.15s', flexShrink: 0 }}>
                          <path d="M4 2l4 4-4 4" stroke="var(--text-muted, #9B9690)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>

                      {/* Expanded content */}
                      {expanded && (
                        <div className="px-5 pb-5" style={{ borderTop: '1px solid var(--border, #E5E1DB)' }}>
                          <div className="pt-4">

                            {/* Widget */}
                            {card.key === 'widget' && (
                              <div className="flex flex-col gap-4">
                                <div>
                                  <label className="text-xs font-semibold block mb-2" style={{ color: 'var(--text-muted)' }}>Embed Code</label>
                                  <div className="relative">
                                    <pre className="text-[11px] p-3 rounded-lg overflow-x-auto" style={{ background: 'var(--bg, #f2f3f8)', border: '1px solid var(--border)', fontFamily: 'monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                                      {snippetCode}
                                    </pre>
                                    <button
                                      onClick={() => copyCode(snippetCode, `embed-${project.id}`)}
                                      className="absolute top-2 right-2 text-[10px] font-medium px-2 py-1 rounded-lg"
                                      style={{ background: copiedField === `embed-${project.id}` ? 'rgba(240, 83, 36, 0.10)' : '#fff', border: '1px solid var(--border)', cursor: 'pointer', color: copiedField === `embed-${project.id}` ? '#f05324' : 'var(--text-muted)' }}
                                    >
                                      {copiedField === `embed-${project.id}` ? 'Copied!' : 'Copy'}
                                    </button>
                                  </div>
                                </div>

                                <div>
                                  <label className="text-xs font-semibold block mb-2" style={{ color: 'var(--text-muted)' }}>Shape</label>
                                  <div className="flex gap-2">
                                    {(['pill', 'coin', 'square'] as const).map((s) => (
                                      <button
                                        key={s}
                                        onClick={() => updateState(project.id, { widgetShape: s })}
                                        className="text-[11px] font-medium px-3 py-1.5 rounded-lg"
                                        style={{
                                          border: 'none',
                                          background: ps.widgetShape === s ? '#f05324' : 'var(--bg, #f2f3f8)',
                                          color: ps.widgetShape === s ? '#fff' : 'var(--text-muted)',
                                          cursor: 'pointer',
                                          boxShadow: ps.widgetShape === s ? 'none' : 'inset 0 0 0 1px var(--border)',
                                        }}
                                      >
                                        {s.charAt(0).toUpperCase() + s.slice(1)}
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                <div className="flex flex-col gap-2">
                                  <label className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Colors</label>
                                  <div
                                    onDragOver={(e) => { e.preventDefault(); setLogoDragging(true); }}
                                    onDragLeave={() => setLogoDragging(false)}
                                    onDrop={(e) => {
                                      e.preventDefault();
                                      setLogoDragging(false);
                                      const file = e.dataTransfer.files[0];
                                      if (file && file.type.startsWith('image/')) extractColorsFromImage(file, project.id);
                                    }}
                                    onClick={() => {
                                      const input = document.createElement('input');
                                      input.type = 'file';
                                      input.accept = 'image/*';
                                      input.onchange = () => {
                                        const file = input.files?.[0];
                                        if (file) extractColorsFromImage(file, project.id);
                                      };
                                      input.click();
                                    }}
                                    className="flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all"
                                    style={{
                                      border: `2px dashed ${logoDragging ? '#f05324' : 'var(--border)'}`,
                                      background: logoDragging ? 'rgba(240, 83, 36, 0.10)' : 'var(--bg, #f2f3f8)',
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
                                        value={ps.widgetColors[c.key]}
                                        onChange={(e) => updateState(project.id, { widgetColors: { ...ps.widgetColors, [c.key]: e.target.value } })}
                                        className="w-7 h-7 rounded cursor-pointer border-0 p-0"
                                      />
                                      <input
                                        type="text"
                                        value={ps.widgetColors[c.key]}
                                        onChange={(e) => {
                                          const v = e.target.value;
                                          if (/^#[0-9a-fA-F]{0,6}$/.test(v)) updateState(project.id, { widgetColors: { ...ps.widgetColors, [c.key]: v } });
                                        }}
                                        className="text-[11px] font-mono px-2 py-1 rounded"
                                        style={{ background: 'var(--bg)', border: '1px solid var(--border)', width: 80 }}
                                      />
                                    </div>
                                  ))}
                                </div>

                                <button
                                  onClick={async () => {
                                    updateState(project.id, { widgetSaving: true });
                                    try {
                                      await fetch('/api/v1/projects/widget', {
                                        method: 'PATCH',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ projectId: project.id, widgetShape: ps.widgetShape, widgetColors: ps.widgetColors, widgetModes: ps.widgetModes }),
                                      });
                                      fetchStatus(project.id);
                                    } finally {
                                      updateState(project.id, { widgetSaving: false });
                                    }
                                  }}
                                  disabled={ps.widgetSaving}
                                  className="self-start px-4 py-2 rounded-lg text-sm font-medium text-white"
                                  style={{ background: '#f05324', border: 'none', cursor: 'pointer', opacity: ps.widgetSaving ? 0.6 : 1 }}
                                >
                                  {ps.widgetSaving ? 'Saving...' : 'Save'}
                                </button>
                              </div>
                            )}

                            {/* Cost Analysis */}
                            {card.key === 'costs' && (
                              <div className="flex flex-col gap-4">
                                <div>
                                  <label className="text-xs font-semibold block mb-2" style={{ color: 'var(--text-muted)' }}>Secret API Key</label>
                                  <div className="flex items-center gap-2">
                                    <code className="text-[11px] px-3 py-2 rounded-lg flex-1" style={{ background: 'var(--bg, #f2f3f8)', border: '1px solid var(--border)', fontFamily: 'monospace' }}>
                                      {status.costs.apiKeySecret.slice(0, 12)}...{status.costs.apiKeySecret.slice(-4)}
                                    </code>
                                    <button
                                      onClick={() => copyCode(status.costs.apiKeySecret, `cost-key-${project.id}`)}
                                      className="text-[10px] font-medium px-2.5 py-1.5 rounded-lg"
                                      style={{ background: copiedField === `cost-key-${project.id}` ? 'rgba(240, 83, 36, 0.10)' : 'var(--bg)', border: '1px solid var(--border)', cursor: 'pointer', color: copiedField === `cost-key-${project.id}` ? '#f05324' : 'var(--text-muted)' }}
                                    >
                                      {copiedField === `cost-key-${project.id}` ? 'Copied!' : 'Copy'}
                                    </button>
                                  </div>
                                </div>
                                <div>
                                  <label className="text-xs font-semibold block mb-2" style={{ color: 'var(--text-muted)' }}>Quick Start</label>
                                  <pre className="text-[11px] p-3 rounded-lg overflow-x-auto" style={{ background: 'var(--bg, #f2f3f8)', border: '1px solid var(--border)', fontFamily: 'monospace', whiteSpace: 'pre-wrap' }}>
{`import { Isotropic } from './isotropic-costs';
const tc = new Isotropic('${status.costs.apiKeySecret.slice(0, 8)}...');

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
                                    <a href="/dashboard?view=costs" className="font-medium" style={{ color: '#f05324' }}>View Costs Dashboard &rarr;</a>
                                  </p>
                                )}
                              </div>
                            )}

                            {/* Site Monitor */}
                            {card.key === 'monitor' && (
                              <div className="flex flex-col gap-4">
                                <div className="flex items-center justify-between">
                                  <div>
                                    <p className="text-[12px] font-medium" style={{ color: 'var(--text)' }}>Error Monitoring</p>
                                    <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                      {ps.monitorEnabled
                                        ? 'Errors are being captured and will appear in your inbox'
                                        : 'Enable to start capturing errors from your site'}
                                    </p>
                                  </div>
                                  <button
                                    onClick={() => updateState(project.id, { monitorEnabled: !ps.monitorEnabled })}
                                    className="relative rounded-full transition-colors"
                                    style={{ width: 40, height: 22, background: ps.monitorEnabled ? '#f05324' : 'var(--border)', border: 'none', cursor: 'pointer', flexShrink: 0 }}
                                  >
                                    <span className="absolute rounded-full bg-white transition-transform" style={{ width: 16, height: 16, top: 3, left: ps.monitorEnabled ? 21 : 3 }} />
                                  </button>
                                </div>

                                {ps.monitorEnabled && status?.monitor && status.monitor.errorCount > 0 && (
                                  <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                                    {status.monitor.errorCount} error{status.monitor.errorCount === 1 ? '' : 's'} captured.{' '}
                                    <a href="/dashboard" className="font-medium" style={{ color: '#f05324' }}>View in Inbox &rarr;</a>
                                  </p>
                                )}

                                <p className="text-[11px]" style={{ color: 'var(--text-muted)', opacity: 0.7 }}>
                                  No additional installation required &mdash; monitoring uses your existing widget script tag.
                                </p>

                                {/* Schedule section */}
                                {ps.monitorEnabled && (
                                  <div className="pt-2" style={{ borderTop: '1px solid var(--border)' }}>
                                    <div className="flex items-center justify-between mb-3">
                                      <div>
                                        <p className="text-[12px] font-medium" style={{ color: 'var(--text)' }}>Schedule</p>
                                        <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                          {ps.monitorSchedule.enabled
                                            ? 'Monitor runs only during scheduled windows'
                                            : 'Monitor runs 24/7 — enable to set specific hours'}
                                        </p>
                                      </div>
                                      <button
                                        onClick={() => {
                                          const sched = { ...ps.monitorSchedule, enabled: !ps.monitorSchedule.enabled };
                                          if (sched.enabled && sched.windows.length === 0) {
                                            sched.windows = [{ days: [1, 2, 3, 4, 5], start: '08:00', end: '17:00' }];
                                          }
                                          updateState(project.id, { monitorSchedule: sched });
                                        }}
                                        className="relative rounded-full transition-colors"
                                        style={{ width: 40, height: 22, background: ps.monitorSchedule.enabled ? '#f05324' : 'var(--border)', border: 'none', cursor: 'pointer', flexShrink: 0 }}
                                      >
                                        <span className="absolute rounded-full bg-white transition-transform" style={{ width: 16, height: 16, top: 3, left: ps.monitorSchedule.enabled ? 21 : 3 }} />
                                      </button>
                                    </div>

                                    {ps.monitorSchedule.enabled && (
                                      <div className="flex flex-col gap-3">
                                        {/* Timezone */}
                                        <div className="flex items-center gap-2">
                                          <label className="text-[11px] font-medium" style={{ color: 'var(--text-muted)', width: 60 }}>Timezone</label>
                                          <select
                                            value={ps.monitorSchedule.timezone}
                                            onChange={(e) => updateState(project.id, { monitorSchedule: { ...ps.monitorSchedule, timezone: e.target.value } })}
                                            className="text-[12px] px-2 py-1.5 rounded-lg flex-1"
                                            style={{ border: '1px solid var(--border)', background: 'var(--bg)', outline: 'none', maxWidth: 240 }}
                                          >
                                            {['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Phoenix', 'America/Anchorage', 'Pacific/Honolulu', 'Europe/London', 'Europe/Berlin', 'Asia/Tokyo', 'Australia/Sydney', 'UTC'].map((tz) => (
                                              <option key={tz} value={tz}>{tz.replace(/_/g, ' ')}</option>
                                            ))}
                                          </select>
                                        </div>

                                        {/* Windows */}
                                        {ps.monitorSchedule.windows.map((w, wi) => (
                                          <div key={wi} className="p-3 rounded-lg" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                                            {/* Days */}
                                            <div className="flex items-center gap-1.5 mb-2.5">
                                              {(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const).map((day, di) => {
                                                const active = w.days.includes(di);
                                                return (
                                                  <button
                                                    key={day}
                                                    onClick={() => {
                                                      const newDays = active ? w.days.filter((d) => d !== di) : [...w.days, di].sort();
                                                      const windows = [...ps.monitorSchedule.windows];
                                                      windows[wi] = { ...w, days: newDays };
                                                      updateState(project.id, { monitorSchedule: { ...ps.monitorSchedule, windows } });
                                                    }}
                                                    className="text-[10px] font-semibold rounded-md"
                                                    style={{
                                                      width: 34, height: 28,
                                                      background: active ? '#f05324' : 'transparent',
                                                      color: active ? '#fff' : 'var(--text-muted)',
                                                      border: active ? 'none' : '1px solid var(--border)',
                                                      cursor: 'pointer',
                                                    }}
                                                  >
                                                    {day}
                                                  </button>
                                                );
                                              })}
                                            </div>
                                            {/* Time range */}
                                            <div className="flex items-center gap-2">
                                              <input
                                                type="time"
                                                value={w.start}
                                                onChange={(e) => {
                                                  const windows = [...ps.monitorSchedule.windows];
                                                  windows[wi] = { ...w, start: e.target.value };
                                                  updateState(project.id, { monitorSchedule: { ...ps.monitorSchedule, windows } });
                                                }}
                                                className="text-[12px] px-2 py-1.5 rounded-lg"
                                                style={{ border: '1px solid var(--border)', background: 'var(--bg-card, #fff)', outline: 'none' }}
                                              />
                                              <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>to</span>
                                              <input
                                                type="time"
                                                value={w.end}
                                                onChange={(e) => {
                                                  const windows = [...ps.monitorSchedule.windows];
                                                  windows[wi] = { ...w, end: e.target.value };
                                                  updateState(project.id, { monitorSchedule: { ...ps.monitorSchedule, windows } });
                                                }}
                                                className="text-[12px] px-2 py-1.5 rounded-lg"
                                                style={{ border: '1px solid var(--border)', background: 'var(--bg-card, #fff)', outline: 'none' }}
                                              />
                                              {ps.monitorSchedule.windows.length > 1 && (
                                                <button
                                                  onClick={() => {
                                                    const windows = ps.monitorSchedule.windows.filter((_, i) => i !== wi);
                                                    updateState(project.id, { monitorSchedule: { ...ps.monitorSchedule, windows } });
                                                  }}
                                                  className="text-[11px] px-2 py-1 rounded"
                                                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--pill-red-text, #DC2626)' }}
                                                  title="Remove window"
                                                >
                                                  &times;
                                                </button>
                                              )}
                                            </div>
                                          </div>
                                        ))}

                                        {/* Add window */}
                                        <button
                                          onClick={() => {
                                            const windows = [...ps.monitorSchedule.windows, { days: [1, 2, 3, 4, 5], start: '08:00', end: '17:00' }];
                                            updateState(project.id, { monitorSchedule: { ...ps.monitorSchedule, windows } });
                                          }}
                                          className="text-[11px] font-medium self-start px-3 py-1.5 rounded-lg"
                                          style={{ background: 'var(--bg)', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-muted)' }}
                                        >
                                          + Add window
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                )}

                                <button
                                  onClick={async () => {
                                    updateState(project.id, { monitorSaving: true });
                                    try {
                                      await fetch('/api/v1/projects/widget', {
                                        method: 'PATCH',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({
                                          projectId: project.id,
                                          monitorEnabled: ps.monitorEnabled,
                                          monitorSchedule: ps.monitorSchedule.enabled ? ps.monitorSchedule : null,
                                        }),
                                      });
                                      fetchStatus(project.id);
                                    } finally {
                                      updateState(project.id, { monitorSaving: false });
                                    }
                                  }}
                                  disabled={ps.monitorSaving}
                                  className="self-start px-4 py-2 rounded-lg text-sm font-medium text-white"
                                  style={{ background: '#f05324', border: 'none', cursor: 'pointer', opacity: ps.monitorSaving ? 0.6 : 1 }}
                                >
                                  {ps.monitorSaving ? 'Saving...' : 'Save'}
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
      })}
    </div>
  );
}
