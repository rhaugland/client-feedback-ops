'use client';

import { useState } from 'react';

interface ProviderState {
  connected: boolean;
  email: string | null;
  lastSyncAt: string | null;
}

function ProviderCard({
  name,
  icon,
  provider,
  authUrl,
  disconnectUrl,
  syncUrl,
}: {
  name: string;
  icon: React.ReactNode;
  provider: ProviderState;
  authUrl: string;
  disconnectUrl: string;
  syncUrl: string;
}) {
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);

  async function handleSync() {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await fetch(syncUrl, { method: 'POST' });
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
    if (!confirm(`Disconnect ${name}? Your synced emails will remain in Two Cents but no new emails will sync.`)) return;
    await fetch(disconnectUrl, { method: 'POST' });
    window.location.reload();
  }

  if (!provider.connected) {
    return (
      <div className="card p-6 flex items-center gap-4">
        <div className="flex-shrink-0">{icon}</div>
        <div className="flex-1">
          <h3 className="text-sm font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>{name}</h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Not connected</p>
        </div>
        <a
          href={authUrl}
          className="px-4 py-2 rounded-lg text-sm font-medium no-underline"
          style={{ background: 'var(--accent)', color: '#fff' }}
        >
          Connect
        </a>
      </div>
    );
  }

  return (
    <div className="card p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-shrink-0">{icon}</div>
        <div className="flex-1">
          <p className="text-sm font-medium">{provider.email}</p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {provider.lastSyncAt
              ? `Last synced ${new Date(provider.lastSyncAt).toLocaleString()}`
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

export function EmailSettings({ gmail, outlook }: { gmail: ProviderState; outlook: ProviderState }) {
  const gmailIcon = (
    <svg width="32" height="32" viewBox="0 0 48 48" style={{ display: 'block' }}>
      <path d="M6 12l18 12 18-12v24H6V12z" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinejoin="round" />
      <path d="M6 12h36L24 26 6 12z" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );

  const outlookIcon = (
    <svg width="32" height="32" viewBox="0 0 48 48" style={{ display: 'block' }}>
      <rect x="6" y="10" width="36" height="28" rx="3" fill="none" stroke="#0078D4" strokeWidth="2" />
      <path d="M6 14l18 10 18-10" fill="none" stroke="#0078D4" strokeWidth="2" />
    </svg>
  );

  return (
    <div className="flex flex-col gap-4">
      <ProviderCard
        name="Gmail"
        icon={gmailIcon}
        provider={gmail}
        authUrl="/api/v1/gmail/auth"
        disconnectUrl="/api/v1/gmail/disconnect"
        syncUrl="/api/v1/gmail/sync"
      />
      <ProviderCard
        name="Microsoft 365"
        icon={outlookIcon}
        provider={outlook}
        authUrl="/api/v1/outlook/auth"
        disconnectUrl="/api/v1/outlook/disconnect"
        syncUrl="/api/v1/outlook/sync"
      />
    </div>
  );
}
