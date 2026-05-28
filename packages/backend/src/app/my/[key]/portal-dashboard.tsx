'use client';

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
  watchers: string[];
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
  if (s >= 5) return String.fromCodePoint(0x1F929);
  if (s >= 4) return String.fromCodePoint(0x1F60A);
  if (s >= 3) return String.fromCodePoint(0x1F610);
  if (s >= 2) return String.fromCodePoint(0x1F615);
  return String.fromCodePoint(0x1F61E);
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
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Sentiment */}
      <DashboardSection
        title="Sentiment"
        icon={sentimentEmoji(avgSentiment)}
        summary={
          avgSentiment > 0
            ? `${avgSentiment.toFixed(1)} / 5 \u2014 ${sentimentLabel(avgSentiment)}`
            : 'No feedback yet'
        }
        accent={accent}
      >
        {sentimentItems.length === 0 ? (
          <p style={{ fontSize: 13, color: '#8A8580', textAlign: 'center', padding: 16 }}>
            No feedback submitted yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {sentimentItems.slice(0, 5).map((item) => (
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
      </DashboardSection>

      {/* Activity */}
      <DashboardSection
        title="Activity"
        icon={String.fromCodePoint(0x1F4CA)}
        summary={`${activity.totalSubmitted} submitted, ${activity.totalResolved} resolved`}
        accent={accent}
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
      </DashboardSection>

      {/* Outstanding Tickets */}
      <DashboardSection
        title="Outstanding Tickets"
        icon={String.fromCodePoint(0x1F6A7)}
        summary={
          outstandingTickets.length === 0
            ? 'All caught up!'
            : `${outstandingTickets.length} open`
        }
        accent={accent}
      >
        {outstandingTickets.length === 0 ? (
          <p style={{ fontSize: 13, color: '#8A8580', textAlign: 'center', padding: 16 }}>
            No outstanding tickets right now.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {outstandingTickets.map((ticket) => {
              const isTracked = trackToken && ticket.replyToken === trackToken;
              const stageColor = ticket.stage === 'working' ? accent : '#D4956B';
              const stageLabel = ticket.stage === 'working' ? 'Working on it' : 'Up next';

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
                    <span style={{ fontSize: 14, fontWeight: 600, color: '#2D2A26', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {ticket.ticketName}
                    </span>
                    <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 99, background: stageColor, color: '#fff', whiteSpace: 'nowrap', flexShrink: 0 }}>
                      {stageLabel}
                    </span>
                  </div>
                  <p style={{ fontSize: 12, color: '#8A8580', marginBottom: 6, lineHeight: '1.4' }}>
                    {ticket.preview}{ticket.preview.length >= 80 ? '...' : ''}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: stageColor }}>
                      #{ticket.position} in line
                    </span>
                    <span style={{ fontSize: 11, color: '#B0ACA7' }}>
                      Est. {estimateDate(activity.avgResolutionDays, ticket.position)}
                    </span>
                  </div>
                  {isTracked && (
                    <span style={{ position: 'absolute', top: -8, right: 12, fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: accent, color: '#fff' }}>
                      Your ticket
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </DashboardSection>

      {/* Past Tickets */}
      <DashboardSection
        title="Past Tickets"
        icon={String.fromCodePoint(0x2713)}
        summary={
          pastTickets.length === 0
            ? 'None yet'
            : `${pastTickets.length} completed`
        }
        accent={accent}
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
                  <span style={{ fontSize: 14, fontWeight: 600, color: '#2D2A26', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {ticket.ticketName}
                  </span>
                  <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 99, background: '#22C55E', color: '#fff', flexShrink: 0 }}>
                    Done
                  </span>
                </div>
                <p style={{ fontSize: 12, color: '#8A8580', lineHeight: '1.4' }}>
                  {ticket.preview}{ticket.preview.length >= 80 ? '...' : ''}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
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
      </DashboardSection>
    </div>
  );
}

function DashboardSection({
  title,
  icon,
  summary,
  accent,
  children,
}: {
  title: string;
  icon: string;
  summary: string;
  accent: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 12,
        border: '1px solid #EDE9E4',
        borderTop: `3px solid ${accent}`,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '16px 18px 12px',
        }}
      >
        <span style={{ fontSize: 22, lineHeight: 1, flexShrink: 0 }}>{icon}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#2D2A26' }}>{title}</div>
          <div style={{ fontSize: 12, color: '#8A8580', marginTop: 2 }}>{summary}</div>
        </div>
      </div>
      <div style={{ padding: '0 18px 16px', borderTop: '1px solid #EDE9E4' }}>
        <div style={{ paddingTop: 12 }}>{children}</div>
      </div>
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
