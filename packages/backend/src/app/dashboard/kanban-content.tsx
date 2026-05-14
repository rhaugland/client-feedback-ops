'use client';

import { useState } from 'react';

interface KanbanItem {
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

interface KanbanUser {
  id: string;
  name: string;
}

const stages = ['pondering', 'asking', 'working', 'completed'] as const;
const stageLabels: Record<string, string> = {
  pondering: 'Pondering',
  asking: 'Asking',
  working: 'Working',
  completed: 'Completed',
};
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
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}

export function KanbanContent({
  items: initialItems,
  users,
}: {
  items: KanbanItem[];
  users: KanbanUser[];
}) {
  const [items, setItems] = useState(initialItems);
  const [filterUser, setFilterUser] = useState<string>('all');
  const [movingId, setMovingId] = useState<string | null>(null);
  const [dragItemId, setDragItemId] = useState<string | null>(null);

  const filtered = items.filter((item) => {
    if (filterUser !== 'all' && item.owner !== filterUser) return false;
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
        setItems((prev) => prev.map((i) => i.id === itemId ? { ...i, stage: newStage } : i));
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
      const item = items.find((i) => i.id === itemId);
      if (item && item.stage !== stage) {
        moveStage(itemId, stage);
      }
    }
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Board
        </h1>
        <div className="flex items-center gap-3">
          <p className="text-sm flex-1" style={{ color: 'var(--text-muted)' }}>
            Drag items between stages or use the move buttons.
          </p>
          {users.length > 1 && (
            <select
              value={filterUser}
              onChange={(e) => setFilterUser(e.target.value)}
              className="text-[12px] rounded-lg px-2.5 py-1.5"
              style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)' }}
            >
              <option value="all">All members</option>
              {users.map((u) => (
                <option key={u.id} value={u.name}>{u.name}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 16,
          minHeight: 'calc(100vh - 240px)',
        }}
      >
        {stages.map((stage) => {
          const stageItems = filtered.filter((i) => i.stage === stage);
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
              {/* Column header */}
              <div
                className="flex items-center gap-2 px-3 py-2.5"
                style={{ borderBottom: `1px solid ${colors.border}` }}
              >
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ background: colors.text }}
                />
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

              {/* Cards */}
              <div className="flex flex-col gap-2 p-2 flex-1">
                {stageItems.length === 0 && (
                  <div
                    className="flex items-center justify-center flex-1 rounded-lg"
                    style={{
                      border: '2px dashed ' + colors.border,
                      minHeight: 80,
                      opacity: 0.5,
                    }}
                  >
                    <span className="text-[11px]" style={{ color: colors.text }}>
                      Drop items here
                    </span>
                  </div>
                )}
                {stageItems.map((item) => {
                  const typeColor = item.type === 'support' ? '#D97706' : 'var(--accent)';
                  const preview = item.responses.primary.slice(0, 100) + (item.responses.primary.length > 100 ? '...' : '');
                  const otherStages = stages.filter((s) => s !== stage);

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
                      {/* Card top row */}
                      <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
                        <span
                          className="text-[10px] font-medium px-1.5 py-0.5 rounded-full"
                          style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
                        >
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
                          {timeAgo(item.createdAt)}
                        </span>
                      </div>

                      {/* Preview text */}
                      <p className="text-[12px] leading-relaxed mb-2" style={{ color: 'var(--text)' }}>
                        {preview}
                      </p>

                      {/* Category + owner */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {item.category && (
                          <span
                            className="text-[9px] font-medium px-1.5 py-0.5 rounded-full"
                            style={{ background: 'var(--border)', color: 'var(--text-muted)' }}
                          >
                            {item.category}
                          </span>
                        )}
                        {item.owner && (
                          <span
                            className="text-[9px] font-medium px-1.5 py-0.5 rounded-full flex items-center gap-1"
                            style={{ background: '#EDE9FE', color: '#7C3AED' }}
                          >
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

                      {/* Quick move buttons */}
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
    </>
  );
}
