'use client';

import { useState } from 'react';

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

interface BoardItem {
  id: string;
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

const actionLabels: Record<string, { label: string; icon: string; color: string; bg: string }> = {
  claimed: { label: 'Claimed', icon: '\u2193', color: '#1A7F6D', bg: '#E6F5F0' },
  stage_changed: { label: 'Moved', icon: '\u2192', color: '#6B7280', bg: '#F3F4F6' },
  dismissed: { label: 'Dismissed', icon: '\u2713', color: '#DC2626', bg: '#FEE2E2' },
};

const stageLabels: Record<string, string> = {
  inbox: 'Inbox',
  pondering: 'Pondering',
  asking: 'Asking',
  working: 'Working',
  completed: 'Completed',
};

const boardStages = ['pondering', 'asking', 'working', 'completed'] as const;
const stageColors: Record<string, { border: string; bg: string; text: string }> = {
  pondering: { border: '#D1D5DB', bg: '#F9FAFB', text: '#6B7280' },
  asking: { border: '#93C5FD', bg: '#EFF6FF', text: '#1E40AF' },
  working: { border: '#FCD34D', bg: '#FFFBEB', text: '#92400E' },
  completed: { border: '#6EE7B7', bg: '#ECFDF5', text: '#065F46' },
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

function shortTimeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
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
  boardItems: initialBoardItems,
}: {
  items: ActivityItem[];
  users: ActivityUser[];
  boardItems: BoardItem[];
}) {
  const [view, setView] = useState<'timeline' | 'board'>('timeline');
  const [filterAction, setFilterAction] = useState<string>('all');
  const [filterUser, setFilterUser] = useState<string>('all');

  // Board state
  const [boardItems, setBoardItems] = useState(initialBoardItems);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [dragItemId, setDragItemId] = useState<string | null>(null);

  // Timeline filtering
  const filtered = initialItems.filter((item) => {
    if (filterAction !== 'all' && item.action !== filterAction) return false;
    if (filterUser !== 'all' && item.userId !== filterUser) return false;
    return true;
  });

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
      default:
        return item.action;
    }
  }

  // Board functions
  const filteredBoard = boardItems.filter((item) => {
    if (filterUser !== 'all') {
      const userName = users.find((u) => u.id === filterUser)?.name;
      if (item.owner !== userName) return false;
    }
    return true;
  });

  async function moveStage(itemId: string, newStage: string) {
    setMovingId(itemId);
    try {
      const res = await fetch('/api/v1/stage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedbackId: itemId, stage: newStage }),
      });
      if (res.ok) {
        setBoardItems((prev) => prev.map((i) => i.id === itemId ? { ...i, stage: newStage } : i));
      }
    } finally {
      setMovingId(null);
    }
  }

  function handleDragStart(e: React.DragEvent, itemId: string) {
    e.dataTransfer.setData('text/plain', itemId);
    setDragItemId(itemId);
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
  }

  function handleDrop(e: React.DragEvent, stage: string) {
    e.preventDefault();
    const itemId = e.dataTransfer.getData('text/plain');
    setDragItemId(null);
    if (itemId) {
      const item = boardItems.find((i) => i.id === itemId);
      if (item && item.stage !== stage) {
        moveStage(itemId, stage);
      }
    }
  }

  return (
    <>
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-3xl font-bold flex-1" style={{ fontFamily: 'var(--font-heading)' }}>
            Activity
          </h1>
          {/* Timeline / Board toggle */}
          <div className="flex gap-1 p-1 rounded-lg" style={{ background: 'var(--card-bg, #FAF8F5)', border: '1px solid var(--border)' }}>
            <button
              onClick={() => setView('timeline')}
              className="text-[11px] font-medium px-2.5 py-1 rounded flex items-center gap-1.5 transition-all"
              style={{
                border: 'none',
                background: view === 'timeline' ? '#fff' : 'transparent',
                color: view === 'timeline' ? 'var(--accent)' : 'var(--text-muted)',
                cursor: 'pointer',
                boxShadow: view === 'timeline' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M1 1v10h10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                <path d="M3 8h2M3 5.5h4M3 3h6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
              Timeline
            </button>
            <button
              onClick={() => setView('board')}
              className="text-[11px] font-medium px-2.5 py-1 rounded flex items-center gap-1.5 transition-all"
              style={{
                border: 'none',
                background: view === 'board' ? '#fff' : 'transparent',
                color: view === 'board' ? 'var(--accent)' : 'var(--text-muted)',
                cursor: 'pointer',
                boxShadow: view === 'board' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <rect x="0.5" y="1" width="3" height="10" rx="0.5" stroke="currentColor" strokeWidth="1" />
                <rect x="4.5" y="1" width="3" height="7" rx="0.5" stroke="currentColor" strokeWidth="1" />
                <rect x="8.5" y="1" width="3" height="8.5" rx="0.5" stroke="currentColor" strokeWidth="1" />
              </svg>
              Board
            </button>
          </div>
        </div>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          {view === 'timeline'
            ? 'A timeline of everything that happens across your projects.'
            : 'Drag items between stages or use the move buttons.'}
        </p>
      </div>

      {/* Shared filters */}
      <div className="flex items-center gap-3 mb-6">
        {view === 'timeline' && (
          <div className="flex gap-1 p-1 rounded-lg" style={{ background: 'var(--card-bg, #FAF8F5)', border: '1px solid var(--border)' }}>
            {([
              ['all', 'All'],
              ['claimed', 'Claims'],
              ['stage_changed', 'Moves'],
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
        )}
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

      {/* TIMELINE VIEW */}
      {view === 'timeline' && (
        <>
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
                Actions like claiming items, moving between stages, and dismissing alerts will show up here.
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
                          <span
                            className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold mt-0.5"
                            style={{ background: style.bg, color: style.color }}
                          >
                            {style.icon}
                          </span>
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
      )}

      {/* BOARD VIEW */}
      {view === 'board' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 16,
            minHeight: 'calc(100vh - 280px)',
          }}
        >
          {boardStages.map((stage) => {
            const stageItems = filteredBoard.filter((i) => i.stage === stage);
            const colors = stageColors[stage];

            return (
              <div
                key={stage}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, stage)}
                className="flex flex-col rounded-xl"
                style={{
                  background: colors.bg,
                  border: `1.5px solid ${colors.border}`,
                  minHeight: 200,
                }}
              >
                <div
                  className="flex items-center gap-2 px-3 py-2.5"
                  style={{ borderBottom: `1px solid ${colors.border}` }}
                >
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: colors.text }} />
                  <span className="text-[12px] font-semibold" style={{ color: colors.text }}>
                    {stageLabels[stage]}
                  </span>
                  <span
                    className="text-[11px] font-medium px-1.5 py-0.5 rounded-full ml-auto"
                    style={{ background: colors.border + '40', color: colors.text }}
                  >
                    {stageItems.length}
                  </span>
                </div>

                <div className="flex flex-col gap-2 p-2 flex-1">
                  {stageItems.length === 0 && (
                    <div
                      className="flex items-center justify-center flex-1 rounded-lg"
                      style={{ border: '2px dashed ' + colors.border, minHeight: 80, opacity: 0.5 }}
                    >
                      <span className="text-[11px]" style={{ color: colors.text }}>Drop items here</span>
                    </div>
                  )}
                  {stageItems.map((item) => {
                    const preview = item.responses.primary.slice(0, 100) + (item.responses.primary.length > 100 ? '...' : '');
                    const otherStages = boardStages.filter((s) => s !== stage);

                    return (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, item.id)}
                        className="rounded-lg p-3 transition-all"
                        style={{
                          background: '#fff',
                          border: '1px solid var(--border)',
                          cursor: movingId === item.id ? 'wait' : 'grab',
                          opacity: movingId === item.id ? 0.5 : dragItemId === item.id ? 0.4 : 1,
                          boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                        }}
                      >
                        <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                            {item.projectName}
                          </span>
                          <span
                            className="text-[10px] font-medium px-1.5 py-0.5 rounded-full"
                            style={{
                              background: item.type === 'support' ? '#FEF3C7' : '#F3F4F6',
                              color: item.type === 'support' ? '#D97706' : '#6B7280',
                            }}
                          >
                            {item.type === 'support' ? 'Support' : 'Feedback'}
                          </span>
                          <span className="text-[10px] ml-auto" style={{ color: 'var(--text-muted)' }}>
                            {shortTimeAgo(item.createdAt)}
                          </span>
                        </div>

                        <p className="text-[12px] leading-relaxed mb-2" style={{ color: 'var(--text)' }}>
                          {preview}
                        </p>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          {item.category && (
                            <span className="text-[9px] font-medium px-1.5 py-0.5 rounded-full" style={{ background: 'var(--border)', color: 'var(--text-muted)' }}>
                              {item.category}
                            </span>
                          )}
                          {item.owner && (
                            <span className="text-[9px] font-medium px-1.5 py-0.5 rounded-full flex items-center gap-1" style={{ background: '#EDE9FE', color: '#7C3AED' }}>
                              <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                                <circle cx="4" cy="3" r="1.5" stroke="currentColor" strokeWidth="0.8" />
                                <path d="M1.5 7.5c0-1.4 1.1-2.5 2.5-2.5s2.5 1.1 2.5 2.5" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" />
                              </svg>
                              {item.owner}
                            </span>
                          )}
                          {item.votes > 0 && (
                            <span className="text-[9px] ml-auto" style={{ color: 'var(--text-muted)' }}>
                              {'\u25B2'} {item.votes}
                            </span>
                          )}
                        </div>

                        <div className="flex gap-1 mt-2 pt-2" style={{ borderTop: '1px solid var(--border)' }}>
                          {otherStages.map((s) => (
                            <button
                              key={s}
                              onClick={() => moveStage(item.id, s)}
                              disabled={movingId === item.id}
                              className="text-[9px] font-medium px-1.5 py-0.5 rounded transition-all flex-1"
                              style={{
                                background: 'none',
                                border: `1px solid ${stageColors[s].border}`,
                                color: stageColors[s].text,
                                cursor: movingId === item.id ? 'wait' : 'pointer',
                                opacity: movingId === item.id ? 0.4 : 1,
                              }}
                            >
                              {stageLabels[s]}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
