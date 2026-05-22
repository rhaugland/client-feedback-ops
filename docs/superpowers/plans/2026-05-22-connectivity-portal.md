# Connectivity Portal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the three separate CONNECTIVITY sidebar links with a single "Connectivity Portal" page that shows per-project integration status cards (Widget, Cost Analysis, Slack, Gmail, Microsoft 365) with inline expand for config.

**Architecture:** One new API route (`GET /api/v1/connectivity/status`) returns all integration statuses for a given project in a single response. A new page at `/dashboard/connectivity` renders a project selector dropdown and five product cards. Each card shows connected/not-connected status and expands inline to reveal setup controls. Mutations use existing API routes — no duplication.

**Tech Stack:** Next.js 14 App Router, Prisma/PostgreSQL, Tailwind CSS

**Spec:** `docs/superpowers/specs/2026-05-22-connectivity-portal-design.md`

---

### Task 1: Connectivity Status API Route

**Files:**
- Create: `packages/backend/src/app/api/v1/connectivity/status/route.ts`

- [ ] **Step 1: Create the status API route**

Create `packages/backend/src/app/api/v1/connectivity/status/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const projectId = req.nextUrl.searchParams.get('projectId');
  if (!projectId) {
    return NextResponse.json({ error: 'projectId is required' }, { status: 400 });
  }

  // Verify membership
  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: session.userId } },
  });
  if (!membership) {
    return NextResponse.json({ error: 'No access to this project' }, { status: 403 });
  }

  // Fetch all integration data in parallel
  const [project, costCount, gmailAccount, outlookAccount] = await Promise.all([
    db.project.findUnique({
      where: { id: projectId },
      select: {
        apiKeyPublic: true,
        apiKeySecret: true,
        widgetShape: true,
        widgetColors: true,
        widgetModes: true,
        logoUrl: true,
        slackWebhookUrl: true,
      },
    }),
    db.costEntry.count({ where: { projectId } }),
    db.gmailAccount.findUnique({
      where: { userId: session.userId },
      select: { email: true, connected: true, lastSyncAt: true },
    }),
    db.outlookAccount.findUnique({
      where: { userId: session.userId },
      select: { email: true, connected: true, lastSyncAt: true },
    }),
  ]);

  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  return NextResponse.json({
    widget: {
      connected: true,
      apiKeyPublic: project.apiKeyPublic,
      apiKeySecret: project.apiKeySecret,
      widgetShape: project.widgetShape,
      widgetColors: project.widgetColors,
      widgetModes: project.widgetModes,
      logoUrl: project.logoUrl,
    },
    costs: {
      connected: costCount > 0,
      apiKeySecret: project.apiKeySecret,
      entryCount: costCount,
    },
    slack: {
      connected: !!project.slackWebhookUrl,
      webhookUrl: project.slackWebhookUrl || '',
    },
    gmail: {
      connected: gmailAccount?.connected || false,
      email: gmailAccount?.email || null,
      lastSyncAt: gmailAccount?.lastSyncAt?.toISOString() || null,
    },
    outlook: {
      connected: outlookAccount?.connected || false,
      email: outlookAccount?.email || null,
      lastSyncAt: outlookAccount?.lastSyncAt?.toISOString() || null,
    },
  });
}
```

- [ ] **Step 2: Verify build passes**

```bash
cd packages/backend && pnpm build
```

Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add packages/backend/src/app/api/v1/connectivity/status/route.ts
git commit -m "feat: add GET /api/v1/connectivity/status route"
```

---

### Task 2: Connectivity Portal Server Page

**Files:**
- Create: `packages/backend/src/app/dashboard/connectivity/page.tsx`

- [ ] **Step 1: Create the server component page**

Create `packages/backend/src/app/dashboard/connectivity/page.tsx`:

```tsx
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { ConnectivityPortal } from './connectivity-portal';

export default async function ConnectivityPage() {
  const session = await getSession();
  if (!session) redirect('/');

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    include: {
      project: {
        select: { id: true, name: true },
      },
    },
    orderBy: { project: { createdAt: 'asc' } },
  });

  const projects = memberships.map((m) => ({
    id: m.project.id,
    name: m.project.name,
  }));

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://two-cents-xi.vercel.app';

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          <span style={{ color: '#9B7ED8' }}>Connectivity</span>{' '}
          <span style={{ color: '#6B6560' }}>Portal</span>
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Manage all your integrations in one place. Select a project to see what's connected.
        </p>
      </div>
      <ConnectivityPortal projects={projects} appUrl={appUrl} />
    </div>
  );
}
```

- [ ] **Step 2: Create a placeholder client component so the page compiles**

Create `packages/backend/src/app/dashboard/connectivity/connectivity-portal.tsx`:

```tsx
'use client';

export function ConnectivityPortal({
  projects,
  appUrl,
}: {
  projects: { id: string; name: string }[];
  appUrl: string;
}) {
  return <div>Portal placeholder</div>;
}
```

- [ ] **Step 3: Verify build passes**

```bash
cd packages/backend && pnpm build
```

Expected: Build succeeds.

- [ ] **Step 4: Commit**

```bash
git add packages/backend/src/app/dashboard/connectivity/
git commit -m "feat: add connectivity portal page with placeholder"
```

---

### Task 3: Connectivity Portal Client Component

**Files:**
- Modify: `packages/backend/src/app/dashboard/connectivity/connectivity-portal.tsx`

This is the main UI task. The component needs:
- Project selector dropdown
- Fetch status from API when project changes
- 5 product cards in a grid with connected/not-connected badges
- Each card expands inline on click to show config

- [ ] **Step 1: Implement the full client component**

Replace `packages/backend/src/app/dashboard/connectivity/connectivity-portal.tsx` with:

```tsx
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
}

type CardKey = 'widget' | 'costs' | 'slack' | 'gmail' | 'outlook';

const CARDS: { key: CardKey; label: string; description: string; icon: string }[] = [
  { key: 'widget', label: 'Widget', description: 'Feedback & support widget for your website', icon: '🔌' },
  { key: 'costs', label: 'Cost Analysis', description: 'Track AI, API, and hosting costs', icon: '💰' },
  { key: 'slack', label: 'Slack', description: 'Get notified when feedback arrives', icon: '💬' },
  { key: 'gmail', label: 'Gmail', description: 'Sync emails into your inbox', icon: '📧' },
  { key: 'outlook', label: 'Microsoft 365', description: 'Sync Outlook emails into your inbox', icon: '📬' },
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
        setWidgetModes(data.widget.widgetModes || { feedback: true, support: true, onboarding: false, client: false });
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
        <div className="text-5xl mb-4">📦</div>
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
                  <span className="text-2xl">{card.icon}</span>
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
```

- [ ] **Step 2: Verify build passes**

```bash
cd packages/backend && pnpm build
```

Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add packages/backend/src/app/dashboard/connectivity/connectivity-portal.tsx
git commit -m "feat: implement connectivity portal client component with all 5 product cards"
```

---

### Task 4: Update Sidebar Navigation

**Files:**
- Modify: `packages/backend/src/app/dashboard/sidebar.tsx:523-550`

- [ ] **Step 1: Replace the three CONNECTIVITY links with a single portal link**

In `packages/backend/src/app/dashboard/sidebar.tsx`, find the Connectivity section (lines 523-550). Replace the entire block:

```tsx
        {/* Connectivity */}
        <div style={{ marginTop: 4 }}>
          <SectionHeader label="Connectivity" open={connectivityOpen} onToggle={() => setConnectivityOpen(!connectivityOpen)} />
          {(collapsed || connectivityOpen) && (
            <div style={{ background: 'var(--bg-card)', borderRadius: 8, padding: '4px 0' }}>
              {bottomLink(
                '/dashboard/widgets', pathname === '/dashboard/widgets',
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 1.5v3M12.5 3.5l-2 2M3.5 3.5l2 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /><rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.3" /><path d="M6 10h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
                'Install Widgets',
              )}
              {bottomLink(
                '/dashboard/slack', pathname === '/dashboard/slack',
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M3.5 10a1.5 1.5 0 113 0v3.5a1.5 1.5 0 11-3 0V10zM10 3.5a1.5 1.5 0 110 3H6.5a1.5 1.5 0 110-3H10zM13.5 10a1.5 1.5 0 110 3H10a1.5 1.5 0 110-3h3.5zM6 2.5a1.5 1.5 0 113 0V6a1.5 1.5 0 11-3 0V2.5z" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
                </svg>,
                'Slack',
              )}
              {bottomLink(
                '/dashboard/settings/gmail', pathname === '/dashboard/settings/gmail',
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="1.5" y="3.5" width="13" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
                  <path d="M1.5 5.5l6.5 4 6.5-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>,
                'Email',
              )}
            </div>
          )}
        </div>
```

With:

```tsx
        {/* Connectivity */}
        <div style={{ marginTop: 4 }}>
          <SectionHeader label="Connectivity" open={connectivityOpen} onToggle={() => setConnectivityOpen(!connectivityOpen)} />
          {(collapsed || connectivityOpen) && (
            <div style={{ background: 'var(--bg-card)', borderRadius: 8, padding: '4px 0' }}>
              {bottomLink(
                '/dashboard/connectivity', pathname === '/dashboard/connectivity',
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.3" />
                  <path d="M8 2v2.5M8 11.5V14M2 8h2.5M11.5 8H14M3.75 3.75l1.75 1.75M10.5 10.5l1.75 1.75M12.25 3.75l-1.75 1.75M5.5 10.5l-1.75 1.75" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>,
                'Connectivity Portal',
              )}
            </div>
          )}
        </div>
```

- [ ] **Step 2: Verify build passes**

```bash
cd packages/backend && pnpm build
```

Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add packages/backend/src/app/dashboard/sidebar.tsx
git commit -m "feat: replace 3 connectivity sidebar links with single Connectivity Portal link"
```

---

### Task 5: Final Verification

- [ ] **Step 1: Run all tests**

```bash
cd packages/backend && pnpm test
```

Expected: All existing tests still pass (no new tests needed — this task is UI + one query-only API route).

- [ ] **Step 2: Run build**

```bash
cd packages/backend && pnpm build
```

Expected: Build succeeds with no type errors.

- [ ] **Step 3: Manual smoke test checklist**

Start the dev server (`pnpm dev` from root) and verify:

1. Sidebar shows single "Connectivity Portal" link under CONNECTIVITY (not 3 links)
2. Clicking it navigates to `/dashboard/connectivity`
3. Project selector dropdown shows all user's projects
4. All 5 product cards render with correct connected/not-connected badges
5. Switching projects in the dropdown refreshes all card statuses
6. Expanding Widget card shows embed code, shape selector, color pickers, mode toggles, save button
7. Expanding Cost Analysis card shows masked API key with copy, quick-start snippet
8. Expanding Slack card shows webhook URL input, save button, test message button
9. Expanding Gmail card shows "Connect Gmail" button (if not connected) or email/sync/disconnect (if connected)
10. Expanding Microsoft 365 card shows same pattern as Gmail
11. Old pages (`/dashboard/widgets`, `/dashboard/slack`, `/dashboard/settings/gmail`) still load if navigated to directly
