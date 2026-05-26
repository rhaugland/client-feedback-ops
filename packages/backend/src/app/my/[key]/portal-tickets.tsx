'use client';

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
  if (tickets.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '48px 24px', color: '#8A8580' }}>
        <p style={{ fontSize: 15 }}>No tickets yet.</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <p style={{ fontSize: 12, color: '#8A8580', marginBottom: 4 }}>
        {total} ticket{total !== 1 ? 's' : ''} in the queue
      </p>
      {tickets.map((ticket) => {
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
      })}
    </div>
  );
}
