'use client';

import { useState } from 'react';
import { PortalTabs } from '@/app/my/[key]/portal-tabs';
import type { SentimentItem, ActivityStats, PortalTicketFull } from '@/app/my/[key]/portal-dashboard';
import type { PortalTicket } from '@/app/my/[key]/portal-tickets';

interface PortalProject {
  id: string;
  name: string;
  apiKeyPublic: string;
  logoUrl: string | null;
  brandColors: { primary?: string } | null;
  createdAt: string;
}

export interface ProjectPortalData {
  avgSentiment: number;
  sentimentItems: SentimentItem[];
  activity: ActivityStats;
  outstandingTickets: PortalTicketFull[];
  pastTickets: PortalTicketFull[];
  tickets: PortalTicket[];
  totalInQueue: number;
}

function weekCount(createdAt: string): number {
  const now = new Date();
  const d = new Date(createdAt);
  const diffMs = now.getTime() - d.getTime();
  return Math.max(1, Math.ceil(diffMs / (7 * 24 * 60 * 60 * 1000)));
}

export function ClientPortalContent({
  projects,
  appUrl,
  portalDataByProject,
}: {
  projects: PortalProject[];
  appUrl: string;
  portalDataByProject: Record<string, ProjectPortalData>;
}) {
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const activeProject = activeProjectId
    ? projects.find((p) => p.id === activeProjectId) || null
    : null;

  // Detail view — embedded portal dashboard
  if (activeProject) {
    const accent = activeProject.brandColors?.primary || '#9B7ED8';
    const portalUrl = `${appUrl}/my/${activeProject.apiKeyPublic}`;
    const data = portalDataByProject[activeProject.id];

    return (
      <>
        {/* Back + share row */}
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={() => setActiveProjectId(null)}
            className="flex items-center gap-1.5 text-[13px] font-medium transition-all"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-muted)',
              padding: '4px 0',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            All Portals
          </button>
          <span style={{ color: 'var(--border)' }}>/</span>
          <span className="text-[13px] font-semibold" style={{ color: 'var(--text)' }}>
            {activeProject.name}
          </span>
          <ShareButton url={portalUrl} />
        </div>

        {/* Embedded PortalTabs */}
        <div
          style={{
            borderRadius: 12,
            border: '1px solid var(--border)',
            overflow: 'hidden',
            background: '#FAF8F5',
            padding: '24px 16px',
          }}
        >
          <PortalTabs
            key={activeProject.id}
            project={{ name: activeProject.name, logoUrl: activeProject.logoUrl }}
            accent={accent}
            apiKey={activeProject.apiKeyPublic}
            trackToken={null}
            avgSentiment={data?.avgSentiment || 0}
            sentimentItems={data?.sentimentItems || []}
            activity={data?.activity || { totalSubmitted: 0, totalResolved: 0, featuresBuilt: 0, avgResolutionDays: 0 }}
            outstandingTickets={data?.outstandingTickets || []}
            pastTickets={data?.pastTickets || []}
            tickets={data?.tickets || []}
            totalInQueue={data?.totalInQueue || 0}
          />
        </div>
      </>
    );
  }

  // Card grid view
  return (
    <>
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
          Client Portals
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Each project has its own portal your clients can access. Click into one to see exactly what they see.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {projects.map((p) => {
          const accent = p.brandColors?.primary || '#9B7ED8';
          const weeks = weekCount(p.createdAt);
          const portalUrl = `${appUrl}/my/${p.apiKeyPublic}`;
          const data = portalDataByProject[p.id];
          const ticketCount = data ? data.outstandingTickets.length + data.pastTickets.length : 0;

          return (
            <button
              key={p.id}
              onClick={() => setActiveProjectId(p.id)}
              className="card p-5 text-left transition-all"
              style={{
                cursor: 'pointer',
                border: '1px solid var(--border)',
                borderLeft: `4px solid ${accent}`,
                background: 'var(--bg-card)',
              }}
            >
              {/* Project name + logo */}
              <div className="flex items-center gap-3 mb-3">
                {p.logoUrl ? (
                  <img
                    src={p.logoUrl}
                    alt=""
                    style={{ height: 28, width: 28, borderRadius: 6, objectFit: 'cover' }}
                  />
                ) : (
                  <div
                    style={{
                      height: 28,
                      width: 28,
                      borderRadius: 6,
                      background: accent,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 13,
                      fontWeight: 700,
                      color: '#fff',
                    }}
                  >
                    {p.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="text-[15px] font-semibold" style={{ color: 'var(--text)' }}>
                  {p.name}
                </span>
              </div>

              {/* Meta info */}
              <div className="flex items-center gap-3 text-[12px]" style={{ color: 'var(--text-muted)' }}>
                <span>{ticketCount} ticket{ticketCount !== 1 ? 's' : ''}</span>
                <span style={{ color: 'var(--border)' }}>|</span>
                <span>{weeks} week{weeks !== 1 ? 's' : ''}</span>
                <span style={{ color: 'var(--border)' }}>|</span>
                <span style={{ color: 'var(--accent)', fontWeight: 600 }}>View portal</span>
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none" style={{ marginLeft: -4 }}>
                  <path d="M6 3l5 5-5 5" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>

              {/* Portal URL + copy */}
              <div
                className="mt-3 rounded"
                style={{
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                }}
              >
                <div className="flex items-center gap-2 px-2 py-1.5">
                  <span
                    className="text-[11px] flex-1"
                    style={{
                      color: 'var(--text-muted)',
                      wordBreak: 'break-all',
                      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                    }}
                  >
                    {portalUrl}
                  </span>
                  <CopyButton url={portalUrl} />
                </div>
                <p
                  className="text-[10px] px-2 pb-1.5"
                  style={{ color: 'var(--text-muted)', margin: 0, opacity: 0.7 }}
                >
                  Copy this to share with clients
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {projects.length === 0 && (
        <div className="card p-12 text-center">
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            No projects yet. Create one to start sharing updates with your clients.
          </p>
        </div>
      )}
    </>
  );
}

function CopyButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="flex-shrink-0 px-2 py-1 rounded text-[10px] font-semibold transition-all"
      style={{
        background: copied ? '#F3F0FA' : 'var(--accent)',
        color: copied ? '#5B3E9E' : '#fff',
        border: 'none',
        cursor: 'pointer',
      }}
    >
      {copied ? 'Copied!' : 'Copy'}
    </button>
  );
}

function ShareButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all"
      style={{
        background: copied ? '#F3F0FA' : 'var(--accent)',
        color: copied ? '#5B3E9E' : '#fff',
        border: 'none',
        cursor: 'pointer',
      }}
    >
      <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
        <path d="M4 8h8M8 4v8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      {copied ? 'Copied!' : 'Copy Link'}
    </button>
  );
}
