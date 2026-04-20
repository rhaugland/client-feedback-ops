'use client';

import { useState } from 'react';

interface FeedbackItem {
  id: string;
  sentiment: number;
  category: string | null;
  responses: { primary: string };
  votes: number;
  status: string | null;
  cluster: { count: number } | null;
  createdAt: string;
}

const sentimentEmojis = ['', '\u{1F624}', '\u{1F615}', '\u{1F610}', '\u{1F642}', '\u{1F60D}'];

const statusOptions = [
  { value: null, label: 'None' },
  { value: 'waiting', label: 'Waiting' },
  { value: 'in_dev', label: 'In Dev' },
  { value: 'delete', label: 'Delete' },
];

const statusColors: Record<string, { bg: string; color: string }> = {
  waiting: { bg: '#FEF3E2', color: '#B8860B' },
  in_dev: { bg: '#E8F5F2', color: '#1A7F6D' },
  delete: { bg: '#FEE2E2', color: '#DC2626' },
};

export function FeedbackList({ initialFeedback }: { initialFeedback: FeedbackItem[] }) {
  const [items, setItems] = useState(initialFeedback);
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<string | null>(null);

  // Derive unique categories from items
  const categories = Array.from(new Set(items.map((fb) => fb.category).filter(Boolean))) as string[];

  const filtered = items
    .filter((fb) => !filterStatus || fb.status === filterStatus)
    .filter((fb) => !filterCategory || fb.category === filterCategory);

  const sorted = [...filtered].sort((a, b) => b.votes - a.votes);

  async function vote(id: string, direction: 'up' | 'down') {
    const res = await fetch(`/api/v1/feedback/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vote: direction }),
    });
    if (res.ok) {
      const data = await res.json();
      setItems((prev) => prev.map((fb) => (fb.id === id ? { ...fb, votes: data.votes } : fb)));
    }
  }

  async function setStatus(id: string, status: string | null) {
    const res = await fetch(`/api/v1/feedback/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = await res.json();
      setItems((prev) => prev.map((fb) => (fb.id === id ? { ...fb, status: data.status } : fb)));
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Filter:</span>

        {/* Status filters */}
        {(['waiting', 'in_dev', 'delete'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(filterStatus === s ? null : s)}
            className="text-xs font-medium px-2.5 py-1 rounded-full transition-all"
            style={{
              background: filterStatus === s ? statusColors[s].bg : 'transparent',
              color: filterStatus === s ? statusColors[s].color : 'var(--text-muted)',
              border: `1px solid ${filterStatus === s ? statusColors[s].color + '40' : 'var(--border)'}`,
            }}
          >
            {s === 'in_dev' ? 'In Dev' : s === 'waiting' ? 'Waiting' : 'Delete'}
          </button>
        ))}

        {/* Divider */}
        {categories.length > 0 && (
          <span style={{ width: 1, height: 16, background: 'var(--border)', margin: '0 4px' }} />
        )}

        {/* Category filters */}
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilterCategory(filterCategory === cat ? null : cat)}
            className="text-xs font-medium px-2.5 py-1 rounded-full transition-all"
            style={{
              background: filterCategory === cat ? 'var(--accent-light)' : 'transparent',
              color: filterCategory === cat ? 'var(--accent)' : 'var(--text-muted)',
              border: `1px solid ${filterCategory === cat ? 'var(--accent)' + '40' : 'var(--border)'}`,
            }}
          >
            {cat.replace('_', ' ')}
          </button>
        ))}

        {/* Clear */}
        {(filterStatus || filterCategory) && (
          <button
            onClick={() => { setFilterStatus(null); setFilterCategory(null); }}
            className="text-xs px-2 py-1 rounded-full"
            style={{ color: 'var(--text-muted)' }}
          >
            Clear
          </button>
        )}
      </div>

      {/* Delete warning banner */}
      {filterStatus === 'delete' && sorted.length > 0 && (
        <div
          className="rounded-lg px-4 py-3 flex items-center gap-3 text-sm"
          style={{
            background: '#FEE2E2',
            border: '1px solid #FECACA',
            color: '#991B1B',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
            <path d="M8 1.5L1 14h14L8 1.5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M8 6v3M8 11.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          Items in this list will be permanently deleted in 24 hours unless moved to a different status.
        </div>
      )}

      {sorted.map((fb) => (
        <div
          key={fb.id}
          className="card p-5"
          style={{
            opacity: fb.status === 'delete' ? 0.5 : 1,
            transition: 'opacity 0.2s',
          }}
        >
          <div className="flex items-start gap-4">
            {/* Vote column */}
            <div className="flex flex-col items-center gap-0.5 pt-0.5" style={{ minWidth: 36 }}>
              <button
                onClick={() => vote(fb.id, 'up')}
                className="w-7 h-7 flex items-center justify-center rounded-md transition-colors"
                style={{ color: 'var(--text-muted)' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--accent-light)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M7 3L3 8H11L7 3Z" fill="currentColor" />
                </svg>
              </button>
              <span
                className="text-sm font-semibold tabular-nums"
                style={{ color: fb.votes > 0 ? 'var(--accent)' : fb.votes < 0 ? '#DC2626' : 'var(--text-muted)' }}
              >
                {fb.votes}
              </span>
              <button
                onClick={() => vote(fb.id, 'down')}
                className="w-7 h-7 flex items-center justify-center rounded-md transition-colors"
                style={{ color: 'var(--text-muted)' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#FEE2E2')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M7 11L3 6H11L7 11Z" fill="currentColor" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between mb-2">
                <span className="text-2xl leading-none">
                  {sentimentEmojis[fb.sentiment]}
                </span>
                <div className="flex items-center gap-2">
                  {fb.cluster && fb.cluster.count > 1 && (
                    <span className="badge-cluster">
                      {fb.cluster.count}x duplicate
                    </span>
                  )}
                  {/* Status selector */}
                  <StatusPill id={fb.id} status={fb.status} onChange={setStatus} />
                </div>
              </div>
              <p className="text-sm leading-relaxed mb-2" style={{ color: 'var(--text)' }}>
                {fb.responses.primary}
              </p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {new Date(fb.createdAt).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function StatusPill({ id, status, onChange }: { id: string; status: string | null; onChange: (id: string, status: string | null) => void }) {
  const [open, setOpen] = useState(false);

  const current = statusOptions.find((o) => o.value === status) || statusOptions[0];
  const colors = status ? statusColors[status] : null;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="text-xs font-medium px-2 py-0.5 rounded-full transition-colors"
        style={{
          background: colors?.bg || 'var(--bg)',
          color: colors?.color || 'var(--text-muted)',
          border: `1px solid ${colors?.color || 'var(--border)'}20`,
        }}
      >
        {current.label} <span style={{ fontSize: 9 }}>▾</span>
      </button>
      {open && (
        <div
          className="absolute top-full right-0 mt-1 py-1 rounded-lg z-50 min-w-[100px]"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            boxShadow: 'var(--shadow-lg)',
          }}
        >
          {statusOptions.map((opt) => (
            <button
              key={opt.value || 'none'}
              onClick={() => { onChange(id, opt.value); setOpen(false); }}
              className="w-full text-left px-3 py-1.5 text-xs transition-colors"
              style={{
                color: opt.value ? (statusColors[opt.value]?.color || 'var(--text)') : 'var(--text)',
                background: opt.value === status ? (opt.value ? statusColors[opt.value]?.bg || 'var(--bg)' : 'var(--bg)') : 'transparent',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = opt.value ? (statusColors[opt.value]?.bg || 'var(--bg)') : 'var(--bg)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = opt.value === status ? (opt.value ? statusColors[opt.value]?.bg || 'var(--bg)' : 'var(--bg)') : 'transparent')}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
