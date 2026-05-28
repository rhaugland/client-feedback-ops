'use client';

import { useState } from 'react';

export interface PortalTicket {
  id: string;
  ticketName: string;
  preview: string;
  stage: string;
  position: number;
  replyToken: string | null;
  createdAt: string;
  completedAt?: string | null;
}

const STAGE_COLORS: Record<string, string> = {
  working: 'var(--accent, #9B7ED8)',
  pondering: '#D4956B',
  completed: '#B4A0D6',
};

const STAGE_LABELS: Record<string, string> = {
  working: 'Working',
  pondering: 'Pondering',
  completed: 'Completed',
};

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

export function PortalTickets({
  tickets,
  total,
  trackToken,
  accent,
}: {
  tickets: PortalTicket[];
  total: number;
  trackToken: string | null;
  accent: string;
}) {
  const [search, setSearch] = useState('');

  if (tickets.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '48px 24px', color: '#8A8580' }}>
        <p style={{ fontSize: 15 }}>No tickets yet.</p>
      </div>
    );
  }

  const query = search.toLowerCase();
  const filtered = query
    ? tickets.filter((t) => t.ticketName.toLowerCase().includes(query) || t.preview.toLowerCase().includes(query))
    : tickets;

  // Group by stage
  const working = filtered.filter((t) => t.stage === 'working');
  const pondering = filtered.filter((t) => t.stage === 'pondering');
  const completed = filtered.filter((t) => t.stage === 'completed');

  const groups: { label: string; icon: string; tickets: PortalTicket[]; defaultOpen: boolean }[] = [
    { label: 'Working on it', icon: '\u2692', tickets: working, defaultOpen: true },
    { label: 'Up next', icon: '\u2026', tickets: pondering, defaultOpen: true },
    { label: 'Completed', icon: '\u2713', tickets: completed, defaultOpen: false },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
            <circle cx="7" cy="7" r="5.5" stroke="#B0ACA7" strokeWidth="1.3" />
            <path d="M11 11l3.5 3.5" stroke="#B0ACA7" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tickets..."
            style={{
              width: '100%',
              fontSize: 13,
              padding: '8px 10px 8px 30px',
              border: '1px solid #EDE9E4',
              borderRadius: 8,
              background: '#fff',
              outline: 'none',
              fontFamily: 'inherit',
              color: '#2D2A26',
            }}
          />
        </div>
        <p style={{ fontSize: 12, color: '#8A8580', whiteSpace: 'nowrap', flexShrink: 0 }}>
          {total} in queue
        </p>
      </div>
      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '32px 24px', color: '#8A8580' }}>
          <p style={{ fontSize: 13 }}>No tickets match &ldquo;{search}&rdquo;</p>
        </div>
      ) : (
        groups.filter((g) => g.tickets.length > 0).map((group) => (
          <TicketGroup
            key={group.label}
            label={group.label}
            icon={group.icon}
            tickets={group.tickets}
            trackToken={trackToken}
            accent={accent}
            defaultOpen={group.defaultOpen}
          />
        ))
      )}
    </div>
  );
}

function TicketGroup({
  label,
  icon,
  tickets,
  trackToken,
  accent,
  defaultOpen,
}: {
  label: string;
  icon: string;
  tickets: PortalTicket[];
  trackToken: string | null;
  accent: string;
  defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        style={{
          display: 'flex', alignItems: 'center', gap: 8, width: '100%',
          padding: '10px 4px', background: 'none', border: 'none', cursor: 'pointer',
          fontFamily: 'inherit',
        }}
      >
        <svg
          width="10" height="10" viewBox="0 0 10 10" fill="none"
          style={{ transform: open ? 'rotate(90deg)' : '', transition: 'transform 0.15s', flexShrink: 0 }}
        >
          <path d="M3 1l5 4-5 4" stroke="#8A8580" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span style={{ fontSize: 12, fontWeight: 700, color: '#8A8580', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          {icon} {label}
        </span>
        <span style={{ fontSize: 11, color: '#B0ACA7', fontWeight: 500 }}>
          ({tickets.length})
        </span>
      </button>
      {open && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingBottom: 8 }}>
          {tickets.map((ticket) => (
            <TicketCard key={ticket.id} ticket={ticket} trackToken={trackToken} accent={accent} />
          ))}
        </div>
      )}
    </div>
  );
}

function TicketCard({
  ticket,
  trackToken,
  accent,
}: {
  ticket: PortalTicket;
  trackToken: string | null;
  accent: string;
}) {
  const stageColor = STAGE_COLORS[ticket.stage] || accent;
  const isTracked = trackToken && ticket.replyToken === trackToken;

  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 12,
        padding: '14px 16px',
        border: '1px solid #EDE9E4',
        borderLeft: `4px solid ${stageColor}`,
        outline: isTracked ? `2px solid ${accent}` : 'none',
        outlineOffset: isTracked ? -1 : 0,
        position: 'relative',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
        <span style={{ fontSize: 14, fontWeight: 600, color: '#2D2A26', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {ticket.ticketName}
        </span>
      </div>
      <p style={{ fontSize: 12, color: '#8A8580', marginBottom: 6, lineHeight: '1.4' }}>
        {ticket.preview}{ticket.preview.length >= 80 ? '...' : ''}
      </p>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: stageColor }}>
          {ticket.stage === 'completed' ? 'Done' : `#${ticket.position} in line`}
        </span>
        <span style={{ fontSize: 11, color: '#B0ACA7' }}>
          {timeAgo(ticket.createdAt)}
        </span>
      </div>
      {isTracked && (
        <span
          style={{
            position: 'absolute', top: -8, right: 12,
            fontSize: 10, fontWeight: 700, padding: '2px 8px',
            borderRadius: 99, background: accent, color: '#fff',
          }}
        >
          Your ticket
        </span>
      )}
    </div>
  );
}
