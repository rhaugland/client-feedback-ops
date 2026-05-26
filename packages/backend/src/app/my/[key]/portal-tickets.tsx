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
          <p style={{ fontSize: 13 }}>No tickets match "{search}"</p>
        </div>
      ) : (
      filtered.map((ticket) => {
        const stageColor = STAGE_COLORS[ticket.stage] || accent;
        const isTracked = trackToken && ticket.replyToken === trackToken;

        return (
          <div
            key={ticket.id}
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
            {/* Top row: name + stage pill */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: 14, fontWeight: 600, color: '#2D2A26', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {ticket.ticketName}
              </span>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  padding: '2px 8px',
                  borderRadius: 99,
                  background: stageColor,
                  color: '#fff',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {STAGE_LABELS[ticket.stage] || ticket.stage}
              </span>
            </div>

            {/* Preview text */}
            <p style={{ fontSize: 12, color: '#8A8580', marginBottom: 6, lineHeight: '1.4' }}>
              {ticket.preview}{ticket.preview.length >= 80 ? '...' : ''}
            </p>

            {/* Bottom row: position + date */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: stageColor }}>
                {ticket.stage === 'completed' ? 'Done' : `#${ticket.position} in line`}
              </span>
              <span style={{ fontSize: 11, color: '#B0ACA7' }}>
                {timeAgo(ticket.createdAt)}
              </span>
            </div>

            {/* Tracked badge */}
            {isTracked && (
              <span
                style={{
                  position: 'absolute',
                  top: -8,
                  right: 12,
                  fontSize: 10,
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 99,
                  background: accent,
                  color: '#fff',
                }}
              >
                Your ticket
              </span>
            )}
          </div>
        );
      })
      )}
    </div>
  );
}
