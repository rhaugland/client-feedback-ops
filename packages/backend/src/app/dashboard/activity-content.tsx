'use client';

import { useState, useMemo } from 'react';

interface ActivityItem {
  id: string;
  projectId: string;
  projectName: string;
  feedbackId: string | null;
  userId: string;
  userName: string;
  action: string;
  details: {
    fromStage?: string;
    toStage?: string;
    itemType?: string;
    itemPreview?: string;
    assignedTo?: string;
  } | null;
  createdAt: string;
}

interface ActivityUser {
  id: string;
  name: string;
}

const ACTION_META: Record<string, { label: string; color: string; bg: string }> = {
  claimed: { label: 'Claimed', color: '#1A7F6D', bg: '#E6F5F0' },
  stage_changed: { label: 'Stage Change', color: '#7C3AED', bg: '#F0EBFF' },
  dismissed: { label: 'Dismissed', color: '#C07A6E', bg: '#FAEDEB' },
  assigned: { label: 'Assigned', color: '#2563EB', bg: '#DBEAFE' },
};

const STAGE_META: Record<string, { label: string; color: string; bg: string }> = {
  inbox: { label: 'Inbox', color: '#6B7280', bg: '#F3F4F6' },
  pondering: { label: 'Pondering', color: '#D4956B', bg: '#FDF6F0' },
  working: { label: 'Working', color: '#9B7ED8', bg: '#F3F0FA' },
  completed: { label: 'Completed', color: '#6B9E7D', bg: '#F0F5F2' },
};

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function StagePill({ stage }: { stage: string }) {
  const meta = STAGE_META[stage];
  if (!meta) return <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{stage}</span>;
  return (
    <span
      className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full whitespace-nowrap"
      style={{ background: meta.bg, color: meta.color }}
    >
      {meta.label}
    </span>
  );
}

export function ActivityContent({
  items,
  users,
}: {
  items: ActivityItem[];
  users: ActivityUser[];
  boardItems?: unknown[];
}) {
  const [filterAction, setFilterAction] = useState<string>('all');
  const [filterUser, setFilterUser] = useState<string>('all');
  const [filterProject, setFilterProject] = useState<string>('all');

  const projects = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) map.set(item.projectId, item.projectName);
    return Array.from(map, ([id, name]) => ({ id, name }));
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (filterAction !== 'all' && item.action !== filterAction) return false;
      if (filterUser !== 'all' && item.userId !== filterUser) return false;
      if (filterProject !== 'all' && item.projectId !== filterProject) return false;
      return true;
    });
  }, [items, filterAction, filterUser, filterProject]);

  const actionCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of items) {
      counts[item.action] = (counts[item.action] || 0) + 1;
    }
    return counts;
  }, [items]);

  function stageTransition(item: ActivityItem) {
    const d = item.details;
    if (!d) return null;

    if (item.action === 'stage_changed' && d.fromStage && d.toStage) {
      return (
        <div className="flex items-center gap-1">
          <StagePill stage={d.fromStage} />
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" style={{ flexShrink: 0 }}>
            <path d="M2 5h6M6 3l2 2-2 2" stroke="var(--text-muted)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <StagePill stage={d.toStage} />
        </div>
      );
    }

    if (item.action === 'claimed' && d.toStage) {
      return <StagePill stage={d.toStage} />;
    }

    if (item.action === 'assigned' && d.assignedTo) {
      return (
        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full whitespace-nowrap" style={{ background: '#DBEAFE', color: '#2563EB' }}>
          {d.assignedTo}
        </span>
      );
    }

    return null;
  }

  return (
    <>
      <div className="mb-5">
        <h1 className="text-3xl font-bold mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
          Changelog
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Every action across your projects, at a glance.
        </p>
      </div>

      {/* Filters row */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        {/* Action filter pills */}
        <div className="flex gap-1 p-0.5 rounded-lg" style={{ background: 'var(--card-bg, #FAF8F5)', border: '1px solid var(--border)' }}>
          <FilterPill active={filterAction === 'all'} onClick={() => setFilterAction('all')} label="All" count={items.length} />
          {Object.entries(ACTION_META).map(([key, meta]) => (
            actionCounts[key] ? (
              <FilterPill key={key} active={filterAction === key} onClick={() => setFilterAction(key)} label={meta.label} count={actionCounts[key]} />
            ) : null
          ))}
        </div>

        {/* Project filter */}
        {projects.length > 1 && (
          <select
            value={filterProject}
            onChange={(e) => setFilterProject(e.target.value)}
            className="text-[11px] font-medium rounded-lg px-2 py-1.5"
            style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)', color: 'var(--text-muted)' }}
          >
            <option value="all">All projects</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        )}

        {/* User filter */}
        {users.length > 1 && (
          <select
            value={filterUser}
            onChange={(e) => setFilterUser(e.target.value)}
            className="text-[11px] font-medium rounded-lg px-2 py-1.5"
            style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)', color: 'var(--text-muted)' }}
          >
            <option value="all">All members</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        )}

        <span className="text-[11px] ml-auto" style={{ color: 'var(--text-muted)' }}>
          {filtered.length} event{filtered.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {items.length === 0
              ? 'No activity yet. Actions like claiming, moving stages, and dismissing will show up here.'
              : 'No events match your filters.'}
          </p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          {/* Header */}
          <div
            className="grid items-center gap-3 px-4 py-2 text-[10px] font-semibold uppercase tracking-wider"
            style={{
              gridTemplateColumns: '52px 80px 1fr minmax(120px, auto) 100px 60px',
              color: 'var(--text-muted)',
              borderBottom: '1px solid var(--border)',
              background: 'var(--bg)',
            }}
          >
            <span>Time</span>
            <span>Action</span>
            <span>Item</span>
            <span>Stage</span>
            <span>Project</span>
            <span>By</span>
          </div>

          {/* Rows */}
          {filtered.map((item, i) => {
            const meta = ACTION_META[item.action] || ACTION_META.claimed;
            const preview = item.details?.itemPreview || '';
            const itemType = item.details?.itemType || 'feedback';

            return (
              <div
                key={item.id}
                className="grid items-center gap-3 px-4 py-2.5 transition-colors"
                style={{
                  gridTemplateColumns: '52px 80px 1fr minmax(120px, auto) 100px 60px',
                  borderBottom: i < filtered.length - 1 ? '1px solid var(--border)' : 'none',
                  fontSize: 12,
                }}
              >
                {/* Time */}
                <span className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {timeAgo(item.createdAt)}
                </span>

                {/* Action pill */}
                <span
                  className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full text-center whitespace-nowrap"
                  style={{ background: meta.bg, color: meta.color }}
                >
                  {meta.label}
                </span>

                {/* Item preview + type */}
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="text-[9px] font-medium px-1 py-0.5 rounded flex-shrink-0"
                    style={{
                      background: itemType === 'support' ? '#F0F4F9' : itemType === 'alert' ? '#FEF2F2' : '#F3F4F6',
                      color: itemType === 'support' ? '#6B8FBF' : itemType === 'alert' ? '#DC2626' : '#6B7280',
                    }}
                  >
                    {itemType}
                  </span>
                  <span className="truncate" style={{ color: 'var(--text)' }}>
                    {preview || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No preview</span>}
                  </span>
                </div>

                {/* Stage transition */}
                <div className="flex items-center">
                  {stageTransition(item) || <span style={{ color: 'var(--text-muted)' }}>—</span>}
                </div>

                {/* Project */}
                <span className="text-[11px] font-medium truncate" style={{ color: 'var(--accent)' }}>
                  {item.projectName}
                </span>

                {/* User */}
                <span className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }} title={item.userName}>
                  {item.userName.split(' ')[0]}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

function FilterPill({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count: number }) {
  return (
    <button
      onClick={onClick}
      className="text-[11px] font-medium px-2 py-1 rounded transition-all flex items-center gap-1"
      style={{
        border: 'none',
        background: active ? '#fff' : 'transparent',
        color: active ? 'var(--accent)' : 'var(--text-muted)',
        cursor: 'pointer',
        boxShadow: active ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
      }}
    >
      {label}
      <span className="text-[9px] opacity-60">{count}</span>
    </button>
  );
}
