'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, usePathname, useRouter } from 'next/navigation';

interface SidebarProject {
  id: string;
  name: string;
}

interface SidebarProps {
  inboxCount: number;
  ponderingCount: number;
  workingCount: number;
  completedCount: number;
  projects: SidebarProject[];
}

interface NavLink {
  key: string;
  label: string;
  icon: React.ReactNode;
}


const insightsItems: NavLink[] = [
  {
    key: 'costs',
    label: 'Costs',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M8 1v14M5.5 3.5C5.5 3.5 6.5 2.5 8 2.5s3 1 3 2.25S9.5 7 8 7s-3 .75-3 2.25S6.5 13.5 8 13.5s2.5-1 2.5-1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    key: 'activity',
    label: 'Activity',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3" />
        <path d="M8 4.5v4l3 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    key: 'client',
    label: 'Client Portals',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.3" />
        <path d="M2 6h12" stroke="currentColor" strokeWidth="1.3" />
        <circle cx="4.5" cy="4" r="0.7" fill="currentColor" />
        <circle cx="7" cy="4" r="0.7" fill="currentColor" />
      </svg>
    ),
  },
];


export function Sidebar({ inboxCount: initialInbox, ponderingCount: initialPondering, workingCount: initialWorking, completedCount: initialCompleted, projects }: SidebarProps) {

  const [counts, setCounts] = useState({
    inbox: initialInbox,
    pondering: initialPondering,
    working: initialWorking,
    completed: initialCompleted,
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

  const [localProjects, setLocalProjects] = useState<SidebarProject[]>(projects);
  const [selectedProjectIds, setSelectedProjectIds] = useState<Set<string>>(
    new Set(projects.map((p) => p.id))
  );
  const [collapsed, setCollapsed] = useState(false);
  const [stageOpen, setStageOpen] = useState(true);
  const [insightsOpen, setInsightsOpen] = useState(true);
  const [connectivityOpen, setConnectivityOpen] = useState(true);
  const [contentOpen, setContentOpen] = useState(true);
  const [projectsDropdownOpen, setProjectsDropdownOpen] = useState(false);
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [creating, setCreating] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [focusOpen, setFocusOpen] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const router = useRouter();

  async function createProject() {
    const name = newProjectName.trim();
    if (!name || creating) return;
    setCreating(true);
    try {
      const res = await fetch('/api/v1/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        const created = await res.json();
        setLocalProjects((prev) => [...prev, { id: created.id, name: created.name }]);
        setSelectedProjectIds((prev) => new Set([...prev, created.id]));
        window.dispatchEvent(new CustomEvent('tc-project-filter', { detail: [...selectedProjectIds, created.id] }));
        setNewProjectName('');
        setShowNewProject(false);
        router.refresh();
      }
    } finally {
      setCreating(false);
    }
  }

  async function deleteProject(id: string) {
    if (deletingId) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/v1/projects/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setConfirmDeleteId(null);
        setLocalProjects((prev) => prev.filter((p) => p.id !== id));
        const next = new Set(selectedProjectIds);
        next.delete(id);
        if (next.size === 0) {
          const remaining = localProjects.find((p) => p.id !== id);
          if (remaining) next.add(remaining.id);
        }
        setSelectedProjectIds(next);
        window.dispatchEvent(new CustomEvent('tc-project-filter', { detail: Array.from(next) }));
        router.refresh();
      }
    } finally {
      setDeletingId(null);
    }
  }

  async function renameProject(id: string) {
    const name = renameValue.trim();
    if (!name) { setRenamingId(null); return; }
    const res = await fetch(`/api/v1/projects/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      setLocalProjects((prev) => prev.map((p) => p.id === id ? { ...p, name } : p));
      setRenamingId(null);
      router.refresh();
    }
  }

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
          color: isActive ? '#7C3AED' : 'var(--text-muted)',
          background: isActive ? '#F0EBFF' : 'transparent',
          borderLeft: isActive ? '3px solid #7C3AED' : '3px solid transparent',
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
          color: isActive ? '#7C3AED' : 'var(--text-muted)',
          background: isActive ? '#F0EBFF' : 'transparent',
          borderLeft: isActive ? '3px solid #7C3AED' : '3px solid transparent',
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
          color: isActive ? '#7C3AED' : 'var(--text-muted)',
          background: isActive ? '#F0EBFF' : 'transparent',
          borderLeft: isActive ? '3px solid #7C3AED' : '3px solid transparent',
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
              color: currentTab === 'inbox' ? '#7C3AED' : 'var(--text-muted)',
              background: currentTab === 'inbox' ? '#F0EBFF' : 'transparent',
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
          {!collapsed && localProjects.length >= 1 && (
            <div className="relative ml-[26px] px-3 py-1">
              <button
                onClick={() => setProjectsDropdownOpen(!projectsDropdownOpen)}
                className="flex items-center gap-1.5 text-[11px] font-medium transition-all"
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: selectedProjectIds.size < localProjects.length ? 'var(--accent)' : 'var(--text-muted)',
                }}
              >
                Projects
                <svg width="8" height="8" viewBox="0 0 8 8" fill="none"
                  style={{ transform: projectsDropdownOpen ? 'rotate(180deg)' : '', transition: 'transform 0.15s' }}>
                  <path d="M1.5 3L4 5.5L6.5 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {selectedProjectIds.size < localProjects.length && (
                  <span className="text-[10px] font-medium px-1 rounded-full" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                    {selectedProjectIds.size}/{localProjects.length}
                  </span>
                )}
              </button>
              {projectsDropdownOpen && (
                <div className="absolute left-0 top-full mt-1 z-50 rounded-lg shadow-lg py-1 min-w-[160px]"
                  style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border)' }}>
                  {localProjects.map((p) => {
                    const isOn = selectedProjectIds.has(p.id);
                    return (
                      <div key={p.id}>
                        {confirmDeleteId === p.id ? (
                          <div className="flex items-center gap-1.5 px-3 py-1.5">
                            <span className="text-[11px]" style={{ color: '#DC2626' }}>Delete?</span>
                            <button
                              onClick={(e) => { e.stopPropagation(); deleteProject(p.id); }}
                              disabled={deletingId === p.id}
                              className="text-[10px] font-medium px-1.5 py-0.5 rounded"
                              style={{ background: '#DC2626', color: '#fff', border: 'none', cursor: 'pointer', opacity: deletingId === p.id ? 0.6 : 1 }}
                            >
                              {deletingId === p.id ? '...' : 'Yes'}
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(null); }}
                              className="text-[10px] font-medium px-1.5 py-0.5 rounded"
                              style={{ background: '#f3f3f3', border: '1px solid #d0d0d0', cursor: 'pointer' }}
                            >
                              No
                            </button>
                          </div>
                        ) : renamingId === p.id ? (
                          <div className="flex items-center gap-1 px-3 py-1">
                            <input
                              type="text"
                              value={renameValue}
                              onChange={(e) => setRenameValue(e.target.value)}
                              onKeyDown={(e) => { if (e.key === 'Enter') renameProject(p.id); if (e.key === 'Escape') setRenamingId(null); }}
                              autoFocus
                              className="text-[12px] px-1.5 py-0.5 rounded flex-1"
                              style={{ border: '1px solid var(--border)', background: 'var(--bg)', outline: 'none', minWidth: 0 }}
                              maxLength={100}
                            />
                            <button
                              onClick={(e) => { e.stopPropagation(); renameProject(p.id); }}
                              className="text-[10px] font-medium px-1.5 py-0.5 rounded"
                              style={{ background: 'var(--accent)', color: '#fff', border: 'none', cursor: 'pointer' }}
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => toggleSidebarProject(p.id)}
                            className="flex items-center gap-2 w-full text-left px-3 py-1.5 text-[12px] transition-all"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: isOn ? 'var(--text)' : 'var(--text-muted)' }}
                          >
                            <span className="flex-shrink-0 rounded"
                              style={{ width: 14, height: 14, border: `1.5px solid ${isOn ? 'var(--accent)' : 'var(--border)'}`, background: isOn ? 'var(--accent)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              {isOn && <svg width="8" height="8" viewBox="0 0 8 8" fill="none"><path d="M1.5 4L3.5 6L6.5 2" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                            </span>
                            <span
                              className="flex-1"
                              onDoubleClick={(e) => { e.stopPropagation(); e.preventDefault(); setRenamingId(p.id); setRenameValue(p.name); }}
                              title="Double-click to rename"
                            >{p.name}</span>
                            {localProjects.length > 1 && (
                              <span
                                onClick={(e) => { e.stopPropagation(); e.preventDefault(); setConfirmDeleteId(p.id); }}
                                title={`Delete ${p.name}`}
                                style={{ color: '#bbb', fontSize: 11, lineHeight: 1, cursor: 'pointer', padding: '0 2px' }}
                              >
                                x
                              </span>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}

                  {/* Divider + New Project */}
                  <div style={{ height: 1, background: 'var(--border)', margin: '4px 8px' }} />
                  {showNewProject ? (
                    <div className="px-3 py-2 flex flex-col gap-1.5">
                      <input
                        type="text"
                        value={newProjectName}
                        onChange={(e) => setNewProjectName(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') createProject(); if (e.key === 'Escape') { setShowNewProject(false); setNewProjectName(''); } }}
                        placeholder="Project name"
                        autoFocus
                        className="text-[11px] px-2 py-1 rounded"
                        style={{ border: '1px solid var(--border)', background: 'var(--bg)', outline: 'none', width: '100%' }}
                        maxLength={100}
                      />
                      <div className="flex gap-1">
                        <button
                          onClick={createProject}
                          disabled={!newProjectName.trim() || creating}
                          className="text-[10px] font-medium px-2 py-1 rounded text-white"
                          style={{ background: newProjectName.trim() ? 'var(--accent)' : '#ccc', border: 'none', cursor: newProjectName.trim() ? 'pointer' : 'default' }}
                        >
                          {creating ? '...' : 'Create'}
                        </button>
                        <button
                          onClick={() => { setShowNewProject(false); setNewProjectName(''); }}
                          className="text-[10px] font-medium px-2 py-1 rounded"
                          style={{ background: 'var(--bg)', border: '1px solid var(--border)', cursor: 'pointer' }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowNewProject(true)}
                      className="flex items-center gap-2 w-full text-left px-3 py-1.5 text-[12px] transition-all"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent)' }}
                    >
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <path d="M6 2v8M2 6h8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                      </svg>
                      New Project
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Focus Mode Launcher */}
        <div style={{ marginTop: 8 }}>
          <div style={{ background: 'var(--bg-card)', borderRadius: 8, padding: '4px 0' }}>
            <div className="relative">
              <button
                onClick={() => setFocusOpen(!focusOpen)}
                title={collapsed ? 'Focus Mode' : undefined}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium w-full"
                style={{
                  color: 'var(--text-muted)',
                  background: focusOpen ? '#F0EBFF' : 'transparent',
                  borderLeft: '3px solid transparent',
                  border: 'none',
                  cursor: 'pointer',
                  justifyContent: collapsed ? 'center' : undefined,
                }}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3" />
                  <circle cx="8" cy="8" r="2.5" stroke="currentColor" strokeWidth="1.3" />
                  <path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
                {!collapsed && <span className="flex-1 text-left">Focus</span>}
              </button>
              {focusOpen && !collapsed && (
                <div
                  className="absolute left-0 top-full mt-1 z-50 rounded-lg shadow-lg py-1 min-w-[180px]"
                  style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border)' }}
                >
                  <a href="/dashboard/focus/email" className="flex items-center gap-2 px-3 py-2 text-xs no-underline transition-all" style={{ color: 'var(--text)', cursor: 'pointer' }}>
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="3.5" width="13" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.3" /><path d="M1.5 5.5l6.5 4 6.5-4" stroke="currentColor" strokeWidth="1.3" /></svg>
                    Email Triage
                  </a>
                  <a href="/dashboard/focus/feedback" className="flex items-center gap-2 px-3 py-2 text-xs no-underline transition-all" style={{ color: 'var(--text)', cursor: 'pointer' }}>
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M2 3h12v8H5l-3 3V3z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>
                    Feedback
                  </a>
                  <a href="/dashboard/focus/support" className="flex items-center gap-2 px-3 py-2 text-xs no-underline transition-all" style={{ color: 'var(--text)', cursor: 'pointer' }}>
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.3" /><path d="M6 6.5c0-1 .7-1.5 2-1.5s2 .5 2 1.5-.7 1.2-2 1.5v1" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" /><circle cx="8" cy="11.5" r="0.6" fill="currentColor" /></svg>
                    Support
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Stage — below inbox */}
        <div style={{ marginTop: 8 }}>
          <SectionHeader label="Stage" open={stageOpen} onToggle={() => setStageOpen(!stageOpen)} />
          {(collapsed || stageOpen) && (
            <div style={{ background: 'var(--bg-card)', borderRadius: 8, padding: '4px 0' }}>
              {stageLink('stage-working', 'Working', <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8.5l3 3 7-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /><path d="M8 2v2M13 5l-1.5 1M3 5l1.5 1" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity="0.5" /></svg>, counts.working)}
              {stageLink('stage-pondering', 'Pondering', <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.3" /><path d="M8 8.5v.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /><circle cx="8" cy="11" r="0.75" fill="currentColor" /><path d="M6.5 5.5c0-1 .7-1.5 1.5-1.5s1.5.5 1.5 1.5-.7 1.2-1.5 1.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" /></svg>, counts.pondering)}
              {stageLink('stage-completed', 'Completed', <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.3" /><path d="M5 8l2 2 4-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>, counts.completed)}
            </div>
          )}
        </div>

        {/* Insights */}
        <div style={{ marginTop: 4 }}>
          <SectionHeader label="Insights" open={insightsOpen} onToggle={() => setInsightsOpen(!insightsOpen)} />
          {(collapsed || insightsOpen) && (
            <div style={{ background: 'var(--bg-card)', borderRadius: 8, padding: '4px 0' }}>
              {insightsItems.map(renderLink)}
            </div>
          )}
        </div>

        {/* Content */}
        <div style={{ marginTop: 4 }}>
          <SectionHeader label="Content" open={contentOpen} onToggle={() => setContentOpen(!contentOpen)} />
          {(collapsed || contentOpen) && (
            <div style={{ background: 'var(--bg-card)', borderRadius: 8, padding: '4px 0' }}>
              {bottomLink(
                '/dashboard/polls', pathname === '/dashboard/polls',
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="2" y="3" width="3" height="10" rx="1" stroke="currentColor" strokeWidth="1.3" />
                  <rect x="6.5" y="6" width="3" height="7" rx="1" stroke="currentColor" strokeWidth="1.3" />
                  <rect x="11" y="1" width="3" height="12" rx="1" stroke="currentColor" strokeWidth="1.3" />
                </svg>,
                'Polls',
              )}
              {bottomLink(
                '/dashboard/forms', pathname === '/dashboard/forms',
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="2" y="1.5" width="12" height="13" rx="2" stroke="currentColor" strokeWidth="1.3" />
                  <path d="M5 5h6M5 8h6M5 11h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>,
                'Forms',
              )}
            </div>
          )}
        </div>

        {/* Connectivity */}
        <div style={{ marginTop: 4 }}>
          <SectionHeader label="Connectivity" open={connectivityOpen} onToggle={() => setConnectivityOpen(!connectivityOpen)} />
          {(collapsed || connectivityOpen) && (
            <div style={{ background: 'var(--bg-card)', borderRadius: 8, padding: '4px 0' }}>
              {bottomLink(
                '/dashboard/widgets', pathname === '/dashboard/widgets',
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 1.5v3M12.5 3.5l-2 2M3.5 3.5l2 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /><rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.3" /><path d="M6 10h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
                'Install Widgets',
              )}
              {bottomLink(
                '/dashboard/slack', pathname === '/dashboard/slack',
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M3.5 10a1.5 1.5 0 113 0v3.5a1.5 1.5 0 11-3 0V10zM10 3.5a1.5 1.5 0 110 3H6.5a1.5 1.5 0 110-3H10zM13.5 10a1.5 1.5 0 110 3H10a1.5 1.5 0 110-3h3.5zM6 2.5a1.5 1.5 0 113 0V6a1.5 1.5 0 11-3 0V2.5z" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
                </svg>,
                'Slack',
              )}
              {bottomLink(
                '/dashboard/settings/gmail', pathname === '/dashboard/settings/gmail',
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="1.5" y="3.5" width="13" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
                  <path d="M1.5 5.5l6.5 4 6.5-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>,
                'Email',
              )}
            </div>
          )}
        </div>

      </nav>

    </aside>
  );
}
