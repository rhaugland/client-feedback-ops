'use client';

import { useState } from 'react';

export function SecretKeySection({ projectId, hasSecret }: { projectId: string; hasSecret: boolean }) {
  const [revealed, setRevealed] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmRegen, setConfirmRegen] = useState(false);

  async function regenerate() {
    setLoading(true);
    const res = await fetch('/api/v1/projects', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: projectId, regenerateSecret: true }),
    });
    if (res.ok) {
      const data = await res.json();
      setRevealed(data.apiKeySecret);
      setConfirmRegen(false);
    }
    setLoading(false);
  }

  return (
    <div>
      <label
        className="block text-xs font-medium uppercase tracking-wider mb-1.5"
        style={{ color: 'var(--text-muted)' }}
      >
        Secret Key
      </label>
      <div
        className="px-3.5 py-2.5 rounded-lg font-mono text-sm flex items-center justify-between"
        style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}
      >
        {revealed ? (
          <span className="select-all">{revealed}</span>
        ) : (
          <span style={{ color: 'var(--text-muted)' }}>sk_••••••••••••••••••••••••</span>
        )}

        <div className="flex items-center gap-2 ml-3">
          {revealed && (
            <button
              onClick={() => setRevealed(null)}
              className="text-xs px-2 py-0.5 rounded"
              style={{ color: 'var(--text-muted)' }}
            >
              Hide
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 mt-2">
        {!confirmRegen ? (
          <button
            onClick={() => setConfirmRegen(true)}
            className="text-xs font-medium px-2.5 py-1 rounded"
            style={{ color: 'var(--pill-red-text)', background: 'var(--pill-red-bg)' }}
          >
            Regenerate secret key
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs" style={{ color: 'var(--pill-red-text)' }}>
              This will invalidate the current key. Are you sure?
            </span>
            <button
              onClick={regenerate}
              disabled={loading}
              className="text-xs font-medium px-2.5 py-1 rounded"
              style={{ color: '#fff', background: 'var(--pill-red-text)', opacity: loading ? 0.5 : 1 }}
            >
              {loading ? 'Regenerating...' : 'Yes, regenerate'}
            </button>
            <button
              onClick={() => setConfirmRegen(false)}
              className="text-xs"
              style={{ color: 'var(--text-muted)' }}
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {revealed && (
        <div
          className="flex items-center gap-2 mt-2 px-3 py-2 rounded-lg text-xs"
          style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0 }}>
            <path d="M8 1.5L1 14h14L8 1.5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M8 6v3M8 11.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          Copy this now — it won't be shown again.
        </div>
      )}

      <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
        The secret key is used to sign webhook payloads. It is never exposed in the widget.
      </p>
    </div>
  );
}

export function AllowedOriginsSection({
  projectId,
  initialOrigins,
}: {
  projectId: string;
  initialOrigins: string[];
}) {
  const [origins, setOrigins] = useState<string[]>(initialOrigins);
  const [newOrigin, setNewOrigin] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save(updated: string[]) {
    setSaving(true);
    setError('');
    const res = await fetch('/api/v1/projects', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: projectId, allowedOrigins: updated }),
    });
    if (res.ok) {
      const data = await res.json();
      setOrigins(data.allowedOrigins || []);
    } else {
      const data = await res.json();
      setError(data.error || 'Failed to update');
    }
    setSaving(false);
  }

  function addOrigin(e: React.FormEvent) {
    e.preventDefault();
    let cleaned = newOrigin.trim();
    if (!cleaned) return;

    // Remove trailing slash
    cleaned = cleaned.replace(/\/+$/, '');

    if (!cleaned.startsWith('http://') && !cleaned.startsWith('https://')) {
      setError('Origin must start with http:// or https://');
      return;
    }
    if (origins.includes(cleaned)) {
      setError('Origin already added');
      return;
    }
    setNewOrigin('');
    save([...origins, cleaned]);
  }

  function removeOrigin(origin: string) {
    save(origins.filter((o) => o !== origin));
  }

  return (
    <div>
      <label
        className="block text-xs font-medium uppercase tracking-wider mb-1.5"
        style={{ color: 'var(--text-muted)' }}
      >
        Allowed Origins
      </label>
      <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
        Restrict which domains can submit feedback using your public key. Leave empty to allow all origins.
      </p>

      {origins.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {origins.map((origin) => (
            <span
              key={origin}
              className="text-xs font-mono px-2.5 py-1 rounded-full flex items-center gap-1.5"
              style={{ background: 'var(--accent-light)', color: 'var(--accent)', border: '1px solid var(--accent)30' }}
            >
              {origin}
              <button
                onClick={() => removeOrigin(origin)}
                disabled={saving}
                style={{ color: 'var(--accent)', fontSize: 12, lineHeight: 1 }}
                title="Remove"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      <form onSubmit={addOrigin} className="flex items-center gap-2">
        <input
          type="text"
          value={newOrigin}
          onChange={(e) => { setNewOrigin(e.target.value); setError(''); }}
          placeholder="https://example.com"
          className="text-xs font-mono px-2.5 py-1.5 rounded flex-1"
          style={{
            border: '1px solid var(--border)',
            outline: 'none',
            background: 'var(--bg)',
            maxWidth: 300,
          }}
        />
        <button
          type="submit"
          disabled={saving || !newOrigin.trim()}
          className="text-xs font-medium px-3 py-1.5 rounded"
          style={{
            background: 'var(--accent)',
            color: '#fff',
            opacity: saving || !newOrigin.trim() ? 0.4 : 1,
          }}
        >
          {saving ? '...' : 'Add'}
        </button>
      </form>

      {error && (
        <p className="text-xs mt-1.5" style={{ color: 'var(--pill-red-text)' }}>{error}</p>
      )}

      {origins.length === 0 && (
        <div
          className="flex items-center gap-2 mt-3 px-3 py-2 rounded-lg text-xs"
          style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0 }}>
            <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.5" />
            <path d="M7 4.5v3M7 9.5v.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          No origin restrictions — any website can submit feedback with your public key. Add your domain(s) for production use.
        </div>
      )}
    </div>
  );
}
