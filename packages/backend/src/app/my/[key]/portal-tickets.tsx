'use client';

import { useState, useEffect } from 'react';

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
  const [emailInput, setEmailInput] = useState(userEmail);
  const [emailSaved, setEmailSaved] = useState(!!userEmail);

  // Sync when parent email changes
  useEffect(() => {
    setEmailInput(userEmail);
    setEmailSaved(!!userEmail);
  }, [userEmail]);

  function saveEmail() {
    const val = emailInput.trim().toLowerCase();
    if (!val || !val.includes('@')) return;
    onEmailChange(val);
    setEmailSaved(true);
  }

  function clearEmail() {
    onEmailChange('');
    setEmailInput('');
    setEmailSaved(false);
    setMyOnly(false);
  }

  const normalizedEmail = userEmail.toLowerCase();

  async function toggleWatch(ticketId: string, currentlyWatching: boolean) {
    if (!normalizedEmail) return;
    // Optimistic update
    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              watchers: currentlyWatching
                ? t.watchers.filter((e) => e !== normalizedEmail)
                : [...t.watchers, normalizedEmail],
            }
          : t,
      ),
    );

    try {
      await fetch('/api/v1/portal/watch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: apiKey,
          feedbackId: ticketId,
          email: normalizedEmail,
          watch: !currentlyWatching,
        }),
      });
    } catch {
      // Revert on failure
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                watchers: currentlyWatching
                  ? [...t.watchers, normalizedEmail]
                  : t.watchers.filter((e) => e !== normalizedEmail),
              }
            : t,
        ),
      );
    }
  }

  if (initialTickets.length === 0) {
    return (
      <div>
        <EmailBar
          emailInput={emailInput}
          emailSaved={emailSaved}
          accent={accent}
          onInputChange={setEmailInput}
          onSave={saveEmail}
          onClear={clearEmail}
        />
        <div style={{ textAlign: 'center', padding: '48px 24px', color: '#8A8580' }}>
          <p style={{ fontSize: 15 }}>No tickets yet.</p>
        </div>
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
      <EmailBar
        emailInput={emailInput}
        emailSaved={emailSaved}
        accent={accent}
        onInputChange={setEmailInput}
        onSave={saveEmail}
        onClear={clearEmail}
      />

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
            onToggleWatch={toggleWatch}
          />
        ))
      )}
    </div>
  );
}

function EmailBar({
  emailInput,
  emailSaved,
  accent,
  onInputChange,
  onSave,
  onClear,
}: {
  emailInput: string;
  emailSaved: boolean;
  accent: string;
  onInputChange: (v: string) => void;
  onSave: () => void;
  onClear: () => void;
}) {
  if (emailSaved) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '10px 14px', background: '#FAF8F5', borderRadius: 10,
        border: '1px solid #EDE9E4', marginBottom: 4,
      }}>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
          <rect x="1.5" y="3" width="13" height="10" rx="2" stroke={accent} strokeWidth="1.3" />
          <path d="M1.5 5l6.5 4 6.5-4" stroke={accent} strokeWidth="1.3" strokeLinecap="round" />
        </svg>
        <span style={{ fontSize: 12, color: '#2D2A26', flex: 1, fontWeight: 500 }}>
          {emailInput}
        </span>
        <button
          onClick={onClear}
          style={{
            fontSize: 11, color: '#B0ACA7', background: 'none', border: 'none',
            cursor: 'pointer', fontFamily: 'inherit', padding: 0,
          }}
        >
          Change
        </button>
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex', gap: 8, marginBottom: 4,
    }}>
      <input
        type="email"
        value={emailInput}
        onChange={(e) => onInputChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onSave()}
        placeholder="Enter your email to track & watch tickets"
        style={{
          flex: 1, fontSize: 13, padding: '8px 12px',
          border: '1px solid #EDE9E4', borderRadius: 8,
          background: '#fff', outline: 'none', fontFamily: 'inherit',
          color: '#2D2A26',
        }}
      />
      <button
        onClick={onSave}
        style={{
          fontSize: 12, fontWeight: 600, padding: '8px 14px',
          border: 'none', borderRadius: 8,
          background: accent, color: '#fff',
          cursor: 'pointer', fontFamily: 'inherit',
          whiteSpace: 'nowrap',
        }}
      >
        Save
      </button>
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
  onToggleWatch,
}: {
  label: string;
  icon: string;
  tickets: PortalTicket[];
  trackToken: string | null;
  accent: string;
  defaultOpen: boolean;
  userEmail: string;
  onToggleWatch: (ticketId: string, currentlyWatching: boolean) => void;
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
              onToggleWatch={onToggleWatch}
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
  onToggleWatch,
}: {
  ticket: PortalTicket;
  trackToken: string | null;
  accent: string;
  userEmail: string;
  onToggleWatch: (ticketId: string, currentlyWatching: boolean) => void;
}) {
  const stageColor = STAGE_COLORS[ticket.stage] || accent;
  const isTracked = trackToken && ticket.replyToken === trackToken;
  const isWatching = userEmail ? ticket.watchers.includes(userEmail) : false;
  const isMine = isTracked || isWatching;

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
          {userEmail && (
            <button
              onClick={() => onToggleWatch(ticket.id, isWatching)}
              title={isWatching ? 'Stop watching' : 'Watch for updates'}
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
                    <path d="M1 8s3-5.5 7-5.5S15 8 15 8s-3 5.5-7 5.5S1 8 1 8z" stroke="currentColor" strokeWidth="1.3" />
                    <circle cx="8" cy="8" r="2.5" stroke="currentColor" strokeWidth="1.3" />
                  </>
                )}
              </svg>
              {isWatching ? 'Watching' : 'Watch'}
            </button>
          )}
          <span style={{ fontSize: 11, color: '#B0ACA7' }}>
            {timeAgo(ticket.createdAt)}
          </span>
        </div>
      </div>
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
