'use client';

import { useState } from 'react';

interface SerializedItem {
  id: string;
  text: string;
  votes: number;
  sentiment: number;
  type: 'feedback' | 'support';
  hasReply: boolean;
  daysOld: number;
}

interface ActionItem {
  priority: 'high' | 'medium' | 'low';
  title: string;
  action: string;
  impact: string;
  items: SerializedItem[];
}

interface ProjectData {
  projectId: string;
  projectName: string;
  feedbackCount: number;
  supportCount: number;
  actions: ActionItem[];
}

const priorityStyles: Record<string, { bg: string; color: string; border: string; label: string }> = {
  high: { bg: 'var(--pill-red-bg)', color: 'var(--pill-red-text)', border: 'var(--pill-red-text)', label: 'High Impact' },
  medium: { bg: 'var(--badge-bg)', color: 'var(--badge-text)', border: '#B8860B', label: 'Medium Impact' },
  low: { bg: '#E8F5F2', color: '#1A7F6D', border: '#1A7F6D', label: 'Quick Win' },
};

const sentimentEmojis = ['', '\u{1F624}', '\u{1F615}', '\u{1F610}', '\u{1F642}', '\u{1F60D}'];

export function ActionItemsClient({ projects }: { projects: ProjectData[] }) {
  const [selectedProject, setSelectedProject] = useState<string>('all');
  const [selectedPriority, setSelectedPriority] = useState<string>('all');
  const [doneIds, setDoneIds] = useState<Set<string>>(new Set());
  const [buildingIds, setBuildingIds] = useState<Set<string>>(new Set());

  if (projects.length === 0) {
    return (
      <div className="card p-12 text-center">
        <div className="text-4xl mb-3 opacity-30">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style={{ margin: '0 auto' }}>
            <path d="M24 8v8M24 32v8M8 24h8M32 24h8M13 13l5.5 5.5M29.5 29.5L35 35M35 13l-5.5 5.5M13 35l5.5-5.5" stroke="var(--text-muted)" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </div>
        <h2 className="text-lg font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>No projects yet</h2>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Create a project and collect feedback to see AI action items.</p>
      </div>
    );
  }

  // Flatten all actions with project context
  const allActions = projects.flatMap((p) =>
    p.actions.map((a, i) => ({
      ...a,
      projectId: p.projectId,
      projectName: p.projectName,
      uid: `${p.projectId}-${i}`,
    }))
  );

  // Filter
  const filtered = allActions.filter((a) => {
    if (selectedProject !== 'all' && a.projectId !== selectedProject) return false;
    if (selectedPriority !== 'all' && a.priority !== selectedPriority) return false;
    if (doneIds.has(a.uid)) return false;
    return true;
  });

  const doneActions = allActions.filter((a) => doneIds.has(a.uid));

  const highCount = allActions.filter((a) => a.priority === 'high' && !doneIds.has(a.uid)).length;
  const medCount = allActions.filter((a) => a.priority === 'medium' && !doneIds.has(a.uid)).length;
  const lowCount = allActions.filter((a) => a.priority === 'low' && !doneIds.has(a.uid)).length;

  async function handleAIBuild(uid: string, title: string, action: string, projectId: string) {
    if (buildingIds.has(uid)) return;
    setBuildingIds((prev) => new Set(prev).add(uid));
    try {
      await fetch('/api/v1/builds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, prompt: `${title}: ${action}`, source: 'ai' }),
      });
      setDoneIds((prev) => new Set(prev).add(uid));
    } catch {
      // silently fail
    } finally {
      setBuildingIds((prev) => { const n = new Set(prev); n.delete(uid); return n; });
    }
  }

  const showGrid = selectedProject === 'all' && projects.length > 1;

  return (
    <div>
      {/* Filters */}
      <div className="flex items-center gap-3 mb-5 flex-wrap">
        <select
          value={selectedProject}
          onChange={(e) => setSelectedProject(e.target.value)}
          className="text-[13px] font-medium rounded-lg px-3 py-2"
          style={{ border: '1.5px solid var(--border)', background: '#fff', minWidth: '160px' }}
        >
          <option value="all">All Projects</option>
          {projects.map((p) => (
            <option key={p.projectId} value={p.projectId}>{p.projectName}</option>
          ))}
        </select>

        <div className="flex items-center gap-1.5">
          {[
            { key: 'all', label: 'All', count: highCount + medCount + lowCount },
            { key: 'high', label: 'High Impact', count: highCount },
            { key: 'medium', label: 'Medium', count: medCount },
            { key: 'low', label: 'Quick Win', count: lowCount },
          ].map((f) => {
            const active = selectedPriority === f.key;
            const pStyle = f.key !== 'all' ? priorityStyles[f.key] : null;
            return (
              <button
                key={f.key}
                onClick={() => setSelectedPriority(f.key)}
                className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg transition-all"
                style={{
                  background: active ? (pStyle ? pStyle.bg : 'var(--accent)') : 'var(--card-bg, #f2f3f8)',
                  color: active ? (pStyle ? pStyle.color : '#fff') : 'var(--text-muted)',
                  border: `1.5px solid ${active ? (pStyle ? pStyle.border : 'var(--accent)') : 'var(--border)'}`,
                  cursor: 'pointer',
                }}
              >
                {f.label} ({f.count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Action cards */}
      {filtered.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="text-sm font-medium mb-1">No action items match your filters</p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {doneIds.size > 0 ? `${doneIds.size} item${doneIds.size > 1 ? 's' : ''} marked done. ` : 'Try a different project or priority. '}
            {selectedPriority !== 'all' && <button onClick={() => setSelectedPriority('all')} className="underline" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent)' }}>Show all</button>}
          </p>
        </div>
      ) : showGrid ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {projects
            .filter((p) => filtered.some((a) => a.projectId === p.projectId))
            .map((p) => (
              <div key={p.projectId}>
                <div className="flex items-center gap-2 mb-3">
                  <h2 className="text-[14px] font-bold" style={{ fontFamily: 'var(--font-heading)' }}>{p.projectName}</h2>
                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full" style={{ background: 'var(--card-bg, #f2f3f8)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                    {p.feedbackCount + p.supportCount} analyzed
                  </span>
                </div>
                <div className="flex flex-col gap-3">
                  {filtered.filter((a) => a.projectId === p.projectId).map((a) => (
                    <ActionCard key={a.uid} action={a} showProject={false} onDone={() => setDoneIds((prev) => new Set(prev).add(a.uid))} onAIBuild={() => handleAIBuild(a.uid, a.title, a.action, a.projectId)} building={buildingIds.has(a.uid)} />
                  ))}
                </div>
              </div>
            ))}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((a) => (
            <ActionCard key={a.uid} action={a} showProject={projects.length > 1} onDone={() => setDoneIds((prev) => new Set(prev).add(a.uid))} onAIBuild={() => handleAIBuild(a.uid, a.title, a.action, a.projectId)} building={buildingIds.has(a.uid)} />
          ))}
        </div>
      )}

      {/* Done items */}
      {doneActions.length > 0 && (
        <details className="mt-6">
          <summary className="text-[12px] font-medium cursor-pointer" style={{ color: 'var(--text-muted)' }}>
            {doneActions.length} completed action{doneActions.length > 1 ? 's' : ''}
          </summary>
          <div className="flex flex-col gap-2 mt-2">
            {doneActions.map((a) => (
              <div key={a.uid} className="flex items-center gap-3 px-4 py-2.5 rounded-lg" style={{ background: 'var(--card-bg, #f2f3f8)', border: '1px solid var(--border)', opacity: 0.6 }}>
                <span className="text-[13px]" style={{ color: '#1A7F6D' }}>{'\u2713'}</span>
                <span className="text-[12px] line-through">{a.title}</span>
                {projects.length > 1 && <span className="text-[10px] ml-auto" style={{ color: 'var(--text-muted)' }}>{a.projectName}</span>}
                <button
                  onClick={() => setDoneIds((prev) => { const n = new Set(prev); n.delete(a.uid); return n; })}
                  className="text-[10px] font-medium px-2 py-0.5 rounded"
                  style={{ background: 'none', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-muted)' }}
                >
                  Undo
                </button>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

interface ActionCardProps {
  action: ActionItem & { projectName: string; uid: string };
  showProject: boolean;
  onDone: () => void;
  onAIBuild: () => void;
  building: boolean;
}

function ActionCard({ action, showProject, onDone, onAIBuild, building }: ActionCardProps) {
  const style = priorityStyles[action.priority];
  return (
    <div className="card overflow-hidden" style={{ borderLeft: `3px solid ${style.border}` }}>
      <div className="p-4">
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide" style={{ background: style.bg, color: style.color }}>
            {style.label}
          </span>
          {showProject && (
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
              {action.projectName}
            </span>
          )}
        </div>
        <h3 className="text-[14px] font-semibold mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
          {action.title}
        </h3>
        <p className="text-[13px] mb-1.5" style={{ color: 'var(--text)' }}>
          {action.action}
        </p>
        <p className="text-[12px] italic mb-3" style={{ color: 'var(--text-muted)' }}>
          {action.impact}
        </p>

        {action.items.length > 0 && (
          <div className="flex flex-col gap-1 mb-3">
            <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Related ({action.items.length})
            </span>
            {action.items.map((item) => (
              <div key={item.id} className="flex items-center gap-2 px-2.5 py-1.5 rounded text-[11px]" style={{ background: 'var(--card-bg, #f2f3f8)', border: '1px solid var(--border)' }}>
                {item.type === 'feedback' ? (
                  <span className="text-sm leading-none flex-shrink-0">{sentimentEmojis[item.sentiment] || ''}</span>
                ) : (
                  <span className="w-3.5 h-3.5 rounded-full flex items-center justify-center flex-shrink-0 text-[8px] font-bold" style={{ background: item.hasReply ? '#E8F5F2' : 'var(--pill-red-bg)', color: item.hasReply ? '#1A7F6D' : 'var(--pill-red-text)' }}>
                    {item.hasReply ? '\u2713' : '!'}
                  </span>
                )}
                <span className="truncate">{item.text.length > 65 ? item.text.slice(0, 65) + '...' : item.text}</span>
                {item.type === 'feedback' && item.votes > 0 && (
                  <span className="text-[10px] font-semibold flex-shrink-0 ml-auto" style={{ color: 'var(--accent)' }}>{item.votes}</span>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            onClick={onDone}
            className="text-[11px] font-semibold px-3 py-1.5 rounded-lg transition-all"
            style={{ background: '#E8F5F2', color: '#1A7F6D', border: '1px solid #C5E8E0', cursor: 'pointer' }}
          >
            {'\u2713'} Mark Done
          </button>
          <button
            onClick={onAIBuild}
            disabled={building}
            className="text-[11px] font-semibold px-3 py-1.5 rounded-lg transition-all"
            style={{ background: building ? '#E5E7EB' : 'var(--accent)', color: building ? '#9CA3AF' : '#fff', border: 'none', cursor: building ? 'default' : 'pointer', opacity: building ? 0.7 : 1 }}
          >
            {building ? 'Sending to AI...' : '\u{2728} AI Build It'}
          </button>
        </div>
      </div>
    </div>
  );
}
