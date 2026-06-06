'use client';

import { useState } from 'react';

interface SlackProject {
  id: string;
  name: string;
  slackWebhookUrl: string;
}

export function SlackSetup({ projects }: { projects: SlackProject[] }) {
  const [webhooks, setWebhooks] = useState<Record<string, string>>(
    Object.fromEntries(projects.map((p) => [p.id, p.slackWebhookUrl]))
  );
  const [saving, setSaving] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [status, setStatus] = useState<Record<string, { type: 'success' | 'error'; message: string }>>({});

  async function save(projectId: string) {
    setSaving(projectId);
    setStatus((prev) => ({ ...prev, [projectId]: undefined as any }));
    try {
      const res = await fetch('/api/v1/projects/slack', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, slackWebhookUrl: webhooks[projectId] }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatus((prev) => ({ ...prev, [projectId]: { type: 'success', message: webhooks[projectId] ? 'Webhook saved' : 'Webhook removed' } }));
      } else {
        setStatus((prev) => ({ ...prev, [projectId]: { type: 'error', message: data.error || 'Failed to save' } }));
      }
    } catch {
      setStatus((prev) => ({ ...prev, [projectId]: { type: 'error', message: 'Network error' } }));
    } finally {
      setSaving(null);
      setTimeout(() => setStatus((prev) => { const n = { ...prev }; delete n[projectId]; return n; }), 4000);
    }
  }

  async function test(projectId: string) {
    setTesting(projectId);
    setStatus((prev) => ({ ...prev, [projectId]: undefined as any }));
    try {
      const res = await fetch('/api/v1/projects/slack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatus((prev) => ({ ...prev, [projectId]: { type: 'success', message: 'Test message sent — check your Slack channel!' } }));
      } else {
        setStatus((prev) => ({ ...prev, [projectId]: { type: 'error', message: data.error || 'Test failed' } }));
      }
    } catch {
      setStatus((prev) => ({ ...prev, [projectId]: { type: 'error', message: 'Network error' } }));
    } finally {
      setTesting(null);
      setTimeout(() => setStatus((prev) => { const n = { ...prev }; delete n[projectId]; return n; }), 5000);
    }
  }

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      {/* Setup instructions */}
      <div className="card p-6">
        <h3 className="text-sm font-semibold mb-3" style={{ fontFamily: 'var(--font-heading)' }}>How to set up</h3>
        <ol className="flex flex-col gap-2.5 text-[13px]" style={{ color: 'var(--text-muted)' }}>
          <li className="flex gap-2.5">
            <span className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0" style={{ background: 'var(--tag-bg)', color: 'var(--tag-text)' }}>1</span>
            <span>Go to your Slack workspace &rarr; <strong>Apps</strong> &rarr; search <strong>Incoming Webhooks</strong> and add it</span>
          </li>
          <li className="flex gap-2.5">
            <span className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0" style={{ background: 'var(--tag-bg)', color: 'var(--tag-text)' }}>2</span>
            <span>Choose the channel where you want Isotropic notifications</span>
          </li>
          <li className="flex gap-2.5">
            <span className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0" style={{ background: 'var(--tag-bg)', color: 'var(--tag-text)' }}>3</span>
            <span>Copy the webhook URL (starts with <code style={{ background: 'var(--bg)', padding: '1px 4px', borderRadius: 4, fontSize: 11 }}>https://hooks.slack.com/...</code>)</span>
          </li>
          <li className="flex gap-2.5">
            <span className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0" style={{ background: 'var(--tag-bg)', color: 'var(--tag-text)' }}>4</span>
            <span>Paste it below for your project and hit <strong>Save</strong></span>
          </li>
        </ol>
      </div>

      {/* What gets notified */}
      <div className="card p-6">
        <h3 className="text-sm font-semibold mb-3" style={{ fontFamily: 'var(--font-heading)' }}>What you&apos;ll get notified about</h3>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <span className="text-[14px]">💬</span>
            <span className="text-[13px]"><strong>New feedback &amp; support</strong> — when someone submits via the widget</span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-[14px]">↩️</span>
            <span className="text-[13px]"><strong>Support replies</strong> — when your team replies to a support thread</span>
          </div>
        </div>
      </div>

      {/* Per-project webhook config */}
      {projects.map((p) => {
        const isConnected = !!p.slackWebhookUrl;
        const currentValue = webhooks[p.id] || '';
        const hasChanged = currentValue !== p.slackWebhookUrl;
        const st = status[p.id];

        return (
          <div key={p.id} className="card p-6">
            <div className="flex items-center gap-2 mb-4">
              <h3 className="text-sm font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>{p.name}</h3>
              <span
                className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                style={{
                  background: isConnected ? '#DCFCE7' : 'var(--pill-gray-bg)',
                  color: isConnected ? '#166534' : 'var(--pill-gray-text)',
                }}
              >
                {isConnected ? 'Connected' : 'Not connected'}
              </span>
            </div>

            <div className="flex gap-2">
              <input
                type="url"
                value={currentValue}
                onChange={(e) => setWebhooks((prev) => ({ ...prev, [p.id]: e.target.value }))}
                placeholder="https://hooks.slack.com/services/..."
                className="flex-1 text-[13px] rounded-lg"
                style={{
                  padding: '10px 12px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg)',
                  outline: 'none',
                  fontFamily: 'ui-monospace, monospace',
                  fontSize: 12,
                }}
              />
              <button
                onClick={() => save(p.id)}
                disabled={saving === p.id || !hasChanged}
                className="px-4 py-2 rounded-lg text-[13px] font-medium text-white"
                style={{
                  background: hasChanged ? 'var(--accent)' : '#ccc',
                  border: 'none',
                  cursor: hasChanged ? 'pointer' : 'default',
                  opacity: saving === p.id ? 0.5 : 1,
                }}
              >
                {saving === p.id ? '...' : 'Save'}
              </button>
            </div>

            {isConnected && (
              <button
                onClick={() => test(p.id)}
                disabled={testing === p.id || hasChanged}
                className="mt-3 text-[12px] font-medium px-3 py-1.5 rounded-lg transition-all"
                style={{
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  cursor: testing === p.id || hasChanged ? 'default' : 'pointer',
                  color: 'var(--text-muted)',
                  opacity: testing === p.id || hasChanged ? 0.5 : 1,
                }}
              >
                {testing === p.id ? 'Sending...' : 'Send test message'}
              </button>
            )}

            {st && (
              <div
                className="mt-3 text-[12px] font-medium px-3 py-2 rounded-lg flex items-center gap-1.5"
                style={{
                  background: st.type === 'success' ? '#DCFCE7' : '#FEE2E2',
                  color: st.type === 'success' ? '#166534' : '#991B1B',
                }}
              >
                {st.type === 'success' ? (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.2" /><path d="M3.5 6.5L5 8L8.5 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                ) : (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.2" /><path d="M6 3.5v3.5M6 8.5v.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>
                )}
                {st.message}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
