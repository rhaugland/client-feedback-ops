'use client';

import { useState, useEffect } from 'react';
import {
  PortalDashboard,
  type SentimentItem,
  type ActivityStats,
  type PortalTicketFull,
} from './portal-dashboard';
import { PortalTickets, type PortalTicket } from './portal-tickets';

export interface PortalTabsProps {
  project: { name: string; logoUrl: string | null };
  accent: string;
  apiKey: string;
  trackToken: string | null;
  avgSentiment: number;
  sentimentItems: SentimentItem[];
  activity: ActivityStats;
  outstandingTickets: PortalTicketFull[];
  pastTickets: PortalTicketFull[];
  tickets: PortalTicket[];
  totalInQueue: number;
}

type Tab = 'overview' | 'tickets';

const EMAIL_STORAGE_KEY = 'tc_portal_email';

export function PortalTabs({
  project,
  accent,
  apiKey,
  trackToken,
  avgSentiment,
  sentimentItems,
  activity,
  outstandingTickets,
  pastTickets,
  tickets,
  totalInQueue,
}: PortalTabsProps) {
  const defaultTab: Tab = trackToken ? 'tickets' : 'overview';
  const [activeTab, setActiveTab] = useState<Tab>(defaultTab);
  const [userEmail, setUserEmail] = useState('');

  useEffect(() => {
    const stored = localStorage.getItem(EMAIL_STORAGE_KEY) || '';
    if (stored) setUserEmail(stored);
  }, []);

  function handleEmailChange(email: string) {
    setUserEmail(email);
    if (email) {
      localStorage.setItem(EMAIL_STORAGE_KEY, email);
    } else {
      localStorage.removeItem(EMAIL_STORAGE_KEY);
    }
  }

  return (
    <>
      <style>{`
        .pt-tab-bar {
          display: flex; gap: 0; margin-bottom: 24px;
          border-bottom: 2px solid #dcdee5;
        }
        .pt-tab-btn {
          flex: 1; padding: 12px 8px; font-size: 14px; font-weight: 600;
          background: none; border: none; cursor: pointer;
          font-family: 'DM Sans', system-ui, sans-serif;
          color: #73778c;
          border-bottom: 2px solid transparent;
          margin-bottom: -2px;
          transition: color 0.15s, border-color 0.15s;
          text-align: center;
        }
        .pt-tab-btn:hover { color: #131520; }
        .pt-tab-btn.active {
          color: ${accent};
          border-bottom-color: ${accent};
        }
      `}</style>

      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        {project.logoUrl && (
          <img src={project.logoUrl} alt="" style={{ height: 32, marginBottom: 10 }} />
        )}
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>{project.name}</h1>
      </div>

      <div className="pt-tab-bar">
        <button
          className={`pt-tab-btn${activeTab === 'overview' ? ' active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={`pt-tab-btn${activeTab === 'tickets' ? ' active' : ''}`}
          onClick={() => setActiveTab('tickets')}
        >
          Tickets {totalInQueue > 0 && `(${totalInQueue})`}
        </button>
      </div>

      {activeTab === 'overview' ? (
        <PortalDashboard
          accent={accent}
          avgSentiment={avgSentiment}
          sentimentItems={sentimentItems}
          activity={activity}
          outstandingTickets={outstandingTickets}
          pastTickets={pastTickets}
          trackToken={trackToken}
        />
      ) : (
        <PortalTickets
          tickets={tickets}
          total={totalInQueue}
          trackToken={trackToken}
          accent={accent}
          apiKey={apiKey}
          userEmail={userEmail}
          onEmailChange={handleEmailChange}
        />
      )}
    </>
  );
}
