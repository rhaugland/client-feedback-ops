'use client';

export function LogoutButton() {
  async function handleLogout() {
    await fetch('/api/v1/auth/logout', { method: 'POST' });
    window.location.href = '/';
  }

  return (
    <button
      onClick={handleLogout}
      className="text-sm font-medium flex items-center gap-1.5"
      style={{
        color: 'var(--text-muted)',
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        fontFamily: 'inherit',
      }}
    >
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <path d="M5 1.5H3C2.17 1.5 1.5 2.17 1.5 3v8c0 .83.67 1.5 1.5 1.5h2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M9.5 10l3-3-3-3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M12.5 7H5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
      Log out
    </button>
  );
}
