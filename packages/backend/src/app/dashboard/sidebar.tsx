'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, usePathname } from 'next/navigation';

interface SidebarProps {
  inboxCount: number;
  ponderingCount: number;
  workingCount: number;
  completedCount: number;
  dismissedCount: number;
}

interface NavLink {
  key: string;
  label: string;
  icon: React.ReactNode;
}



export function Sidebar({ inboxCount: initialInbox, ponderingCount: initialPondering, workingCount: initialWorking, completedCount: initialCompleted, dismissedCount: initialDismissed }: SidebarProps) {

  const [counts, setCounts] = useState({
    inbox: initialInbox,
    pondering: initialPondering,
    working: initialWorking,
    completed: initialCompleted,
    dismissed: initialDismissed,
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
  const [stageOpen, setStageOpen] = useState(true);
  const [connectivityOpen, setConnectivityOpen] = useState(true);

  const searchParams = useSearchParams();
  const pathname = usePathname();
  const isSubpage = pathname !== '/dashboard';
  const currentTab = isSubpage ? null : (searchParams.get('tab') || 'inbox');

  function renderLink(item: NavLink) {
    const isActive = currentTab === item.key;
    const href = `/dashboard?tab=${item.key}`;
    return (
      <a
        key={item.key}
        href={href}
        title={collapsed ? item.label : undefined}
        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium no-underline transition-all"
        style={{
          color: isActive ? 'var(--tag-text)' : 'var(--text-muted)',
          background: isActive ? 'var(--tag-bg)' : 'transparent',
          borderLeft: isActive ? '3px solid var(--tag-text)' : '3px solid transparent',
          justifyContent: collapsed ? 'center' : undefined,
        }}
      >
        {item.icon}
        {!collapsed && <span className="flex-1">{item.label}</span>}
      </a>
    );
  }

  function stageLink(key: string, label: string, icon: React.ReactNode, count: number) {
    const isActive = currentTab === key;
    return (
      <a
        key={key}
        href={`/dashboard?tab=${key}`}
        title={collapsed ? label : undefined}
        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium no-underline transition-all"
        style={{
          color: isActive ? 'var(--tag-text)' : 'var(--text-muted)',
          background: isActive ? 'var(--tag-bg)' : 'transparent',
          borderLeft: isActive ? '3px solid var(--tag-text)' : '3px solid transparent',
          justifyContent: collapsed ? 'center' : undefined,
        }}
      >
        {icon}
        {!collapsed && <span className="flex-1">{label}</span>}
        {!collapsed && count > 0 && (
          <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-full min-w-[20px] text-center"
            style={{ background: 'var(--border)', color: 'var(--text-muted)' }}>
            {count}
          </span>
        )}
      </a>
    );
  }

  function SectionHeader({ label, open, onToggle }: { label: string; open: boolean; onToggle: () => void }) {
    if (collapsed) {
      return <div style={{ height: 1, background: 'var(--border)', margin: '12px 8px 8px' }} />;
    }
    return (
      <button
        onClick={onToggle}
        className="flex items-center gap-1.5 pt-5 pb-2 px-3 w-full text-left"
        style={{ background: 'none', border: 'none', cursor: 'pointer' }}
      >
        <svg
          width="8" height="8" viewBox="0 0 8 8" fill="none"
          style={{ transform: open ? 'rotate(90deg)' : '', transition: 'transform 0.15s', flexShrink: 0 }}
        >
          <path d="M2 1l4 3-4 3" stroke="var(--text-muted)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.5" />
        </svg>
        <span className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)', opacity: 0.5, letterSpacing: '0.08em' }}>
          {label}
        </span>
      </button>
    );
  }


  function bottomLink(href: string, isActive: boolean, icon: React.ReactNode, label: string) {
    return (
      <a
        href={href}
        title={collapsed ? label : undefined}
        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium no-underline transition-all"
        style={{
          color: isActive ? 'var(--tag-text)' : 'var(--text-muted)',
          background: isActive ? 'var(--tag-bg)' : 'transparent',
          borderLeft: isActive ? '3px solid var(--tag-text)' : '3px solid transparent',
          justifyContent: collapsed ? 'center' : undefined,
        }}
      >
        {icon}
        {!collapsed && label}
      </a>
    );
  }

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

        {/* Stage — below inbox */}
        <div style={{ marginTop: 8 }}>
          <SectionHeader label="Stage" open={stageOpen} onToggle={() => setStageOpen(!stageOpen)} />
          {(collapsed || stageOpen) && (
            <div style={{ background: 'var(--bg-card)', borderRadius: 8, padding: '4px 0' }}>
              {stageLink('stage-working', 'Working', <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8.5l3 3 7-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /><path d="M8 2v2M13 5l-1.5 1M3 5l1.5 1" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity="0.5" /></svg>, counts.working)}
              {stageLink('stage-pondering', 'Pondering', <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.3" /><path d="M8 8.5v.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /><circle cx="8" cy="11" r="0.75" fill="currentColor" /><path d="M6.5 5.5c0-1 .7-1.5 1.5-1.5s1.5.5 1.5 1.5-.7 1.2-1.5 1.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" /></svg>, counts.pondering)}
              {stageLink('stage-completed', 'Completed', <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.3" /><path d="M5 8l2 2 4-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>, counts.completed)}
              {stageLink('stage-dismissed', 'Dismissed', <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>, counts.dismissed)}
            </div>
          )}
        </div>

        {/* Portals */}
        <div style={{ marginTop: 4 }}>
          <SectionHeader label="Portals" open={connectivityOpen} onToggle={() => setConnectivityOpen(!connectivityOpen)} />
          {(collapsed || connectivityOpen) && (
            <div style={{ background: 'var(--bg-card)', borderRadius: 8, padding: '4px 0' }}>
              {bottomLink(
                '/dashboard/connectivity', pathname === '/dashboard/connectivity',
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.3" />
                  <path d="M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3M3.5 3.5l2 2M10.5 10.5l2 2M3.5 12.5l2-2M10.5 5.5l2-2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>,
                'Connectivity Portal',
              )}
              {renderLink({ key: 'client', label: 'Client Portals', icon: (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.3" />
                  <path d="M2 6h12" stroke="currentColor" strokeWidth="1.3" />
                  <circle cx="4.5" cy="4" r="0.7" fill="currentColor" />
                  <circle cx="7" cy="4" r="0.7" fill="currentColor" />
                </svg>
              ) })}
              {renderLink({ key: 'activity', label: 'Changelog', icon: (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M3 2h10v12H3z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                  <path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
              ) })}
            </div>
          )}
        </div>

      </nav>

    </aside>
  );
}
