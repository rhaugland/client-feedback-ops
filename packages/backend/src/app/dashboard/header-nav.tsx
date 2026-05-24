'use client';

import { useState, useRef, useEffect } from 'react';
import { NotificationDropdown } from './notification-dropdown';
import { ProfileMenu } from './profile-menu';

interface NotificationItem {
  id: string;
  message: string;
  detail: string;
  createdAt: string;
}

interface HeaderNavProps {
  alertItems: NotificationItem[];
  isAdmin?: boolean;
}

function useDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return { open, setOpen, ref };
}

function NavButton({ label, open, onClick }: { label: string; open: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1 rounded-lg text-[13px] font-medium transition-all"
      style={{
        background: open ? 'var(--tag-bg)' : 'transparent',
        color: open ? 'var(--tag-text)' : 'var(--text-muted)',
        border: 'none',
        cursor: 'pointer',
        padding: '6px 12px',
        fontFamily: 'var(--font-body)',
      }}
    >
      {label}
      <svg
        width="10" height="10" viewBox="0 0 10 10" fill="none"
        style={{ transform: open ? 'rotate(180deg)' : '', transition: 'transform 0.15s' }}
      >
        <path d="M2.5 4L5 6.5L7.5 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

export function HeaderNav({ alertItems, isAdmin }: HeaderNavProps) {
  const alerts = useDropdown();
  const insights = useDropdown();
  const manage = useDropdown();

  const alertCount = alertItems.length;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      {/* Insights */}
      <div ref={insights.ref} style={{ position: 'relative' }}>
        <NavButton label="Insights" open={insights.open} onClick={() => { insights.setOpen(!insights.open); alerts.setOpen(false); manage.setOpen(false); }} />
        {insights.open && (
          <div
            className="absolute right-0 top-full mt-2 z-[100] rounded-xl shadow-lg overflow-hidden"
            style={{ width: 180, background: 'var(--bg-card)', border: '1px solid var(--border)' }}
          >
            <a
              href="/dashboard?tab=costs"
              className="flex items-center gap-2.5 px-4 py-3 text-[13px] font-medium no-underline transition-all"
              style={{ color: 'var(--text)', borderBottom: '1px solid var(--border)' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-secondary)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              onClick={() => insights.setOpen(false)}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 1v14M5.5 3.5C5.5 3.5 6.5 2.5 8 2.5s3 1 3 2.25S9.5 7 8 7s-3 .75-3 2.25S6.5 13.5 8 13.5s2.5-1 2.5-1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Costs
            </a>
            <a
              href="/dashboard?tab=activity"
              className="flex items-center gap-2.5 px-4 py-3 text-[13px] font-medium no-underline transition-all"
              style={{ color: 'var(--text)', borderBottom: isAdmin ? '1px solid var(--border)' : 'none' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-secondary)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              onClick={() => insights.setOpen(false)}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3" />
                <path d="M8 4.5v4l3 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Activity
            </a>
            {isAdmin && (
              <a
                href="/dashboard/ai-model"
                className="flex items-center gap-2.5 px-4 py-3 text-[13px] font-medium no-underline transition-all"
                style={{ color: 'var(--text)' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-secondary)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                onClick={() => insights.setOpen(false)}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M8 2L3 5v6l5 3 5-3V5L8 2z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                  <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.3" />
                </svg>
                AI Model
              </a>
            )}
          </div>
        )}
      </div>

      {/* People */}
      <div ref={manage.ref} style={{ position: 'relative' }}>
        <NavButton label="People" open={manage.open} onClick={() => { manage.setOpen(!manage.open); alerts.setOpen(false); insights.setOpen(false); }} />
        {manage.open && (
          <div
            className="absolute right-0 top-full mt-2 z-[100] rounded-xl shadow-lg overflow-hidden"
            style={{ width: 180, background: 'var(--bg-card)', border: '1px solid var(--border)' }}
          >
            <a
              href="/dashboard/members"
              className="flex items-center gap-2.5 px-4 py-3 text-[13px] font-medium no-underline transition-all"
              style={{ color: 'var(--text)', borderBottom: '1px solid var(--border)' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-secondary)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <circle cx="6" cy="5.5" r="2.5" stroke="currentColor" strokeWidth="1.3" />
                <path d="M1.5 14.5c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                <circle cx="11" cy="5.5" r="2" stroke="currentColor" strokeWidth="1.3" />
                <path d="M11 10c1.7 0 3.5 1.3 3.5 3.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
              Members
            </a>
            <ProfileMenuItem onClose={() => manage.setOpen(false)} />
          </div>
        )}
      </div>

      {/* Alert Bell — simple icon next to dark mode */}
      <div ref={alerts.ref} style={{ position: 'relative' }}>
        <button
          onClick={() => { alerts.setOpen(!alerts.open); insights.setOpen(false); manage.setOpen(false); }}
          title="Cost Alerts"
          className="flex items-center justify-center rounded-lg transition-all"
          style={{
            background: alerts.open ? 'var(--tag-bg)' : 'transparent',
            color: alerts.open ? 'var(--tag-text)' : 'var(--text-muted)',
            border: 'none',
            cursor: 'pointer',
            padding: '6px 8px',
            position: 'relative',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M8 1.5C8 1.5 4 3 4 7v3l-1.5 1.5h11L12 10V7c0-4-4-5.5-4-5.5z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M6.5 13.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          {alertCount > 0 && (
            <span
              className="absolute text-[8px] font-bold px-1 rounded-full"
              style={{ background: '#D97706', color: '#fff', minWidth: 12, textAlign: 'center', lineHeight: '12px', top: 2, right: 2 }}
            >
              {alertCount}
            </span>
          )}
        </button>
        {alerts.open && (
          <div
            className="absolute right-0 top-full mt-2 z-[100] rounded-xl shadow-lg overflow-hidden"
            style={{ width: 340, background: 'var(--bg-card)', border: '1px solid var(--border)', maxHeight: 400, display: 'flex', flexDirection: 'column' }}
          >
            <div className="px-4 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
              <span className="text-[12px] font-semibold" style={{ color: 'var(--text)' }}>Cost Alerts</span>
            </div>
            {alertCount > 0 ? (
              <AlertList items={alertItems} />
            ) : (
              <div className="px-4 py-8 text-center">
                <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>No alerts right now.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function AlertList({ items }: { items: NotificationItem[] }) {
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const visible = items.filter((i) => !dismissed.has(i.id));

  async function dismiss(id: string) {
    setDismissed((prev) => new Set([...prev, id]));
    await fetch('/api/v1/alerts/dismiss', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id.replace('alert-', '') }),
    });
  }

  if (visible.length === 0) return null;

  return (
    <div style={{ overflowY: 'auto' }}>
      {visible.map((item) => (
        <div key={item.id} className="px-4 py-3 flex gap-3 items-start transition-all" style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="flex-shrink-0 w-2 h-2 rounded-full mt-1.5" style={{ background: '#D97706' }} />
          <div className="flex-1 min-w-0">
            <p className="text-[12px] font-medium" style={{ color: 'var(--text)' }}>{item.message}</p>
            {item.detail && <p className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>{item.detail}</p>}
            <p className="text-[10px] mt-1" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>{timeAgo(item.createdAt)}</p>
          </div>
          <button onClick={() => dismiss(item.id)} title="Dismiss" className="flex-shrink-0 mt-0.5" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 14, lineHeight: 1, padding: 2 }}>
            &times;
          </button>
        </div>
      ))}
    </div>
  );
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

function ProfileMenuItem({ onClose }: { onClose: () => void }) {
  return (
    <a
      href="/dashboard?tab=profile"
      className="flex items-center gap-2.5 px-4 py-3 text-[13px] font-medium no-underline transition-all"
      style={{ color: 'var(--text)' }}
      onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-secondary)')}
      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
      onClick={onClose}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <circle cx="8" cy="5" r="3" stroke="currentColor" strokeWidth="1.3" />
        <path d="M2.5 14.5c0-3 2.5-5.5 5.5-5.5s5.5 2.5 5.5 5.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
      Myself
    </a>
  );
}
