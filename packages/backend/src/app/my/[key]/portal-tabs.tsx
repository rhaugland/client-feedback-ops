'use client';

import {
  PortalDashboard,
  type SentimentItem,
  type ActivityStats,
  type PortalTicketFull,
} from './portal-dashboard';

export interface PortalTabsProps {
  project: { name: string; logoUrl: string | null };
  accent: string;
  trackToken: string | null;
  avgSentiment: number;
  sentimentItems: SentimentItem[];
  activity: ActivityStats;
  outstandingTickets: PortalTicketFull[];
  pastTickets: PortalTicketFull[];
}

export function PortalTabs({
  project,
  accent,
  trackToken,
  avgSentiment,
  sentimentItems,
  activity,
  outstandingTickets,
  pastTickets,
}: PortalTabsProps) {
  return (
    <>
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        {project.logoUrl && (
          <img src={project.logoUrl} alt="" style={{ height: 32, marginBottom: 10 }} />
        )}
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>{project.name}</h1>
      </div>

      <PortalDashboard
        accent={accent}
        avgSentiment={avgSentiment}
        sentimentItems={sentimentItems}
        activity={activity}
        outstandingTickets={outstandingTickets}
        pastTickets={pastTickets}
        trackToken={trackToken}
      />
    </>
  );
}
