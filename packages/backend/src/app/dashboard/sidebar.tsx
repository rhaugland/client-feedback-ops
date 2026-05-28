'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, usePathname } from 'next/navigation';

interface SidebarProps {
  inboxCount: number;
}

export function Sidebar({ inboxCount: initialInbox }: SidebarProps) {

  const [counts, setCounts] = useState({
    inbox: initialInbox,
  });

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/v1/counts');
        if (res.ok) setCounts(await res.json());
      } catch {}
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const [collapsed, setCollapsed] = useState(false);

  const searchParams = useSearchParams();
  const pathname = usePathname();
  const isSubpage = pathname !== '/dashboard';
  const currentTab = isSubpage ? null : (searchParams.get('tab') || 'inbox');

  return (
    <aside
      className="flex-shrink-0 flex flex-col"
      style={{
        width: collapsed ? 52 : 200,
        transition: 'width 0.2s ease',
        borderRight: '1px solid var(--border)',
        background: 'color-mix(in srgb, var(--bg) 50%, transparent)',
        paddingTop: 8,
        paddingBottom: 16,
        overflow: 'hidden',
      }}
    >
      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex items-center justify-end px-3 mb-1 py-1.5 rounded-lg transition-all"
        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', width: '100%' }}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          {collapsed ? (
            <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          )}
        </svg>
      </button>

      <nav className="flex flex-col gap-0.5 px-2 flex-1" style={{ overflowY: 'auto' }}>
        {/* Inbox */}
        <div style={{ background: 'var(--bg-card)', borderRadius: 8, padding: '4px 0', marginBottom: 2 }}>
          <a
            href="/dashboard"
            title={collapsed ? 'Inbox' : undefined}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium no-underline transition-all"
            style={{
              color: currentTab === 'inbox' ? 'var(--tag-text)' : 'var(--text-muted)',
              background: currentTab === 'inbox' ? 'var(--tag-bg)' : 'transparent',
              borderLeft: currentTab === 'inbox' ? '3px solid #7C3AED' : '3px solid transparent',
              justifyContent: collapsed ? 'center' : undefined,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="1.5" y="3" width="13" height="10" rx="2" stroke="currentColor" strokeWidth="1.3" />
              <path d="M1.5 6L8 10L14.5 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
            {!collapsed && <span className="flex-1">Inbox</span>}
            {!collapsed && counts.inbox > 0 && (
              <span
                className="text-[11px] font-semibold px-1.5 py-0.5 rounded-full min-w-[20px] text-center"
                style={{ background: 'var(--border)', color: 'var(--text-muted)' }}
              >
                {counts.inbox}
              </span>
            )}
          </a>
        </div>
      </nav>

    </aside>
  );
}
