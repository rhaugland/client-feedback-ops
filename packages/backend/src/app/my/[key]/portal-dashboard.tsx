'use client';

import { useState } from 'react';

export interface SentimentItem {
  id: string;
  text: string;
  sentiment: number;
  createdAt: string;
}

export interface ActivityStats {
  totalSubmitted: number;
  totalResolved: number;
  featuresBuilt: number;
  avgResolutionDays: number;
}

export interface PortalTicketFull {
  id: string;
  ticketName: string;
  preview: string;
  stage: string;
  position: number;
  replyToken: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface PortalDashboardProps {
  accent: string;
  avgSentiment: number;
  sentimentItems: SentimentItem[];
  activity: ActivityStats;
  outstandingTickets: PortalTicketFull[];
  pastTickets: PortalTicketFull[];
  trackToken: string | null;
}

function sentimentEmoji(s: number): string {
  if (s >= 5) return '\u{1F929}';
  if (s >= 4) return '\u{1F60A}';
  if (s >= 3) return '\u{1F610}';
  if (s >= 2) return '\u{1F615}';
  return '\u{1F61E}';
}

function sentimentLabel(s: number): string {
  if (s >= 4.5) return 'Excellent';
  if (s >= 3.5) return 'Good';
  if (s >= 2.5) return 'Mixed';
  if (s >= 1.5) return 'Needs Work';
  return 'Poor';
}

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

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function estimateDate(avgDays: number, position: number): string {
  if (avgDays <= 0) return 'TBD';
  const est = new Date();
  est.setDate(est.getDate() + Math.ceil(avgDays * position));
  return est.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function PortalDashboard({
  accent,
  avgSentiment,
  sentimentItems,
  activity,
  outstandingTickets,
  pastTickets,
  trackToken,
}: PortalDashboardProps) {
  const [expanded, setExpanded] = useState<string | null>(null);

  function toggle(card: string) {
    setExpanded(expanded === card ? null : card);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Card 1: Sentiment */}
      <DashboardCard
        title="Sentiment"
        icon={sentimentEmoji(avgSentiment)}
        summary={
          avgSentiment > 0
            ? `${avgSentiment.toFixed(1)} / 5 — ${sentimentLabel(avgSentiment)}`
            : 'No feedback yet'
        }
        accent={accent}
        expanded={expanded === 'sentiment'}
        onToggle={() => toggle('sentiment')}
      >
        {sentimentItems.length === 0 ? (
          <p style={{ fontSize: 13, color: '#8A8580', textAlign: 'center', padding: 16 }}>
            No feedback submitted yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {sentimentItems.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  padding: '10px 12px',
                  background: '#FAF8F5',
                  borderRadius: 8,
                  border: '1px solid #EDE9E4',
                }}
              >
                <span style={{ fontSize: 18, flexShrink: 0, lineHeight: 1 }}>
                  {sentimentEmoji(item.sentiment)}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      fontSize: 13,
                      color: '#3D3A36',
                      lineHeight: '1.4',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                    }}
                  >
                    {item.text}
                  </p>
                  <span style={{ fontSize: 11, color: '#B0ACA7' }}>{timeAgo(item.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </DashboardCard>

      {/* Card 2: Activity */}
      <DashboardCard
        title="Activity"
        icon="\u{1F4CA}"
        summary={`${activity.totalSubmitted} submitted, ${activity.totalResolved} resolved`}
        accent={accent}
        expanded={expanded === 'activity'}
        onToggle={() => toggle('activity')}
      >
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <StatBox label="Submitted" value={activity.totalSubmitted} color={accent} />
          <StatBox label="Resolved" value={activity.totalResolved} color="#22C55E" />
          <StatBox label="Features Built" value={activity.featuresBuilt} color="#3B82F6" />
          <StatBox
            label="Avg. Resolution"
            value={activity.avgResolutionDays > 0 ? `${activity.avgResolutionDays}d` : '--'}
            color="#3D3A36"
          />
        </div>
      </DashboardCard>

      {/* Card 3: Outstanding Tickets */}
      <DashboardCard
        title="Outstanding Tickets"
        icon="\u{1F6A7}"
        summary={
          outstandingTickets.length === 0
            ? 'All caught up!'
            : `${outstandingTickets.length} open`
        }
        accent={accent}
        expanded={expanded === 'outstanding'}
        onToggle={() => toggle('outstanding')}
        defaultExpanded={!!trackToken}
      >
        {outstandingTickets.length === 0 ? (
          <p style={{ fontSize: 13, color: '#8A8580', textAlign: 'center', padding: 16 }}>
            No outstanding tickets right now.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {outstandingTickets.map((ticket) => {
              const isTracked = trackToken && ticket.replyToken === trackToken;
              const stageColor =
                ticket.stage === 'working' ? accent : '#D4956B';
              const stageLabel =
                ticket.stage === 'working' ? 'Working on it' : 'Up next';

              return (
                <div
                  key={ticket.id}
                  style={{
                    padding: '12px 14px',
                    background: '#fff',
                    borderRadius: 10,
                    border: '1px solid #EDE9E4',
                    borderLeft: `4px solid ${stageColor}`,
                    outline: isTracked ? `2px solid ${accent}` : 'none',
                    outlineOffset: isTracked ? -1 : 0,
                    position: 'relative',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span
                      style={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: '#2D2A26',
                        flex: 1,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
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
                      {stageLabel}
                    </span>
                  </div>
                  <p style={{ fontSize: 12, color: '#8A8580', marginBottom: 6, lineHeight: '1.4' }}>
                    {ticket.preview}
                    {ticket.preview.length >= 80 ? '...' : ''}
                  </p>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span style={{ fontSize: 12, fontWeight: 600, color: stageColor }}>
                      #{ticket.position} in line
                    </span>
                    <span style={{ fontSize: 11, color: '#B0ACA7' }}>
                      Est. {estimateDate(activity.avgResolutionDays, ticket.position)}
                    </span>
                  </div>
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
        )}
      </DashboardCard>

      {/* Card 4: Past Tickets */}
      <DashboardCard
        title="Past Tickets"
        icon="\u2713"
        summary={
          pastTickets.length === 0
            ? 'None yet'
            : `${pastTickets.length} completed`
        }
        accent={accent}
        expanded={expanded === 'past'}
        onToggle={() => toggle('past')}
      >
        {pastTickets.length === 0 ? (
          <p style={{ fontSize: 13, color: '#8A8580', textAlign: 'center', padding: 16 }}>
            No completed tickets yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {pastTickets.map((ticket) => (
              <div
                key={ticket.id}
                style={{
                  padding: '12px 14px',
                  background: '#fff',
                  borderRadius: 10,
                  border: '1px solid #EDE9E4',
                  borderLeft: '4px solid #22C55E',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span
                    style={{
                      fontSize: 14,
                      fontWeight: 600,
                      color: '#2D2A26',
                      flex: 1,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {ticket.ticketName}
                  </span>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: 99,
                      background: '#22C55E',
                      color: '#fff',
                      flexShrink: 0,
                    }}
                  >
                    Done
                  </span>
                </div>
                <p style={{ fontSize: 12, color: '#8A8580', lineHeight: '1.4' }}>
                  {ticket.preview}
                  {ticket.preview.length >= 80 ? '...' : ''}
                </p>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: 6,
                  }}
                >
                  <span style={{ fontSize: 11, color: '#B0ACA7' }}>
                    Submitted {formatDate(ticket.createdAt)}
                  </span>
                  {ticket.completedAt && (
                    <span style={{ fontSize: 11, color: '#22C55E', fontWeight: 600 }}>
                      Completed {formatDate(ticket.completedAt)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </DashboardCard>
    </div>
  );
}

function DashboardCard({
  title,
  icon,
  summary,
  accent,
  expanded,
  onToggle,
  defaultExpanded,
  children,
}: {
  title: string;
  icon: string;
  summary: string;
  accent: string;
  expanded: boolean;
  onToggle: () => void;
  defaultExpanded?: boolean;
  children: React.ReactNode;
}) {
  const isOpen = expanded || (defaultExpanded && expanded !== false);

  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 12,
        border: '1px solid #EDE9E4',
        overflow: 'hidden',
      }}
    >
      <button
        onClick={onToggle}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          width: '100%',
          padding: '16px 18px',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          fontFamily: 'inherit',
          textAlign: 'left',
        }}
      >
        <span style={{ fontSize: 22, lineHeight: 1, flexShrink: 0 }}>{icon}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#2D2A26' }}>{title}</div>
          <div style={{ fontSize: 12, color: '#8A8580', marginTop: 2 }}>{summary}</div>
        </div>
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          style={{
            transform: isOpen ? 'rotate(90deg)' : '',
            transition: 'transform 0.15s',
            flexShrink: 0,
          }}
        >
          <path
            d="M4 2l5 4-5 4"
            stroke="#8A8580"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {isOpen && (
        <div style={{ padding: '0 18px 16px', borderTop: '1px solid #EDE9E4' }}>
          <div style={{ paddingTop: 12 }}>{children}</div>
        </div>
      )}
    </div>
  );
}

function StatBox({
  label,
  value,
  color,
}: {
  label: string;
  value: number | string;
  color: string;
}) {
  return (
    <div
      style={{
        padding: '14px 16px',
        background: '#FAF8F5',
        borderRadius: 10,
        border: '1px solid #EDE9E4',
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: 22, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: 11, color: '#8A8580', fontWeight: 500, marginTop: 2 }}>{label}</div>
    </div>
  );
}
