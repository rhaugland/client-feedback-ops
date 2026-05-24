'use client';

import { useState } from 'react';
import { CostsContent } from '../costs-content';
import { ActivityContent } from '../activity-content';

interface Project {
  id: string;
  name: string;
}

interface CostEntry {
  id: string;
  projectId: string;
  projectName: string;
  type: string;
  provider: string;
  endpoint: string | null;
  cost: number;
  units: number | null;
  unitLabel: string | null;
  createdAt: string;
}

interface CostSummary {
  totalCost: number;
  totalEntries: number;
  byProvider: { provider: string; cost: number; count: number }[];
  byType: { type: string; cost: number; count: number }[];
  byProject: { projectId: string; projectName: string; cost: number; count: number }[];
}

interface AlertConfig {
  id: string;
  projectId: string;
  projectName: string;
  name: string;
  scope: string;
  provider: string | null;
  threshold: number;
  enabled: boolean;
  lastTriggeredAt: string | null;
}

interface ActivityItem {
  id: string;
  projectId: string;
  projectName: string;
  feedbackId: string | null;
  userId: string;
  userName: string;
  action: string;
  details: any;
  createdAt: string;
}

interface ActivityUser {
  id: string;
  name: string;
}

interface BoardItem {
  id: string;
  projectId: string;
  projectName: string;
  type: string;
  category: string | null;
  supportCategory: string | null;
  responses: { primary: string };
  votes: number;
  owner: string | null;
  stage: string;
  createdAt: string;
}

type Tab = 'costs' | 'changelog';

export function InsightsDashboard({
  projects,
  costEntries,
  costSummary,
  costAlerts,
  activityItems,
  activityUsers,
  boardItems,
  isAdmin,
}: {
  projects: Project[];
  costEntries: CostEntry[];
  costSummary: CostSummary;
  costAlerts: AlertConfig[];
  activityItems: ActivityItem[];
  activityUsers: ActivityUser[];
  boardItems: BoardItem[];
  isAdmin: boolean;
}) {
  const [tab, setTab] = useState<Tab>('costs');
  const [projectFilter, setProjectFilter] = useState<string>('all');

  // Filter data by project
  const filteredCosts = projectFilter === 'all'
    ? costEntries
    : costEntries.filter((e) => e.projectId === projectFilter);

  const filteredSummary: CostSummary = projectFilter === 'all'
    ? costSummary
    : {
        totalCost: filteredCosts.reduce((s, e) => s + e.cost, 0),
        totalEntries: filteredCosts.length,
        byProvider: Object.values(
          filteredCosts.reduce((acc, e) => {
            if (!acc[e.provider]) acc[e.provider] = { provider: e.provider, cost: 0, count: 0 };
            acc[e.provider].cost += e.cost;
            acc[e.provider].count += 1;
            return acc;
          }, {} as Record<string, { provider: string; cost: number; count: number }>)
        ),
        byType: Object.values(
          filteredCosts.reduce((acc, e) => {
            if (!acc[e.type]) acc[e.type] = { type: e.type, cost: 0, count: 0 };
            acc[e.type].cost += e.cost;
            acc[e.type].count += 1;
            return acc;
          }, {} as Record<string, { type: string; cost: number; count: number }>)
        ),
        byProject: costSummary.byProject.filter((p) => p.projectId === projectFilter),
      };

  const filteredAlerts = projectFilter === 'all'
    ? costAlerts
    : costAlerts.filter((a) => a.projectId === projectFilter);

  const filteredActivity = projectFilter === 'all'
    ? activityItems
    : activityItems.filter((a) => a.projectId === projectFilter);

  const filteredBoard = projectFilter === 'all'
    ? boardItems
    : boardItems.filter((b) => b.projectId === projectFilter);

  const filteredProjects = projectFilter === 'all'
    ? projects
    : projects.filter((p) => p.id === projectFilter);

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-3">
          <h1 className="text-3xl font-bold flex-1" style={{ fontFamily: 'var(--font-heading)' }}>
            Insights
          </h1>
          {isAdmin && (
            <a
              href="/dashboard/ai-model"
              className="flex items-center gap-1.5 text-[12px] font-medium px-3 py-1.5 rounded-lg no-underline transition-all"
              style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}
              onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--accent)'; e.currentTarget.style.borderColor = 'var(--accent)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.borderColor = 'var(--border)'; }}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <path d="M8 2L3 5v6l5 3 5-3V5L8 2z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.3" />
              </svg>
              AI Model
            </a>
          )}
        </div>

        {/* Tab + project filter row */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Tabs */}
          <div className="flex gap-1 p-1 rounded-lg" style={{ background: 'var(--card-bg, #FAF8F5)', border: '1px solid var(--border)' }}>
            {([
              { key: 'costs' as const, label: 'Costs', icon: <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M8 1v14M5.5 3.5C5.5 3.5 6.5 2.5 8 2.5s3 1 3 2.25S9.5 7 8 7s-3 .75-3 2.25S6.5 13.5 8 13.5s2.5-1 2.5-1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg> },
              { key: 'changelog' as const, label: 'Changelog', icon: <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3" /><path d="M8 4.5v4l3 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg> },
            ]).map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className="text-[11px] font-medium px-3 py-1.5 rounded flex items-center gap-1.5 transition-all"
                style={{
                  border: 'none',
                  background: tab === t.key ? '#fff' : 'transparent',
                  color: tab === t.key ? 'var(--accent)' : 'var(--text-muted)',
                  cursor: 'pointer',
                  boxShadow: tab === t.key ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                }}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>

          {/* Project filter */}
          {projects.length > 1 && (
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="text-[12px] rounded-lg px-2.5 py-1.5"
              style={{ border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text)' }}
            >
              <option value="all">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Content */}
      {tab === 'costs' && (
        <CostsContent
          entries={filteredCosts}
          summary={filteredSummary}
          projects={filteredProjects}
          alerts={filteredAlerts}
        />
      )}
      {tab === 'changelog' && (
        <ActivityContent
          items={filteredActivity}
          users={activityUsers}
          boardItems={filteredBoard}
        />
      )}
    </div>
  );
}
