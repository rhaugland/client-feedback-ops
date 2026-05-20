'use client';

import { useState } from 'react';

export function GmailSettings({
  connected,
  email,
  lastSyncAt,
}: {
  connected: boolean;
  email: string | null;
  lastSyncAt: string | null;
}) {
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);

  async function handleSync() {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await fetch('/api/v1/gmail/sync', { method: 'POST' });
      const data = await res.json();
      const total = data.synced?.reduce((s: number, r: any) => s + r.processed, 0) || 0;
      setSyncResult(`Synced ${total} new message${total !== 1 ? 's' : ''}`);
    } catch {
      setSyncResult('Sync failed. Please try again.');
    } finally {
      setSyncing(false);
    }
  }

  async function handleDisconnect() {
    if (!confirm('Disconnect Gmail? Your synced emails will remain in Two Cents but no new emails will sync.')) return;
    await fetch('/api/v1/gmail/disconnect', { method: 'POST' });
    window.location.reload();
  }

  if (!connected) {
    return (
      <div className="card p-8 text-center">
        <div className="text-4xl mb-4">
          <svg width="48" height="48" viewBox="0 0 48 48" style={{ margin: '0 auto' }}>
            <path d="M6 12l18 12 18-12v24H6V12z" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinejoin="round" />
            <path d="M6 12h36L24 26 6 12z" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinejoin="round" />
          </svg>
        </div>
        <h2 className="text-lg font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Connect your Email
        </h2>
        <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
          See all your email in the Two Cents inbox. Reply, assign, stage, and track — all in one place.
        </p>
        <a
          href="/api/v1/gmail/auth"
          className="inline-block px-6 py-2.5 rounded-lg text-sm font-medium no-underline"
          style={{ background: 'var(--accent)', color: '#fff' }}
        >
          Connect Gmail
        </a>
      </div>
    );
  }

  return (
    <div className="card p-6">
      <div className="flex items-center gap-3 mb-6">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold"
          style={{ background: '#DCFCE7', color: '#166534' }}
        >
          {email?.[0]?.toUpperCase() || 'G'}
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium">{email}</p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {lastSyncAt
              ? `Last synced ${new Date(lastSyncAt).toLocaleString()}`
              : 'Never synced'}
          </p>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          disabled
          className="px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2"
          style={{ background: '#16A34A', color: '#fff', cursor: 'default' }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M3 7l3 3 5-5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Connected
        </button>
        <button
          onClick={handleDisconnect}
          className="px-4 py-2 rounded-lg text-sm font-semibold"
          style={{ background: '#DC2626', color: '#fff' }}
        >
          Disconnect
        </button>
        <button
          onClick={handleSync}
          disabled={syncing}
          className="px-4 py-2 rounded-lg text-sm font-medium transition-opacity"
          style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-muted)', opacity: syncing ? 0.6 : 1 }}
        >
          {syncing ? 'Syncing...' : 'Sync now'}
        </button>
      </div>

      {syncResult && (
        <p className="text-xs mt-3" style={{ color: 'var(--text-muted)' }}>
          {syncResult}
        </p>
      )}
    </div>
  );
}
