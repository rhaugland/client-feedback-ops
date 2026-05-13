'use client';

import { useState } from 'react';

interface PortalProject {
  id: string;
  name: string;
  apiKeyPublic: string;
}

export function ClientPortalContent({
  projects,
  appUrl,
  viewStats = {},
}: {
  projects: PortalProject[];
  appUrl: string;
  viewStats?: Record<string, Record<string, { total: number; unique: number }>>;
}) {
  const [selectedId, setSelectedId] = useState(projects[0]?.id || '');
  const selected = projects.find((p) => p.id === selectedId) || projects[0];

  if (!selected) return null;

  const portalUrl = `${appUrl}/my/${selected.apiKeyPublic}`;
  const roadmapUrl = `${appUrl}/roadmap/${selected.apiKeyPublic}`;
  const changelogUrl = `${appUrl}/changelog/${selected.apiKeyPublic}`;

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Client Portals
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Your users can track their submissions, see what&apos;s shipped, and vote on the roadmap — no login needed.
        </p>
      </div>

      {/* Project toggle */}
      {projects.length > 1 && (
        <div className="flex gap-1 mb-6 p-1 rounded-lg" style={{ background: 'var(--card-bg, #FAF8F5)', border: '1px solid var(--border)', width: 'fit-content' }}>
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {([
          { key: 'dashboard', label: 'My Dashboard', url: portalUrl, icon: '\u{1F4CB}' },
          { key: 'roadmap', label: 'Public Roadmap', url: roadmapUrl, icon: '\u{1F5FA}\uFE0F' },
          { key: 'changelog', label: 'Changelog', url: changelogUrl, icon: '\u{1F680}' },
        ] as const).map((portal) => {
          const stats = viewStats[selected.id]?.[portal.key] || { total: 0, unique: 0 };
          return (
            <a
              key={portal.key}
              href={portal.url}
              target="_blank"
              rel="noopener"
              className="card p-5 no-underline transition-all hover:shadow-md"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{portal.icon}</span>
                  <h3 className="text-[13px] font-semibold">{portal.label}</h3>
                </div>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ opacity: 0.3 }}>
                  <path d="M4 1h9v9M13 1L5 9" stroke="var(--text-muted)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="flex items-end gap-4">
                <div>
                  <p className="text-2xl font-bold" style={{ fontFamily: 'var(--font-heading)' }}>
                    {stats.total}
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    total views
                  </p>
                </div>
                <div>
                  <p className="text-lg font-bold" style={{ color: 'var(--accent)' }}>
                    {stats.unique}
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    unique visitors
                  </p>
                </div>
              </div>
            </a>
          );
        })}
      </div>

      <div className="card p-5">
        <h3 className="text-sm font-semibold mb-3">Share with your users</h3>
        <div className="flex flex-col gap-3">
          <ShareLink label="My Dashboard" url={portalUrl} />
          <ShareLink label="Public Roadmap" url={roadmapUrl} />
          <ShareLink label="Changelog" url={changelogUrl} />
        </div>
      </div>

      <p className="text-xs mt-4 text-center" style={{ color: 'var(--text-muted)' }}>
        When users click &ldquo;Your Dashboard&rdquo; in the widget, they&apos;re taken to the My Dashboard page.
      </p>
    </>
  );
}

function ShareLink({ label, url }: { label: string; url: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <div>
      <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--text-muted)' }}>{label}</label>
      <div className="flex items-center gap-2">
        <code className="text-xs flex-1 p-2 rounded" style={{ background: 'var(--bg)', border: '1px solid var(--border)', wordBreak: 'break-all' }}>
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
