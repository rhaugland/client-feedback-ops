'use client';

import { useState, useEffect } from 'react';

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
  } | null;
  createdAt: string;
}

interface ActivityUser {
  id: string;
  name: string;
}

const actionLabels: Record<string, { label: string; icon: string; color: string; bg: string }> = {
  claimed: { label: 'Claimed', icon: '↓', color: '#1A7F6D', bg: '#E6F5F0' },
  stage_changed: { label: 'Moved', icon: '→', color: '#6B7280', bg: '#F3F4F6' },
  dismissed: { label: 'Dismissed', icon: '✓', color: '#DC2626', bg: '#FEE2E2' },
  commented: { label: 'Commented', icon: '💬', color: '#2563EB', bg: '#DBEAFE' },
  replied: { label: 'Replied', icon: '✉', color: '#D97706', bg: '#FEF3C7' },
};

const stageLabels: Record<string, string> = {
  inbox: 'Inbox',
  pondering: 'Pondering',
  asking: 'Asking',
  working: 'Working',
  completed: 'Completed',
};

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function ActivityContent({
  items: initialItems,
  users,
}: {
  items: ActivityItem[];
  users: ActivityUser[];
}) {
  const [items, setItems] = useState(initialItems);
  const [filterAction, setFilterAction] = useState<string>('all');
  const [filterUser, setFilterUser] = useState<string>('all');

  const filtered = items.filter((item) => {
    if (filterAction !== 'all' && item.action !== filterAction) return false;
    if (filterUser !== 'all' && item.userId !== filterUser) return false;
    return true;
  });

  // Group by date
  const grouped: Record<string, ActivityItem[]> = {};
  for (const item of filtered) {
    const dateKey = formatDate(item.createdAt);
    if (!grouped[dateKey]) grouped[dateKey] = [];
    grouped[dateKey].push(item);
  }

  function getActionDescription(item: ActivityItem): string {
    const details = item.details || {};
    const type = details.itemType === 'support' ? 'support request' : details.itemType === 'alert' ? 'alert' : 'feedback';

    switch (item.action) {
      case 'claimed':
        return `claimed a ${type}`;
      case 'stage_changed': {
        const from = stageLabels[details.fromStage || ''] || details.fromStage || '';
        const to = stageLabels[details.toStage || ''] || details.toStage || '';
        return `moved a ${type} from ${from} to ${to}`;
      }
      case 'dismissed':
        return `dismissed an alert`;
      case 'commented':
        return `commented on a ${type}`;
      case 'replied':
        return `replied to a ${type}`;
      default:
        return item.action;
    }
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Activity
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          A timeline of everything that happens across your projects.
        </p>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-6">
        <div className="flex gap-1 p-1 rounded-lg" style={{ background: 'var(--card-bg, #FAF8F5)', border: '1px solid var(--border)' }}>
          {([
            ['all', 'All'],
            ['claimed', 'Claims'],
            ['stage_changed', 'Moves'],
            ['commented', 'Comments'],
            ['replied', 'Replies'],
            ['dismissed', 'Dismissals'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilterAction(key)}
              className="text-[11px] font-medium px-2.5 py-1 rounded transition-all"
              style={{
                border: 'none',
                background: filterAction === key ? '#fff' : 'transparent',
                color: filterAction === key ? 'var(--accent)' : 'var(--text-muted)',
                cursor: 'pointer',
                boxShadow: filterAction === key ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {users.length > 1 && (
          <select
            value={filterUser}
            onChange={(e) => setFilterUser(e.target.value)}
            className="text-[12px] rounded-lg px-2.5 py-1.5"
            style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)' }}
          >
            <option value="all">All members</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="text-3xl mb-3" style={{ opacity: 0.3 }}>
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style={{ margin: '0 auto' }}>
              <circle cx="24" cy="24" r="20" stroke="var(--text-muted)" strokeWidth="2" />
              <path d="M24 14v12l8 4" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            No activity yet
          </h2>
          <p className="text-sm max-w-sm mx-auto" style={{ color: 'var(--text-muted)' }}>
            Actions like claiming items, moving between stages, and replying will show up here.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {Object.entries(grouped).map(([date, dateItems]) => (
            <div key={date}>
              <h3 className="text-[11px] font-semibold uppercase tracking-wider mb-3 px-1" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>
                {date}
              </h3>
              <div className="card overflow-hidden">
                {dateItems.map((item, i) => {
                  const style = actionLabels[item.action] || actionLabels.claimed;
                  return (
                    <div
                      key={item.id}
                      className="flex items-start gap-3 px-4 py-3"
                      style={{ borderBottom: i < dateItems.length - 1 ? '1px solid var(--border)' : 'none' }}
                    >
                      {/* Action icon */}
                      <span
                        className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold mt-0.5"
                        style={{ background: style.bg, color: style.color }}
                      >
                        {style.icon}
                      </span>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px]">
                          <span className="font-semibold">{item.userName}</span>
                          {' '}
                          <span style={{ color: 'var(--text-muted)' }}>{getActionDescription(item)}</span>
                        </p>
                        {item.details?.itemPreview && (
                          <p className="text-[12px] mt-0.5 truncate" style={{ color: 'var(--text-muted)', opacity: 0.7 }}>
                            &ldquo;{item.details.itemPreview}&rdquo;
                          </p>
                        )}
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full" style={{ background: style.bg, color: style.color }}>
                            {style.label}
                          </span>
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                            {item.projectName}
                          </span>
                        </div>
                      </div>

                      {/* Time */}
                      <span className="text-[11px] flex-shrink-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {timeAgo(item.createdAt)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
