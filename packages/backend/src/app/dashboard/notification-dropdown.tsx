'use client';

import { useState, useRef, useEffect } from 'react';

interface NotificationItem {
  id: string;
  message: string;
  detail: string;
  createdAt: string;
}

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d`;
  return `${Math.floor(days / 30)}mo`;
}

export function NotificationDropdown({
  icon,
  title,
  items,
  accentColor,
  badgeColor,
  emptyMessage,
  dismissUrl,
}: {
  icon: React.ReactNode;
  title: string;
  items: NotificationItem[];
  accentColor: string;
  badgeColor: string;
  emptyMessage: string;
  dismissUrl?: string;
}) {
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  const visible = items.filter((i) => !dismissed.has(i.id));

  async function dismiss(id: string) {
    setDismissed((prev) => new Set([...prev, id]));
    if (dismissUrl) {
      await fetch(dismissUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id.replace('alert-', '') }),
      });
    } else {
      // For fan mail, mark as read
      await fetch('/api/v1/feedback/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: [id] }),
      });
    }
  }

  async function dismissAll() {
    const ids = visible.map((i) => i.id);
    setDismissed((prev) => new Set([...prev, ...ids]));
    if (dismissUrl) {
      for (const id of ids) {
        await fetch(dismissUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: id.replace('alert-', '') }),
        });
      }
    } else {
      await fetch('/api/v1/feedback/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        title={title}
        className="relative flex items-center justify-center rounded-lg transition-all"
        style={{
          width: 32, height: 32, border: 'none', cursor: 'pointer',
          background: open ? accentColor + '18' : 'transparent',
          color: visible.length > 0 ? accentColor : 'var(--text-muted)',
          padding: 6,
        }}
      >
        {icon}
        {visible.length > 0 && (
          <span
            className="absolute -top-0.5 -right-0.5 text-[9px] font-bold px-1 rounded-full"
            style={{ background: badgeColor, color: '#fff', minWidth: 14, textAlign: 'center', lineHeight: '14px' }}
          >
            {visible.length}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-2 z-[100] rounded-xl shadow-lg overflow-hidden"
          style={{
            width: 340,
            background: 'var(--bg-card, #fff)',
            border: '1px solid var(--border)',
            maxHeight: 420,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
            <span className="text-[13px] font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>
              {title}
            </span>
            {visible.length > 0 && (
              <button
                onClick={dismissAll}
                className="text-[11px] font-medium"
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: accentColor }}
              >
                Dismiss all
              </button>
            )}
          </div>

          {/* Items */}
          <div style={{ overflowY: 'auto', flex: 1 }}>
            {visible.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>{emptyMessage}</p>
              </div>
            ) : (
              visible.map((item) => (
                <div
                  key={item.id}
                  className="px-4 py-3 flex gap-3 items-start transition-all"
                  style={{ borderBottom: '1px solid var(--border)' }}
                >
                  <div
                    className="flex-shrink-0 w-2 h-2 rounded-full mt-1.5"
                    style={{ background: accentColor }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-medium" style={{ color: 'var(--text)' }}>
                      {item.message}
                    </p>
                    {item.detail && (
                      <p className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                        {item.detail}
                      </p>
                    )}
                    <p className="text-[10px] mt-1" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>
                      {timeAgo(item.createdAt)}
                    </p>
                  </div>
                  <button
                    onClick={() => dismiss(item.id)}
                    title="Dismiss"
                    className="flex-shrink-0 mt-0.5"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 14, lineHeight: 1, padding: 2 }}
                  >
                    &times;
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
