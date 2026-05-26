'use client';

import { useState, useEffect, useRef } from 'react';

export function ProfileMenu() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [hasPassword, setHasPassword] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError('');
    setSaved(false);
    setCurrentPassword('');
    setNewPassword('');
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
  }, [open]);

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

  return (
    <div ref={menuRef} style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center justify-center rounded-lg transition-all"
        style={{
          color: open ? 'var(--accent)' : 'var(--text-muted)',
          background: open ? 'var(--tag-bg)' : 'none',
          border: 'none',
          cursor: 'pointer',
          padding: 6,
          width: 32,
          height: 32,
        }}
        title="Profile"
      >
        <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="5" r="3" stroke="currentColor" strokeWidth="1.3" />
          <path d="M2.5 14.5c0-3 2.5-5.5 5.5-5.5s5.5 2.5 5.5 5.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            right: 0,
            marginTop: 8,
            width: 320,
            background: 'var(--bg-card)',
            borderRadius: 12,
            border: '1px solid var(--border)',
            boxShadow: 'var(--shadow-lg)',
            zIndex: 100,
            overflow: 'hidden',
          }}
        >
          <div style={{ padding: '16px 20px 12px', borderBottom: '1px solid var(--border)' }}>
            <span className="text-sm font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>Profile</span>
          </div>

          {loading ? (
            <div style={{ padding: 20, textAlign: 'center' }}>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Loading...</span>
            </div>
          ) : (
            <div style={{ padding: '16px 20px' }} className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-muted)' }}>First Name</label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full text-sm px-3 py-2 rounded-lg"
                    style={{ border: '1px solid var(--border)', outline: 'none', background: 'var(--bg)' }}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-muted)' }}>Last Name</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full text-sm px-3 py-2 rounded-lg"
                    style={{ border: '1px solid var(--border)', outline: 'none', background: 'var(--bg)' }}
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-muted)' }}>Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-sm px-3 py-2 rounded-lg"
                  style={{ border: '1px solid var(--border)', outline: 'none', background: 'var(--bg)' }}
                />
              </div>
              {hasPassword && (
                <div>
                  <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-muted)' }}>Current Password</label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Required to change password"
                    className="w-full text-sm px-3 py-2 rounded-lg"
                    style={{ border: '1px solid var(--border)', outline: 'none', background: 'var(--bg)' }}
                  />
                </div>
              )}
              <div>
                <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-muted)' }}>
                  {hasPassword ? 'New Password' : 'Set Password'}
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={hasPassword ? 'Leave blank to keep current' : 'Set a password'}
                  className="w-full text-sm px-3 py-2 rounded-lg"
                  style={{ border: '1px solid var(--border)', outline: 'none', background: 'var(--bg)' }}
                />
              </div>

              {error && (
                <p className="text-xs" style={{ color: 'var(--pill-red-text)' }}>{error}</p>
              )}

              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full py-2 rounded-lg text-sm font-medium text-white"
                style={{ background: 'var(--accent)', border: 'none', cursor: 'pointer', opacity: saving ? 0.6 : 1 }}
              >
                {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Changes'}
              </button>
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--border)', padding: '12px 20px' }}>
            <button
              onClick={handleLogout}
              className="w-full text-sm font-medium flex items-center justify-center gap-1.5 py-2 rounded-lg"
              style={{
                color: 'var(--pill-red-text)',
                background: 'var(--pill-red-bg)',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M5 1.5H3C2.17 1.5 1.5 2.17 1.5 3v8c0 .83.67 1.5 1.5 1.5h2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                <path d="M9.5 10l3-3-3-3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M12.5 7H5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
