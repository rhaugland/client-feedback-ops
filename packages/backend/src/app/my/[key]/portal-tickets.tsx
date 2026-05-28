'use client';

import { useState, useEffect, useRef } from 'react';

export interface PortalTicket {
  id: string;
  ticketName: string;
  preview: string;
  stage: string;
  position: number;
  replyToken: string | null;
  createdAt: string;
  completedAt?: string | null;
  watchers: string[];
}

const STAGE_COLORS: Record<string, string> = {
  working: 'var(--accent, #9B7ED8)',
  pondering: '#D4956B',
  completed: '#B4A0D6',
};

const EMAIL_STORAGE_KEY = 'tc_portal_email';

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
  tickets: initialTickets,
  total,
  trackToken,
  accent,
  apiKey,
  userEmail,
  onEmailChange,
}: {
  tickets: PortalTicket[];
  total: number;
  trackToken: string | null;
  accent: string;
  apiKey: string;
  userEmail: string;
  onEmailChange: (email: string) => void;
}) {
  const [tickets, setTickets] = useState(initialTickets);
  const [search, setSearch] = useState('');
  const [myOnly, setMyOnly] = useState(false);

  const normalizedEmail = userEmail.toLowerCase();

  async function watchTicket(ticketId: string, email: string, watch: boolean) {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) return;

    // Save email globally for future use
    onEmailChange(trimmed);

    // Optimistic update
    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              watchers: watch
                ? [...t.watchers.filter((e) => e !== trimmed), trimmed]
                : t.watchers.filter((e) => e !== trimmed),
            }
          : t,
      ),
    );

    try {
      await fetch('/api/v1/portal/watch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: apiKey, feedbackId: ticketId, email: trimmed, watch }),
      });
    } catch {
      // Revert on failure
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                watchers: watch
                  ? t.watchers.filter((e) => e !== trimmed)
                  : [...t.watchers, trimmed],
              }
            : t,
        ),
      );
    }
  }

  if (initialTickets.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '48px 24px', color: '#8A8580' }}>
        <p style={{ fontSize: 15 }}>No tickets yet.</p>
      </div>
    );
  }

  const query = search.toLowerCase();
  let filtered = query
    ? tickets.filter((t) => t.ticketName.toLowerCase().includes(query) || t.preview.toLowerCase().includes(query))
    : tickets;

  if (myOnly && normalizedEmail) {
    filtered = filtered.filter(
      (t) => t.watchers.includes(normalizedEmail) || (trackToken && t.replyToken === trackToken),
    );
  }

  // Group by stage
  const working = filtered.filter((t) => t.stage === 'working');
  const pondering = filtered.filter((t) => t.stage === 'pondering');
  const completed = filtered.filter((t) => t.stage === 'completed');

  const groups = [
    { label: 'Working on it', icon: '\u2692', tickets: working, defaultOpen: true },
    { label: 'Up next', icon: '\u2026', tickets: pondering, defaultOpen: true },
    { label: 'Completed', icon: '\u2713', tickets: completed, defaultOpen: false },
  ];

  const myCount = normalizedEmail
    ? tickets.filter((t) => t.watchers.includes(normalizedEmail) || (trackToken && t.replyToken === trackToken)).length
    : 0;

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
        {normalizedEmail && (
          <button
            onClick={() => setMyOnly(!myOnly)}
            style={{
              fontSize: 12,
              fontWeight: 600,
              padding: '6px 12px',
              border: `1.5px solid ${myOnly ? accent : '#EDE9E4'}`,
              borderRadius: 99,
              background: myOnly ? accent : '#fff',
              color: myOnly ? '#fff' : '#8A8580',
              cursor: 'pointer',
              fontFamily: 'inherit',
              whiteSpace: 'nowrap',
              transition: 'all 0.15s',
            }}
          >
            My tickets{myCount > 0 ? ` (${myCount})` : ''}
          </button>
        )}
        <p style={{ fontSize: 12, color: '#8A8580', whiteSpace: 'nowrap', flexShrink: 0 }}>
          {total} in queue
        </p>
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '32px 24px', color: '#8A8580' }}>
          <p style={{ fontSize: 13 }}>
            {myOnly ? 'No tickets you are watching.' : `No tickets match \u201C${search}\u201D`}
          </p>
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
            userEmail={normalizedEmail}
            onWatch={watchTicket}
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
  userEmail,
  onWatch,
}: {
  label: string;
  icon: string;
  tickets: PortalTicket[];
  trackToken: string | null;
  accent: string;
  defaultOpen: boolean;
  userEmail: string;
  onWatch: (ticketId: string, email: string, watch: boolean) => void;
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
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              trackToken={trackToken}
              accent={accent}
              userEmail={userEmail}
              onWatch={onWatch}
            />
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
  userEmail,
  onWatch,
}: {
  ticket: PortalTicket;
  trackToken: string | null;
  accent: string;
  userEmail: string;
  onWatch: (ticketId: string, email: string, watch: boolean) => void;
}) {
  const stageColor = STAGE_COLORS[ticket.stage] || accent;
  const isTracked = trackToken && ticket.replyToken === trackToken;
  const isWatching = userEmail ? ticket.watchers.includes(userEmail) : false;
  const isMine = isTracked || isWatching;

  const [showEmailInput, setShowEmailInput] = useState(false);
  const [localEmail, setLocalEmail] = useState(userEmail);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showEmailInput && inputRef.current) {
      inputRef.current.focus();
    }
  }, [showEmailInput]);

  // Update local email when global email changes
  useEffect(() => {
    setLocalEmail(userEmail);
  }, [userEmail]);

  function handleNotifyClick() {
    if (userEmail) {
      // Already have email, toggle watch directly
      onWatch(ticket.id, userEmail, !isWatching);
    } else {
      // Show inline email input
      setShowEmailInput(true);
    }
  }

  function handleEmailSubmit() {
    const trimmed = localEmail.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) return;
    onWatch(ticket.id, trimmed, true);
    setShowEmailInput(false);
  }

  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 12,
        padding: '14px 16px',
        border: '1px solid #EDE9E4',
        borderLeft: `4px solid ${stageColor}`,
        outline: isMine ? `2px solid ${accent}` : 'none',
        outlineOffset: isMine ? -1 : 0,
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            onClick={handleNotifyClick}
            title={isWatching ? 'Stop watching' : 'Get notified of updates'}
            style={{
              display: 'flex', alignItems: 'center', gap: 4,
              fontSize: 11, fontWeight: 500,
              padding: '3px 8px', borderRadius: 99,
              border: `1px solid ${isWatching ? accent : '#EDE9E4'}`,
              background: isWatching ? `${accent}12` : 'transparent',
              color: isWatching ? accent : '#B0ACA7',
              cursor: 'pointer', fontFamily: 'inherit',
              transition: 'all 0.15s',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
              {isWatching ? (
                <>
                  <path d="M1 8s3-5.5 7-5.5S15 8 15 8s-3 5.5-7 5.5S1 8 1 8z" stroke="currentColor" strokeWidth="1.3" />
                  <circle cx="8" cy="8" r="2.5" fill="currentColor" />
                </>
              ) : (
                <>
                  <rect x="1.5" y="4" width="13" height="9" rx="2" stroke="currentColor" strokeWidth="1.2" />
                  <path d="M1.5 6l6.5 3.5L14.5 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                </>
              )}
            </svg>
            {isWatching ? 'Watching' : 'Notify me'}
          </button>
          <span style={{ fontSize: 11, color: '#B0ACA7' }}>
            {timeAgo(ticket.createdAt)}
          </span>
        </div>
      </div>

      {/* Inline email input */}
      {showEmailInput && (
        <div style={{
          display: 'flex', gap: 6, marginTop: 10,
          padding: '8px 10px', background: '#FAF8F5', borderRadius: 8,
          border: '1px solid #EDE9E4',
        }}>
          <input
            ref={inputRef}
            type="email"
            value={localEmail}
            onChange={(e) => setLocalEmail(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleEmailSubmit()}
            placeholder="your@email.com"
            style={{
              flex: 1, fontSize: 12, padding: '6px 8px',
              border: '1px solid #EDE9E4', borderRadius: 6,
              background: '#fff', outline: 'none', fontFamily: 'inherit',
              color: '#2D2A26',
            }}
          />
          <button
            onClick={handleEmailSubmit}
            style={{
              fontSize: 11, fontWeight: 600, padding: '6px 12px',
              border: 'none', borderRadius: 6,
              background: accent, color: '#fff',
              cursor: 'pointer', fontFamily: 'inherit',
              whiteSpace: 'nowrap',
            }}
          >
            Watch
          </button>
          <button
            onClick={() => setShowEmailInput(false)}
            style={{
              fontSize: 11, padding: '6px 8px',
              border: '1px solid #EDE9E4', borderRadius: 6,
              background: '#fff', color: '#8A8580',
              cursor: 'pointer', fontFamily: 'inherit',
            }}
          >
            Cancel
          </button>
        </div>
      )}

      {isMine && (
        <span
          style={{
            position: 'absolute', top: -8, right: 12,
            fontSize: 10, fontWeight: 700, padding: '2px 8px',
            borderRadius: 99, background: accent, color: '#fff',
          }}
        >
          {isTracked ? 'Your ticket' : 'Watching'}
        </span>
      )}
    </div>
  );
}
