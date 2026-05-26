'use client';

import { useState } from 'react';
import { PortalBook } from './portal-book';
import { PortalTickets, type PortalTicket } from './portal-tickets';

interface PortalTabsProps {
  project: { name: string; logoUrl: string | null };
  accent: string;
  apiKey: string;
  trackToken: string | null;
  weeks: string[];
  tickets: PortalTicket[];
  totalInQueue: number;
}

type Tab = 'updates' | 'tickets';

export function PortalTabs({
  project,
  accent,
  apiKey,
  trackToken,
  weeks,
  tickets,
  totalInQueue,
}: PortalTabsProps) {
  const defaultTab: Tab = trackToken ? 'tickets' : 'updates';
  const [activeTab, setActiveTab] = useState<Tab>(defaultTab);

  return (
    <>
      <style>{`
        .pt-tab-bar {
          display: flex; gap: 0; margin-bottom: 24px;
          border-bottom: 2px solid #EDE9E4;
        }
        .pt-tab-btn {
          flex: 1; padding: 12px 8px; font-size: 14px; font-weight: 600;
          background: none; border: none; cursor: pointer;
          font-family: 'DM Sans', system-ui, sans-serif;
          color: #8A8580;
          border-bottom: 2px solid transparent;
          margin-bottom: -2px;
          transition: color 0.15s, border-color 0.15s;
          text-align: center;
        }
        .pt-tab-btn:hover { color: #2D2A26; }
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
          className={`pt-tab-btn${activeTab === 'updates' ? ' active' : ''}`}
          onClick={() => setActiveTab('updates')}
        >
          Weekly Updates
        </button>
        <button
          className={`pt-tab-btn${activeTab === 'tickets' ? ' active' : ''}`}
          onClick={() => setActiveTab('tickets')}
        >
          Tickets {totalInQueue > 0 && `(${totalInQueue})`}
        </button>
      </div>

      {activeTab === 'updates' ? (
        <PortalBook
          project={project}
          accent={accent}
          apiKey={apiKey}
          trackToken={trackToken}
          weeks={weeks}
          hideHeader
        />
      ) : (
        <PortalTickets
          tickets={tickets}
          total={totalInQueue}
          trackToken={trackToken}
          accent={accent}
        />
      )}
    </>
  );
}
