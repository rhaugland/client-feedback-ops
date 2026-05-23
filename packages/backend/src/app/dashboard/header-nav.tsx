'use client';

import { useState, useRef, useEffect } from 'react';
import { NotificationDropdown } from './notification-dropdown';
import { SpotifyPlayer } from './spotify-player';
import { ProfileMenu } from './profile-menu';

interface NotificationItem {
  id: string;
  message: string;
  detail: string;
  createdAt: string;
}

interface HeaderNavProps {
  fanmailItems: NotificationItem[];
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

export function HeaderNav({ fanmailItems, alertItems, isAdmin }: HeaderNavProps) {
  const notifications = useDropdown();
  const insights = useDropdown();
  const manage = useDropdown();
  const lockIn = useDropdown();

  const [notifFilter, setNotifFilter] = useState<'all' | 'fanmail' | 'alerts'>('all');

  const totalNotifCount = fanmailItems.length + alertItems.length;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      {/* Notifications */}
      <div ref={notifications.ref} style={{ position: 'relative' }}>
        <div style={{ position: 'relative' }}>
          <NavButton label="Notifications" open={notifications.open} onClick={() => { notifications.setOpen(!notifications.open); insights.setOpen(false); manage.setOpen(false); lockIn.setOpen(false); }} />
          {totalNotifCount > 0 && (
            <span
              className="absolute text-[9px] font-bold px-1 rounded-full"
              style={{ background: 'var(--accent)', color: '#fff', minWidth: 14, textAlign: 'center', lineHeight: '14px', top: 2, right: 2 }}
            >
              {totalNotifCount}
            </span>
          )}
        </div>
        {notifications.open && (
          <div
            className="absolute right-0 top-full mt-2 z-[100] rounded-xl shadow-lg overflow-hidden"
            style={{ width: 380, background: 'var(--bg-card)', border: '1px solid var(--border)', maxHeight: 480, display: 'flex', flexDirection: 'column' }}
          >
            {/* Filter tabs */}
            <div className="flex items-center gap-1 px-4 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
              {(['all', 'fanmail', 'alerts'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setNotifFilter(f)}
                  className="text-[12px] font-medium px-3 py-1.5 rounded-full transition-all"
                  style={{
                    background: notifFilter === f ? 'var(--tag-bg)' : 'transparent',
                    color: notifFilter === f ? 'var(--tag-text)' : 'var(--text-muted)',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  {f === 'all' ? `All (${totalNotifCount})` : f === 'fanmail' ? `Fan Mail (${fanmailItems.length})` : `Alerts (${alertItems.length})`}
                </button>
              ))}
            </div>
            {/* Fan Mail section */}
            {(notifFilter === 'all' || notifFilter === 'fanmail') && (
              <div>
                {notifFilter === 'all' && fanmailItems.length > 0 && (
                  <div className="px-4 pt-3 pb-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--pill-pink-text)' }}>Fan Mail</span>
                  </div>
                )}
                <NotificationList items={fanmailItems} accentColor="#B07BAC" />
              </div>
            )}
            {/* Alerts section */}
            {(notifFilter === 'all' || notifFilter === 'alerts') && (
              <div>
                {notifFilter === 'all' && alertItems.length > 0 && (
                  <div className="px-4 pt-3 pb-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: '#D97706' }}>Alerts</span>
                  </div>
                )}
                <NotificationList items={alertItems} accentColor="#D97706" dismissUrl="/api/v1/alerts/dismiss" />
              </div>
            )}
            {totalNotifCount === 0 && (
              <div className="px-4 py-8 text-center">
                <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>No notifications right now.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Insights */}
      <div ref={insights.ref} style={{ position: 'relative' }}>
        <NavButton label="Insights" open={insights.open} onClick={() => { insights.setOpen(!insights.open); notifications.setOpen(false); manage.setOpen(false); lockIn.setOpen(false); }} />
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

      {/* Lock In */}
      <div ref={lockIn.ref} style={{ position: 'relative' }}>
        <NavButton label="Lock In" open={lockIn.open} onClick={() => { lockIn.setOpen(!lockIn.open); notifications.setOpen(false); insights.setOpen(false); manage.setOpen(false); }} />
        {lockIn.open && (
          <div
            className="absolute right-0 top-full mt-2 z-[100] rounded-xl shadow-lg overflow-hidden"
            style={{ width: 220, background: 'var(--bg-card)', border: '1px solid var(--border)' }}
          >
            {/* Music */}
            <div style={{ borderBottom: '1px solid var(--border)', padding: '8px 0' }}>
              <div className="px-4 py-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>Music</span>
              </div>
              <div className="px-4 py-2">
                <SpotifyPlayer />
              </div>
            </div>
            {/* Watch */}
            <div style={{ borderBottom: '1px solid var(--border)', padding: '8px 0' }}>
              <div className="px-4 py-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>Watch</span>
              </div>
              <button
                onClick={() => { window.dispatchEvent(new Event('pip-youtube-toggle')); lockIn.setOpen(false); }}
                className="flex items-center gap-2.5 px-4 py-2 text-[13px] font-medium transition-all w-full text-left"
                style={{ color: 'var(--text)', background: 'none', border: 'none', cursor: 'pointer' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-secondary, #f5f5f5)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="#FF0000">
                  <path d="M23.5 6.2c-.3-1-1-1.8-2-2C19.6 3.6 12 3.6 12 3.6s-7.6 0-9.5.5c-1 .3-1.7 1-2 2C0 8.1 0 12 0 12s0 3.9.5 5.8c.3 1 1 1.8 2 2 1.9.5 9.5.5 9.5.5s7.6 0 9.5-.5c1-.3 1.7-1 2-2 .5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.4 3.6-6.4 3.6z"/>
                </svg>
                YouTube PiP
              </button>
            </div>
            {/* Focus */}
            <div style={{ padding: '8px 0' }}>
              <div className="px-4 py-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>Focus</span>
              </div>
              <a href="/dashboard/focus/email" className="flex items-center gap-2.5 px-4 py-2 text-[13px] font-medium no-underline transition-all" style={{ color: 'var(--text)' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-secondary)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="3.5" width="13" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.3" /><path d="M1.5 5.5l6.5 4 6.5-4" stroke="currentColor" strokeWidth="1.3" /></svg>
                Email Triage
              </a>
              <a href="/dashboard/focus/feedback" className="flex items-center gap-2.5 px-4 py-2 text-[13px] font-medium no-underline transition-all" style={{ color: 'var(--text)' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-secondary)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M2 3h12v8H5l-3 3V3z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>
                Feedback
              </a>
              <a href="/dashboard/focus/support" className="flex items-center gap-2.5 px-4 py-2 text-[13px] font-medium no-underline transition-all" style={{ color: 'var(--text)' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-secondary)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.3" /><path d="M6 6.5c0-1 .7-1.5 2-1.5s2 .5 2 1.5-.7 1.2-2 1.5v1" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" /><circle cx="8" cy="11.5" r="0.6" fill="currentColor" /></svg>
                Support
              </a>
            </div>
          </div>
        )}
      </div>

      {/* People */}
      <div ref={manage.ref} style={{ position: 'relative' }}>
        <NavButton label="People" open={manage.open} onClick={() => { manage.setOpen(!manage.open); notifications.setOpen(false); insights.setOpen(false); lockIn.setOpen(false); }} />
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
    </div>
  );
}

// Inline notification list (reused for both fanmail and alerts within the combined dropdown)
function NotificationList({ items, accentColor, dismissUrl }: { items: NotificationItem[]; accentColor: string; dismissUrl?: string }) {
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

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
      await fetch('/api/v1/feedback/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: [id] }),
      });
    }
  }

  if (visible.length === 0) return null;

  return (
    <div style={{ overflowY: 'auto' }}>
      {visible.map((item) => (
        <div key={item.id} className="px-4 py-3 flex gap-3 items-start transition-all" style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="flex-shrink-0 w-2 h-2 rounded-full mt-1.5" style={{ background: accentColor }} />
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

// Profile menu item that opens the full profile panel inline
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
