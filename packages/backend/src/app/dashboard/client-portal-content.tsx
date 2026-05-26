'use client';

import { useState } from 'react';

interface PortalProject {
  id: string;
  name: string;
  apiKeyPublic: string;
}

interface StagedItem {
  id: string;
  projectId: string;
  projectName: string;
  type: string;
  category: string | null;
  supportCategory: string | null;
  responses: { primary: string };
  votes: number;
  stage: string;
  tags: string[];
  completedStageAt: string | null;
  createdAt: string;
}

const STAGES = [
  { key: 'working', label: 'Working', color: '#9B7ED8', bg: '#F3F0FA' },
  { key: 'pondering', label: 'Pondering', color: '#D4956B', bg: '#FDF6F0' },
  { key: 'completed', label: 'Completed', color: '#6B9E7D', bg: '#F0F5F2' },
] as const;

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d`;
  return `${Math.floor(days / 30)}mo`;
}

export function ClientPortalContent({
  projects,
  appUrl,
  items = [],
  ticketsByProject = {},
}: {
  projects: PortalProject[];
  appUrl: string;
  items?: StagedItem[];
  ticketsByProject?: Record<string, { tickets: any[]; total: number }>;
}) {
  const [selectedId, setSelectedId] = useState(projects[0]?.id || '');
  const selected = projects.find((p) => p.id === selectedId) || projects[0];

  if (!selected) return null;

  const projectItems = items.filter((i) => i.projectId === selected.id);
  const portalUrl = `${appUrl}/my/${selected.apiKeyPublic}`;
  const projectTickets = ticketsByProject[selected.id] || { tickets: [], total: 0 };

  return (
    <>
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
          Project Board
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          All staged items for your project at a glance.
        </p>
      </div>

      {/* Share link */}
      <ShareLink url={portalUrl} />

      {/* Project selector */}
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

      {/* Stage columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {STAGES.map((stage) => {
          const stageItems = projectItems.filter((i) => i.stage === stage.key);
          return (
            <div key={stage.key}>
              {/* Column header */}
              <div
                className="flex items-center gap-2 mb-3 px-3 py-2 rounded-lg"
                style={{ background: stage.bg }}
              >
                <div
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ background: stage.color }}
                />
                <span className="text-[13px] font-semibold" style={{ color: stage.color }}>
                  {stage.label}
                </span>
                <span
                  className="ml-auto text-[11px] font-bold px-1.5 py-0.5 rounded-full"
                  style={{ background: stage.color, color: '#fff' }}
                >
                  {stageItems.length}
                </span>
              </div>

              {/* Items */}
              <div className="flex flex-col gap-2">
                {stageItems.length === 0 && (
                  <p className="text-[12px] text-center py-6" style={{ color: 'var(--text-muted)' }}>
                    No items
                  </p>
                )}
                {stageItems.map((item) => (
                  <div
                    key={item.id}
                    className="card p-3 transition-all hover:shadow-sm"
                    style={{ borderLeft: `3px solid ${stage.color}` }}
                  >
                    <p className="text-[13px] font-medium mb-1.5 leading-snug" style={{ color: 'var(--text)' }}>
                      {(item.responses.primary || '').slice(0, 120)}
                      {(item.responses.primary || '').length > 120 ? '...' : ''}
                    </p>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="text-[10px] px-1.5 py-0.5 rounded-full font-medium"
                        style={{
                          background: item.type === 'feedback' ? '#F0EBFF' : '#F0F4F9',
                          color: item.type === 'feedback' ? '#7C3AED' : '#92400E',
                        }}
                      >
                        {item.type}
                      </span>
                      {item.category && (
                        <span
                          className="text-[10px] px-1.5 py-0.5 rounded-full font-medium"
                          style={{ background: '#F0EBFF', color: '#7C3AED' }}
                        >
                          {item.category}
                        </span>
                      )}
                      {item.votes > 0 && (
                        <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                          {item.votes} vote{item.votes !== 1 ? 's' : ''}
                        </span>
                      )}
                      <span className="ml-auto text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {timeAgo(item.createdAt)}
                      </span>
                    </div>
                    {item.tags.length > 0 && (
                      <div className="flex gap-1 mt-1.5 flex-wrap">
                        {item.tags.map((tag) => (
                          <span
                            key={tag}
                            className="text-[9px] px-1.5 py-0.5 rounded"
                            style={{ background: 'var(--bg)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Tickets section */}
      {projectTickets.tickets.length > 0 && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold mb-3" style={{ fontFamily: 'var(--font-heading)' }}>
            Tickets ({projectTickets.total} in queue)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {projectTickets.tickets.map((ticket: any) => {
              const stageColor = ticket.stage === 'working' ? 'var(--accent)' : ticket.stage === 'pondering' ? '#D4956B' : '#6B9E7D';
              return (
                <div key={ticket.id} className="card p-3" style={{ borderLeft: `3px solid ${stageColor}` }}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[13px] font-semibold flex-1 truncate">{ticket.ticketName}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full text-white" style={{ background: stageColor }}>
                      {ticket.stage === 'working' ? 'Working' : ticket.stage === 'pondering' ? 'Pondering' : 'Completed'}
                    </span>
                  </div>
                  <p className="text-[11px] mb-1 truncate" style={{ color: 'var(--text-muted)' }}>{ticket.preview}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold" style={{ color: stageColor }}>
                      {ticket.stage === 'completed' ? 'Done' : `#${ticket.position} in line`}
                    </span>
                    <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      {timeAgo(ticket.createdAt)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {projectItems.length === 0 && (
        <p className="text-sm text-center mt-8" style={{ color: 'var(--text-muted)' }}>
          No staged items yet. Move items from your inbox to start tracking them here.
        </p>
      )}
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
