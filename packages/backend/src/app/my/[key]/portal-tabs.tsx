'use client';

import { useState } from 'react';
import { PortalBook } from './portal-book';
import { PortalTickets, type PortalTicket } from './portal-tickets';

export interface PortalStats {
  totalSubmitted: number;
  completedCount: number;
  avgDays: number;
}

interface PortalTabsProps {
  project: { name: string; logoUrl: string | null };
  accent: string;
  apiKey: string;
  trackToken: string | null;
  weeks: string[];
  tickets: PortalTicket[];
  totalInQueue: number;
  stats?: PortalStats;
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
  stats,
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

      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        {project.logoUrl && (
          <img src={project.logoUrl} alt="" style={{ height: 32, marginBottom: 10 }} />
        )}
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>{project.name}</h1>
      </div>

      {/* Stats bar */}
      {stats && stats.totalSubmitted > 0 && (
        <div style={{
          display: 'flex', justifyContent: 'center', gap: 32, padding: '14px 16px',
          background: '#fff', borderRadius: 10, border: '1px solid #EDE9E4', marginBottom: 24,
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 20, fontWeight: 700, color: accent }}>{stats.totalSubmitted}</div>
            <div style={{ fontSize: 11, color: '#8A8580', fontWeight: 500 }}>Submitted</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#22C55E' }}>{stats.completedCount}</div>
            <div style={{ fontSize: 11, color: '#8A8580', fontWeight: 500 }}>Completed</div>
          </div>
          {stats.avgDays > 0 && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#3D3A36' }}>
                {stats.avgDays}<span style={{ fontSize: 12, fontWeight: 500 }}>d</span>
              </div>
              <div style={{ fontSize: 11, color: '#8A8580', fontWeight: 500 }}>Avg. Resolution</div>
            </div>
          )}
        </div>
      )}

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
          trackToken={null}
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
