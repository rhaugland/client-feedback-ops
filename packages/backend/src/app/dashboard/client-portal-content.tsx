'use client';

import { useState } from 'react';
import { PortalBook } from '@/app/my/[key]/portal-book';

interface PortalProject {
  id: string;
  name: string;
  apiKeyPublic: string;
  logoUrl: string | null;
  brandColors: { primary?: string } | null;
  createdAt: string;
}

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getUTCDay();
  const diff = day === 0 ? 6 : day - 1;
  d.setUTCDate(d.getUTCDate() - diff);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

function formatMonday(date: Date): string {
  return date.toISOString().split('T')[0];
}

function generateWeeks(createdAt: string): string[] {
  const now = new Date();
  const currentMonday = getMonday(now);
  const firstMonday = getMonday(new Date(createdAt));

  const weeks: string[] = [];
  const cursor = new Date(currentMonday);
  while (cursor >= firstMonday) {
    weeks.push(formatMonday(cursor));
    cursor.setUTCDate(cursor.getUTCDate() - 7);
  }

  return weeks; // newest first
}

export function ClientPortalContent({
  projects,
  appUrl,
}: {
  projects: PortalProject[];
  appUrl: string;
}) {
  const [selectedId, setSelectedId] = useState(projects[0]?.id || '');
  const selected = projects.find((p) => p.id === selectedId) || projects[0];

  if (!selected) return null;

  const portalUrl = `${appUrl}/my/${selected.apiKeyPublic}`;
  const accent = selected.brandColors?.primary || '#1A7F6D';
  const weeks = generateWeeks(selected.createdAt);

  return (
    <>
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
          Client Portal
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          This is exactly what your clients see. Share the link below to give them access.
        </p>
      </div>

      {/* Share link */}
      <ShareLink url={portalUrl} />

      {/* Project selector */}
      {projects.length > 1 && (
        <div
          className="flex gap-1 mb-6 p-1 rounded-lg"
          style={{
            background: 'var(--card-bg, #FAF8F5)',
            border: '1px solid var(--border)',
            width: 'fit-content',
          }}
        >
          {projects.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedId(p.id)}
              className="px-4 py-2 rounded-md text-[13px] font-medium transition-all"
              style={{
                background: selectedId === p.id ? '#fff' : 'transparent',
                color: selectedId === p.id ? 'var(--accent)' : 'var(--text-muted)',
                border: 'none',
                cursor: 'pointer',
                boxShadow: selectedId === p.id ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}

      {/* Embedded PortalBook — key forces remount on project switch */}
      <div
        style={{
          borderRadius: 12,
          border: '1px solid var(--border)',
          overflow: 'hidden',
          background: '#FAF8F5',
        }}
      >
        <PortalBook
          key={selected.id}
          project={{ name: selected.name, logoUrl: selected.logoUrl }}
          accent={accent}
          apiKey={selected.apiKeyPublic}
          trackToken={null}
          weeks={weeks}
        />
      </div>
    </>
  );
}

function ShareLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="card p-4 mb-6">
      <label className="text-xs font-semibold mb-2 block" style={{ color: 'var(--text-muted)' }}>
        Share this link with your clients — they will see exactly what you see below
      </label>
      <div className="flex items-center gap-2">
        <code
          className="text-xs flex-1 p-2 rounded"
          style={{ background: 'var(--bg)', border: '1px solid var(--border)', wordBreak: 'break-all' }}
        >
          {url}
        </code>
        <button
          onClick={() => {
            navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
          className="px-3 py-2 rounded-lg text-[11px] font-semibold whitespace-nowrap flex-shrink-0"
          style={{
            background: copied ? '#D1FAE5' : 'var(--accent)',
            color: copied ? '#065F46' : '#fff',
            border: 'none',
            cursor: 'pointer',
            transition: 'all 0.15s',
          }}
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
    </div>
  );
}
