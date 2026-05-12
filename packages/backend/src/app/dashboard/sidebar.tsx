'use client';

import { useState } from 'react';
import { useSearchParams, usePathname } from 'next/navigation';

interface SidebarProject {
  id: string;
  name: string;
}

interface SidebarProps {
  inboxCount: number;
  feedbackCount: number;
  supportCount: number;
  ponderingCount: number;
  askingCount: number;
  workingCount: number;
  completedCount: number;
  taskCount: number;
  hasFeedback: boolean;
  hasSupport: boolean;
  hasClient: boolean;
  projects: SidebarProject[];
}

interface NavLink {
  key: string;
  label: string;
  icon: React.ReactNode;
}

const clientChannelItems: NavLink[] = [
  {
    key: 'feedback',
    label: 'Feedback',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M2 3h12v8.5H5.5L2 14V3z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    key: 'support',
    label: 'Support',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3" />
        <path d="M6 6.5a2 2 0 113.5 1.5c-.5.4-1.5.8-1.5 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="8" cy="11.5" r="0.5" fill="currentColor" />
      </svg>
    ),
  },
];

const internalChannelItems: NavLink[] = [
  {
    key: 'tasks',
    label: 'Tasks',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.3" />
        <path d="M5 8l2 2 4-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

const intelligenceItems: NavLink[] = [
  {
    key: 'actions',
    label: 'AI Action Items',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M8 2v1M8 13v1M2 8h1M13 8h1M4 4l.7.7M11.3 11.3l.7.7M12 4l-.7.7M4.7 11.3L4 12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="8" cy="8" r="3" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    ),
  },
  {
    key: 'costs',
    label: 'Costs',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M8 1v14M5.5 3.5C5.5 3.5 6.5 2.5 8 2.5s3 1 3 2.25S9.5 7 8 7s-3 .75-3 2.25S6.5 13.5 8 13.5s2.5-1 2.5-1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

const buildsItems: NavLink[] = [
  {
    key: 'builds-ai',
    label: 'AI Builds',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M8 2l1.5 3.5L13 7l-3.5 1.5L8 12l-1.5-3.5L3 7l3.5-1.5L8 2z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    key: 'builds-team',
    label: 'Team Builds',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <circle cx="6" cy="5.5" r="2" stroke="currentColor" strokeWidth="1.3" />
        <path d="M2 13c0-2 1.5-3.5 4-3.5s4 1.5 4 3.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M11 6h3M12.5 4.5v3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    ),
  },
];

export function Sidebar({ inboxCount, feedbackCount, supportCount, ponderingCount, askingCount, workingCount, completedCount, taskCount, hasFeedback, hasSupport, hasClient, projects }: SidebarProps) {
  const countsByKey: Record<string, number> = {
    feedback: feedbackCount,
    support: supportCount,
    tasks: taskCount,
  };

  const [selectedProjectIds, setSelectedProjectIds] = useState<Set<string>>(
    new Set(projects.map((p) => p.id))
  );
  const [collapsed, setCollapsed] = useState(false);
  const [stageOpen, setStageOpen] = useState(true);
  const [channelsOpen, setChannelsOpen] = useState(true);
  const [clientSubOpen, setClientSubOpen] = useState(true);
  const [internalSubOpen, setInternalSubOpen] = useState(true);
  const [intelligenceOpen, setIntelligenceOpen] = useState(true);
  const [buildsOpen, setBuildsOpen] = useState(true);
  const [projectsDropdownOpen, setProjectsDropdownOpen] = useState(false);

  function toggleSidebarProject(id: string) {
    const next = new Set(selectedProjectIds);
    if (next.has(id)) {
      if (next.size <= 1) return;
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedProjectIds(next);
    window.dispatchEvent(new CustomEvent('tc-project-filter', { detail: Array.from(next) }));
  }

  const searchParams = useSearchParams();
  const pathname = usePathname();
  const isSubpage = pathname !== '/dashboard';
  const currentTab = isSubpage ? null : (searchParams.get('tab') || 'inbox');

  const hiddenKeys = new Set<string>();
  if (!hasFeedback) hiddenKeys.add('feedback');
  if (!hasSupport) hiddenKeys.add('support');
  if (!hasClient) hiddenKeys.add('client');

  function renderLink(item: NavLink) {
    if (hiddenKeys.has(item.key)) return null;
    const isActive = currentTab === item.key;
    const href = `/dashboard?tab=${item.key}`;
    return (
      <a
        key={item.key}
        href={href}
        title={collapsed ? item.label : undefined}
        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium no-underline transition-all"
        style={{
          color: isActive ? 'var(--accent)' : 'var(--text-muted)',
          background: isActive ? 'var(--accent-light)' : 'transparent',
          justifyContent: collapsed ? 'center' : undefined,
        }}
      >
        {item.icon}
        {!collapsed && <span className="flex-1">{item.label}</span>}
        {!collapsed && item.key in countsByKey && countsByKey[item.key] > 0 && (
          <span
            className="text-[11px] font-medium px-1.5 py-0.5 rounded-full min-w-[20px] text-center"
            style={{ background: 'var(--border)', color: 'var(--text-muted)' }}
          >
            {countsByKey[item.key]}
          </span>
        )}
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
          color: isActive ? 'var(--accent)' : 'var(--text-muted)',
          background: isActive ? 'var(--accent-light)' : 'transparent',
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
      return <div style={{ height: 1, background: 'var(--border)', margin: '8px 8px 4px' }} />;
    }
    return (
      <button
        onClick={onToggle}
        className="flex items-center gap-1.5 pt-4 pb-1.5 px-2 w-full text-left"
        style={{ background: 'none', border: 'none', cursor: 'pointer' }}
      >
        <svg
          width="8" height="8" viewBox="0 0 8 8" fill="none"
          style={{ transform: open ? 'rotate(90deg)' : '', transition: 'transform 0.15s', flexShrink: 0 }}
        >
          <path d="M2 1l4 3-4 3" stroke="var(--text-muted)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.5" />
        </svg>
        <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>
          {label}
        </span>
      </button>
    );
  }

  function SubHeader({ label, open, onToggle }: { label: string; open: boolean; onToggle: () => void }) {
    if (collapsed) return null;
    return (
      <button
        onClick={onToggle}
        className="flex items-center gap-1.5 pt-2 pb-1 px-2 ml-2 w-full text-left"
        style={{ background: 'none', border: 'none', cursor: 'pointer' }}
      >
        <svg
          width="7" height="7" viewBox="0 0 8 8" fill="none"
          style={{ transform: open ? 'rotate(90deg)' : '', transition: 'transform 0.15s', flexShrink: 0 }}
        >
          <path d="M2 1l4 3-4 3" stroke="var(--text-muted)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.4" />
        </svg>
        <span className="text-[10px] font-medium tracking-wide" style={{ color: 'var(--text-muted)', opacity: 0.5 }}>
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
          color: isActive ? 'var(--accent)' : 'var(--text-muted)',
          background: isActive ? 'var(--accent-light)' : 'transparent',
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
        background: 'rgba(250, 248, 245, 0.5)',
        paddingTop: 8,
        paddingBottom: 16,
        overflow: 'hidden',
      }}
    >
      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex items-center justify-center mx-2 mb-1 py-1.5 rounded-lg transition-all"
        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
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
        {/* Inbox — top of nav */}
        <div>
          <a
            href="/dashboard"
            title={collapsed ? 'Inbox' : undefined}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium no-underline transition-all"
            style={{
              color: currentTab === 'inbox' ? 'var(--accent)' : 'var(--text-muted)',
              background: currentTab === 'inbox' ? 'var(--accent-light)' : 'transparent',
              justifyContent: collapsed ? 'center' : undefined,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="1.5" y="3" width="13" height="10" rx="2" stroke="currentColor" strokeWidth="1.3" />
              <path d="M1.5 6L8 10L14.5 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
            {!collapsed && <span className="flex-1">Inbox</span>}
            {!collapsed && inboxCount > 0 && (
              <span
                className="text-[11px] font-semibold px-1.5 py-0.5 rounded-full min-w-[20px] text-center"
                style={{ background: 'var(--border)', color: 'var(--text-muted)' }}
              >
                {inboxCount}
              </span>
            )}
          </a>
          {!collapsed && projects.length > 1 && (
            <div className="relative ml-[26px] px-3 py-1">
              <button
                onClick={() => setProjectsDropdownOpen(!projectsDropdownOpen)}
                className="flex items-center gap-1.5 text-[11px] font-medium transition-all"
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: selectedProjectIds.size < projects.length ? 'var(--accent)' : 'var(--text-muted)',
                }}
              >
                Projects
                <svg width="8" height="8" viewBox="0 0 8 8" fill="none"
                  style={{ transform: projectsDropdownOpen ? 'rotate(180deg)' : '', transition: 'transform 0.15s' }}>
                  <path d="M1.5 3L4 5.5L6.5 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {selectedProjectIds.size < projects.length && (
                  <span className="text-[10px] font-medium px-1 rounded-full" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                    {selectedProjectIds.size}/{projects.length}
                  </span>
                )}
              </button>
              {projectsDropdownOpen && (
                <div className="absolute left-3 top-full mt-1 z-50 rounded-lg shadow-lg py-1 min-w-[160px]"
                  style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border)' }}>
                  {projects.map((p) => {
                    const isOn = selectedProjectIds.has(p.id);
                    return (
                      <button
                        key={p.id}
                        onClick={() => toggleSidebarProject(p.id)}
                        className="flex items-center gap-2 w-full text-left px-3 py-1.5 text-[12px] transition-all"
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: isOn ? 'var(--text)' : 'var(--text-muted)' }}
                      >
                        <span className="flex-shrink-0 rounded"
                          style={{ width: 14, height: 14, border: `1.5px solid ${isOn ? 'var(--accent)' : 'var(--border)'}`, background: isOn ? 'var(--accent)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {isOn && <svg width="8" height="8" viewBox="0 0 8 8" fill="none"><path d="M1.5 4L3.5 6L6.5 2" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                        </span>
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Stage — below inbox */}
        <SectionHeader label="Stage" open={stageOpen} onToggle={() => setStageOpen(!stageOpen)} />
        {(collapsed || stageOpen) && (
          <>
            {stageLink('stage-pondering', 'Pondering', <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.3" /><path d="M8 8.5v.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /><circle cx="8" cy="11" r="0.75" fill="currentColor" /><path d="M6.5 5.5c0-1 .7-1.5 1.5-1.5s1.5.5 1.5 1.5-.7 1.2-1.5 1.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" /></svg>, ponderingCount)}
            {stageLink('stage-asking', 'Asking', <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 3h12v7H6l-4 3V3z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /><path d="M5 6.5h6M5 8.5h4" stroke="currentColor" strokeWidth="1" strokeLinecap="round" /></svg>, askingCount)}
            {stageLink('stage-working', 'Working', <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8.5l3 3 7-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /><path d="M8 2v2M13 5l-1.5 1M3 5l1.5 1" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity="0.5" /></svg>, workingCount)}
            {stageLink('stage-completed', 'Completed', <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.3" /><path d="M5 8l2 2 4-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>, completedCount)}
          </>
        )}

        {/* Channels */}
        <SectionHeader label="Channels" open={channelsOpen} onToggle={() => setChannelsOpen(!channelsOpen)} />
        {(collapsed || channelsOpen) && (
          <>
            <SubHeader label="Client" open={clientSubOpen} onToggle={() => setClientSubOpen(!clientSubOpen)} />
            {(collapsed || clientSubOpen) && clientChannelItems.map(renderLink)}
            <SubHeader label="Internal" open={internalSubOpen} onToggle={() => setInternalSubOpen(!internalSubOpen)} />
            {(collapsed || internalSubOpen) && internalChannelItems.map(renderLink)}
          </>
        )}

        {/* Intelligence */}
        <SectionHeader label="Intelligence" open={intelligenceOpen} onToggle={() => setIntelligenceOpen(!intelligenceOpen)} />
        {(collapsed || intelligenceOpen) && intelligenceItems.map(renderLink)}

        {/* Builds */}
        <SectionHeader label="Builds" open={buildsOpen} onToggle={() => setBuildsOpen(!buildsOpen)} />
        {(collapsed || buildsOpen) && buildsItems.map(renderLink)}
      </nav>

      {/* Bottom links */}
      <div className="flex flex-col gap-0.5 px-2 pt-3 mt-auto" style={{ borderTop: '1px solid var(--border)' }}>
        {bottomLink(
          '/dashboard?tab=client', currentTab === 'client',
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.3" /><path d="M2 6h12" stroke="currentColor" strokeWidth="1.3" /><circle cx="4.5" cy="4" r="0.7" fill="currentColor" /><circle cx="7" cy="4" r="0.7" fill="currentColor" /></svg>,
          'Client Portal',
        )}
        {bottomLink(
          '/dashboard/widgets', pathname === '/dashboard/widgets',
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth="1.3" /><rect x="9" y="1.5" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth="1.3" /><rect x="1.5" y="9" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth="1.3" /><rect x="9" y="9" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth="1.3" /></svg>,
          'Widgets',
        )}
        {bottomLink(
          '/dashboard/members', pathname === '/dashboard/members',
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="6" cy="5.5" r="2.5" stroke="currentColor" strokeWidth="1.3" /><path d="M1.5 14.5c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /><circle cx="11" cy="5.5" r="2" stroke="currentColor" strokeWidth="1.3" /><path d="M11 10c1.7 0 3.5 1.3 3.5 3.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
          'Members',
        )}
      </div>
    </aside>
  );
}
