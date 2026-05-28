'use client';

import { useState, useRef, useEffect } from 'react';

interface NotificationItem {
  id: string;
  message: string;
  detail: string;
  createdAt: string;
}

interface HeaderNavProps {
  alertItems: NotificationItem[];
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


export function HeaderNav({ alertItems }: HeaderNavProps) {
  const portals = useDropdown();
  const alerts = useDropdown();
  const manage = useDropdown();

  const alertCount = alertItems.length;

  function closeAll() {
    portals.setOpen(false);
    alerts.setOpen(false);
    manage.setOpen(false);
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      {/* Portals dropdown */}
      <div ref={portals.ref} style={{ position: 'relative' }}>
        <button
          onClick={() => { const next = !portals.open; closeAll(); portals.setOpen(next); }}
          title="Portals"
          className="flex items-center justify-center rounded-lg transition-all"
          style={{
            background: portals.open ? 'var(--tag-bg)' : 'transparent',
            color: portals.open ? 'var(--tag-text)' : 'var(--text-muted)',
            border: 'none',
            cursor: 'pointer',
            padding: '6px 8px',
            fontFamily: 'var(--font-heading)',
            fontSize: 14,
            fontWeight: 700,
            lineHeight: 1,
            width: 30,
            height: 30,
          }}
        >
          P
        </button>
        {portals.open && (
          <div
            className="absolute right-0 top-full mt-2 z-[100] rounded-xl shadow-lg overflow-hidden"
            style={{ width: 220, background: 'var(--bg-card)', border: '1px solid var(--border)' }}
          >
            <div className="px-4 py-2.5" style={{ borderBottom: '1px solid var(--border)' }}>
              <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Portals</span>
            </div>
            <a
              href="/dashboard/connectivity"
              className="flex items-center gap-2.5 px-4 py-3 text-[13px] font-medium no-underline transition-all"
              style={{ color: 'var(--text)', borderBottom: '1px solid var(--border)' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-secondary)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.3" />
                <path d="M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3M3.5 3.5l2 2M10.5 10.5l2 2M3.5 12.5l2-2M10.5 5.5l2-2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
              Connectivity
            </a>
            <a
              href="/dashboard?tab=client"
              className="flex items-center gap-2.5 px-4 py-3 text-[13px] font-medium no-underline transition-all"
              style={{ color: 'var(--text)', borderBottom: '1px solid var(--border)' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-secondary)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.3" />
                <path d="M2 6h12" stroke="currentColor" strokeWidth="1.3" />
                <circle cx="4.5" cy="4" r="0.7" fill="currentColor" />
                <circle cx="7" cy="4" r="0.7" fill="currentColor" />
              </svg>
              Client Portals
            </a>
            <a
              href="/dashboard?tab=activity"
              className="flex items-center gap-2.5 px-4 py-3 text-[13px] font-medium no-underline transition-all"
              style={{ color: 'var(--text)' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-secondary)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M3 2h10v12H3z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                <path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
              Changelog
            </a>
          </div>
        )}
      </div>

      {/* Insights — dashboard icon */}
      <a
        href="/dashboard/insights"
        title="Insights"
        className="flex items-center justify-center rounded-lg transition-all no-underline"
        style={{
          color: 'var(--text-muted)',
          padding: '6px 8px',
        }}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M8 1v14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M5.5 4C5.5 4 6.5 2.5 8 2.5s3 1 3 2.25S9.5 7 8 7s-3 .75-3 2.25S6.5 13.5 8 13.5s2.5-1.5 2.5-1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </a>

      {/* People */}
      <div ref={manage.ref} style={{ position: 'relative' }}>
        <button
          onClick={() => { const next = !manage.open; closeAll(); manage.setOpen(next); }}
          title="People"
          className="flex items-center justify-center rounded-lg transition-all"
          style={{
            background: manage.open ? 'var(--tag-bg)' : 'transparent',
            color: manage.open ? 'var(--tag-text)' : 'var(--text-muted)',
            border: 'none',
            cursor: 'pointer',
            padding: '6px 8px',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="6" cy="5.5" r="2.5" stroke="currentColor" strokeWidth="1.3" />
            <path d="M1.5 14.5c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="11" cy="5.5" r="2" stroke="currentColor" strokeWidth="1.3" />
            <path d="M11 10c1.7 0 3.5 1.3 3.5 3.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
        </button>
        {manage.open && (
          <div
            className="absolute right-0 top-full mt-2 z-[100] rounded-xl shadow-lg overflow-hidden"
            style={{ width: 320, background: 'var(--bg-card)', border: '1px solid var(--border)', maxHeight: '80vh', overflowY: 'auto' }}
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
            <InlineProfile />
          </div>
        )}
      </div>

      {/* Alert Bell — simple icon next to dark mode */}
      <div ref={alerts.ref} style={{ position: 'relative' }}>
        <button
          onClick={() => { const next = !alerts.open; closeAll(); alerts.setOpen(next); }}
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

function InlineProfile() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [hasPassword, setHasPassword] = useState(false);

  useEffect(() => {
    fetch('/api/v1/profile')
      .then((r) => r.json())
      .then((data) => {
        setFirstName(data.firstName || '');
        setLastName(data.lastName || '');
        setEmail(data.email || '');
        setHasPassword(data.hasPassword || false);
      })
      .catch(() => setError('Failed to load profile'))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave() {
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const body: any = { firstName, lastName, email };
      if (newPassword) {
        body.newPassword = newPassword;
        if (hasPassword) body.currentPassword = currentPassword;
      }
      const res = await fetch('/api/v1/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Update failed');
        return;
      }
      const data = await res.json();
      setFirstName(data.firstName);
      setLastName(data.lastName);
      setEmail(data.email);
      setHasPassword(data.hasPassword);
      setCurrentPassword('');
      setNewPassword('');
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/v1/auth/logout', { method: 'POST' });
    window.location.href = '/';
  }

  if (loading) {
    return (
      <div style={{ padding: 20, textAlign: 'center' }}>
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Loading...</span>
      </div>
    );
  }

  return (
    <>
      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
        <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Myself</span>
      </div>
      <div style={{ padding: '12px 16px' }} className="flex flex-col gap-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-muted)' }}>First Name</label>
            <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} className="w-full text-[13px] px-2.5 py-1.5 rounded-lg" style={{ border: '1px solid var(--border)', outline: 'none', background: 'var(--bg)' }} />
          </div>
          <div>
            <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-muted)' }}>Last Name</label>
            <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-full text-[13px] px-2.5 py-1.5 rounded-lg" style={{ border: '1px solid var(--border)', outline: 'none', background: 'var(--bg)' }} />
          </div>
        </div>
        <div>
          <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-muted)' }}>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full text-[13px] px-2.5 py-1.5 rounded-lg" style={{ border: '1px solid var(--border)', outline: 'none', background: 'var(--bg)' }} />
        </div>
        {hasPassword && (
          <div>
            <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-muted)' }}>Current Password</label>
            <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Required to change password" className="w-full text-[13px] px-2.5 py-1.5 rounded-lg" style={{ border: '1px solid var(--border)', outline: 'none', background: 'var(--bg)' }} />
          </div>
        )}
        <div>
          <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-muted)' }}>{hasPassword ? 'New Password' : 'Set Password'}</label>
          <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder={hasPassword ? 'Leave blank to keep current' : 'Set a password'} className="w-full text-[13px] px-2.5 py-1.5 rounded-lg" style={{ border: '1px solid var(--border)', outline: 'none', background: 'var(--bg)' }} />
        </div>
        {error && <p className="text-xs" style={{ color: 'var(--pill-red-text)' }}>{error}</p>}
        <button onClick={handleSave} disabled={saving} className="w-full py-1.5 rounded-lg text-[13px] font-medium text-white" style={{ background: 'var(--accent)', border: 'none', cursor: 'pointer', opacity: saving ? 0.6 : 1 }}>
          {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Changes'}
        </button>
      </div>
      <div style={{ borderTop: '1px solid var(--border)', padding: '10px 16px' }}>
        <button onClick={handleLogout} className="w-full text-[13px] font-medium flex items-center justify-center gap-1.5 py-1.5 rounded-lg" style={{ color: 'var(--pill-red-text)', background: 'var(--pill-red-bg)', border: 'none', cursor: 'pointer' }}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M5 1.5H3C2.17 1.5 1.5 2.17 1.5 3v8c0 .83.67 1.5 1.5 1.5h2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            <path d="M9.5 10l3-3-3-3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M12.5 7H5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          Log out
        </button>
      </div>
    </>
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
