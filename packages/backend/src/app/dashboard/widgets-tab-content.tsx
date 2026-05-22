'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { WidgetContent } from './widget-content';
import { CostSetupContent } from './cost-setup-content';

interface WidgetProject {
  id: string;
  name: string;
  apiKeyPublic: string;
  apiKeySecret: string | null;
  widgetShape: string;
  widgetColors: { accent: string; bg: string; text: string };
  widgetModes: { feedback: boolean; support: boolean; fanmail: boolean; client: boolean };
  feedbackCount: number;
}

export function WidgetsTabContent({
  projects,
  selectedProjectId,
  appUrl,
  initialView,
}: {
  projects: WidgetProject[];
  selectedProjectId: string | null;
  appUrl: string;
  initialView: 'widgets' | 'costs';
}) {
  const [view, setView] = useState<'widgets' | 'costs' | 'harness'>(initialView);
  const [localProjects, setLocalProjects] = useState<WidgetProject[]>(projects);
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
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
        setLocalProjects((prev) => [...prev, {
          id: created.id,
          name: created.name,
          apiKeyPublic: created.apiKeyPublic,
          apiKeySecret: created.apiKeySecret || null,
          widgetShape: 'pill',
          widgetColors: { accent: 'var(--accent)', bg: '#ffffff', text: '#1a1a1a' },
          widgetModes: { feedback: true, support: true, fanmail: true, client: false },
          feedbackCount: 0,
        }]);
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
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        alert(data.error || 'Failed to delete project');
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

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Install Widgets
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Set up and integrate Two Cents into your projects.
        </p>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 mb-6 p-1 rounded-lg" style={{ background: 'var(--card-bg, #FAF8F5)', border: '1px solid var(--border)', width: 'fit-content' }}>
        <button
          onClick={() => setView('widgets')}
          className="px-4 py-2 rounded-md text-[13px] font-medium transition-all flex items-center gap-2"
          style={{
            background: view === 'widgets' ? '#fff' : 'transparent',
            color: view === 'widgets' ? 'var(--accent)' : 'var(--text-muted)',
            border: 'none',
            cursor: 'pointer',
            boxShadow: view === 'widgets' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <rect x="1" y="1" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.2" />
            <rect x="8" y="1" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.2" />
            <rect x="1" y="8" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.2" />
            <rect x="8" y="8" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.2" />
          </svg>
          Feedback & Support
        </button>
        <button
          onClick={() => setView('costs')}
          className="px-4 py-2 rounded-md text-[13px] font-medium transition-all flex items-center gap-2"
          style={{
            background: view === 'costs' ? '#fff' : 'transparent',
            color: view === 'costs' ? 'var(--accent)' : 'var(--text-muted)',
            border: 'none',
            cursor: 'pointer',
            boxShadow: view === 'costs' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M7 1v12M4.5 3.5C4.5 3.5 5.5 2.5 7 2.5s2.5 1 2.5 2S8.5 6.5 7 6.5s-2.5.75-2.5 2S5.5 11.5 7 11.5s2-1 2-1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Cost Tracking
        </button>
        <button
          onClick={() => setView('harness')}
          className="px-4 py-2 rounded-md text-[13px] font-medium transition-all flex items-center gap-2"
          style={{
            background: view === 'harness' ? '#fff' : 'transparent',
            color: view === 'harness' ? 'var(--accent)' : 'var(--text-muted)',
            border: 'none',
            cursor: 'pointer',
            boxShadow: view === 'harness' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M7 1v2M7 11v2M1 7h2M11 7h2M3.05 3.05l1.41 1.41M9.54 9.54l1.41 1.41M3.05 10.95l1.41-1.41M9.54 4.46l1.41-1.41" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            <circle cx="7" cy="7" r="2.5" stroke="currentColor" strokeWidth="1.2" />
          </svg>
          Harness
        </button>
      </div>

      {/* Feedback & Support widget view */}
      {view === 'widgets' && (
        <>
          {/* Project cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            {localProjects.map((project) => {
              const isActive = project.feedbackCount > 0;
              const isSelected = selectedProjectId === project.id;

              return (
                <div
                  key={project.id}
                  className="card p-5 transition-all hover:shadow-md relative"
                  style={{
                    border: isSelected ? '2px solid var(--accent)' : '2px solid transparent',
                    background: isSelected ? 'var(--accent-light)' : undefined,
                  }}
                >
                  {/* Delete confirmation overlay */}
                  {confirmDeleteId === project.id && (
                    <div
                      className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-lg"
                      style={{ background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(4px)' }}
                    >
                      <p className="text-sm font-medium">Delete <strong>{project.name}</strong>?</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>All feedback, settings, and data will be permanently removed.</p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => deleteProject(project.id)}
                          disabled={deletingId === project.id}
                          className="px-4 py-1.5 rounded-lg text-xs font-medium text-white"
                          style={{ background: '#DC2626', border: 'none', cursor: 'pointer', opacity: deletingId === project.id ? 0.6 : 1 }}
                        >
                          {deletingId === project.id ? 'Deleting...' : 'Yes, delete'}
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-4 py-1.5 rounded-lg text-xs font-medium"
                          style={{ background: 'var(--bg)', border: '1px solid var(--border)', cursor: 'pointer' }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  <a
                    href={isSelected ? '/dashboard/widgets' : `/dashboard/widgets?project=${project.id}`}
                    className="no-underline block"
                  >
                    <div className="flex items-center justify-between mb-3">
                      {renamingId === project.id ? (
                        <div className="flex items-center gap-1.5" onClick={(e) => e.preventDefault()}>
                          <input
                            type="text"
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter') renameProject(project.id); if (e.key === 'Escape') setRenamingId(null); }}
                            autoFocus
                            className="text-sm font-semibold px-1.5 py-0.5 rounded"
                            style={{ fontFamily: 'var(--font-heading)', border: '1px solid var(--border)', background: 'var(--bg)', outline: 'none', width: 140 }}
                            maxLength={100}
                          />
                          <button
                            onClick={(e) => { e.preventDefault(); renameProject(project.id); }}
                            className="text-[10px] font-medium px-2 py-1 rounded"
                            style={{ background: 'var(--accent)', color: '#fff', border: 'none', cursor: 'pointer' }}
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <h3
                          className="text-sm font-semibold"
                          style={{ fontFamily: 'var(--font-heading)', cursor: 'text' }}
                          onDoubleClick={(e) => { e.preventDefault(); e.stopPropagation(); setRenamingId(project.id); setRenameValue(project.name); }}
                          title="Double-click to rename"
                        >
                          {project.name}
                        </h3>
                      )}
                      <span
                        className="text-xs font-medium px-2.5 py-1 rounded-full"
                        style={{
                          background: isActive ? '#DCFCE7' : 'var(--pill-blue-bg)',
                          color: isActive ? '#166534' : 'var(--pill-blue-text)',
                        }}
                      >
                        {isActive ? 'Active' : 'Not installed'}
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ background: project.widgetColors.accent }}
                        />
                        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {project.widgetShape}
                        </span>
                      </div>
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {project.feedbackCount} {project.feedbackCount === 1 ? 'response' : 'responses'}
                      </span>
                    </div>
                  </a>

                  {/* Delete button (X) */}
                  {localProjects.length > 1 && (
                    <button
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); setConfirmDeleteId(project.id); }}
                      title="Delete project"
                      className="absolute -top-2 -right-2 p-1 rounded-full transition-all hover:scale-110"
                      style={{ background: 'var(--bg)', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-muted)', lineHeight: 0, zIndex: 5 }}
                    >
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                        <path d="M2.5 2.5l5 5M7.5 2.5l-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                    </button>
                  )}
                </div>
              );
            })}

            {/* New Project card */}
            {showNewProject ? (
              <div className="card p-5 flex flex-col gap-3" style={{ border: '2px dashed var(--accent)' }}>
                <h3 className="text-sm font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>New Project</h3>
                <input
                  type="text"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') createProject(); if (e.key === 'Escape') { setShowNewProject(false); setNewProjectName(''); } }}
                  placeholder="Project name"
                  autoFocus
                  className="text-sm px-3 py-2 rounded-lg"
                  style={{ border: '1px solid var(--border)', background: 'var(--bg)', outline: 'none' }}
                  maxLength={100}
                />
                <div className="flex gap-2">
                  <button
                    onClick={createProject}
                    disabled={!newProjectName.trim() || creating}
                    className="px-4 py-1.5 rounded-lg text-xs font-medium text-white"
                    style={{ background: newProjectName.trim() ? 'var(--accent)' : '#ccc', border: 'none', cursor: newProjectName.trim() ? 'pointer' : 'default', opacity: creating ? 0.6 : 1 }}
                  >
                    {creating ? 'Creating...' : 'Create'}
                  </button>
                  <button
                    onClick={() => { setShowNewProject(false); setNewProjectName(''); }}
                    className="px-4 py-1.5 rounded-lg text-xs font-medium"
                    style={{ background: 'var(--bg)', border: '1px solid var(--border)', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowNewProject(true)}
                className="card p-5 flex items-center justify-center gap-2 transition-all hover:shadow-md"
                style={{ border: '2px dashed var(--border)', background: 'transparent', cursor: 'pointer', minHeight: 88 }}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M8 3v10M3 8h10" stroke="var(--text-muted)" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                <span className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>New Project</span>
              </button>
            )}
          </div>

          {/* Selected project widget setup */}
          {selectedProjectId && (() => {
            const project = localProjects.find((p) => p.id === selectedProjectId);
            if (!project) return null;
            return (
              <>
                <div style={{ height: 1, background: 'var(--border)', margin: '0 0 32px 0' }} />
                <WidgetContent
                  project={{
                    name: project.name,
                    apiKeyPublic: project.apiKeyPublic,
                    apiKeySecret: project.apiKeySecret!,
                    widgetShape: project.widgetShape,
                    widgetColors: project.widgetColors,
                    widgetModes: project.widgetModes,
                  }}
                  appUrl={appUrl}
                />
              </>
            );
          })()}
        </>
      )}

      {/* Cost tracking setup view */}
      {view === 'costs' && (
        <CostSetupContent
          projects={localProjects.map((p) => ({ id: p.id, name: p.name, apiKeySecret: p.apiKeySecret }))}
        />
      )}

      {/* Harness integration view */}
      {view === 'harness' && (
        <HarnessContent projects={localProjects} appUrl={appUrl} />
      )}
    </div>
  );
}

function HarnessContent({ projects, appUrl }: { projects: WidgetProject[]; appUrl: string }) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  function copy(text: string, field: string) {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  }

  function CopyButton({ text, field }: { text: string; field: string }) {
    return (
      <button
        onClick={() => copy(text, field)}
        title="Copy"
        style={{ background: 'none', border: 'none', cursor: 'pointer', color: copiedField === field ? 'var(--accent)' : 'var(--text-muted)', padding: 4 }}
      >
        {copiedField === field ? (
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M3 7.5l2.5 2.5L11 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="4.5" y="4.5" width="8" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.2" /><path d="M9.5 4.5V2.5a1 1 0 00-1-1h-6a1 1 0 00-1 1v6a1 1 0 001 1h2" stroke="currentColor" strokeWidth="1.2" /></svg>
        )}
      </button>
    );
  }

  function CodeBlock({ code, field }: { code: string; field: string }) {
    return (
      <div className="relative group">
        <pre
          className="text-[12px] leading-relaxed p-4 rounded-lg overflow-x-auto"
          style={{ background: '#1E1E2E', color: '#CDD6F4', fontFamily: 'ui-monospace, monospace' }}
        >
          {code}
        </pre>
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => copy(code, field)}
            className="px-2 py-1 rounded text-[10px] font-medium"
            style={{ background: copiedField === field ? 'var(--accent)' : 'rgba(255,255,255,0.15)', color: '#fff', border: 'none', cursor: 'pointer' }}
          >
            {copiedField === field ? 'Copied!' : 'Copy'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      {/* Intro */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Harness Integration
        </h2>
        <p className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>
          Sync Two Cents with your AI harness to use it as the source of truth for asks, issues, and requests.
          Pull items assigned to you, push status updates, and add notes — so nothing slips through the cracks
          regardless of where it originated.
        </p>
        <div className="flex items-center gap-2 p-3 rounded-lg" style={{ background: 'var(--tag-bg)' }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="8" r="6.5" stroke="#9B7ED8" strokeWidth="1.3" />
            <path d="M8 5v3.5M8 10.5v.5" stroke="#9B7ED8" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          <span className="text-[12px] font-medium" style={{ color: 'var(--accent)' }}>
            All API requests require the <code style={{ background: '#E8E0F5', padding: '1px 4px', borderRadius: 4 }}>x-api-key</code> header with your project&apos;s secret key.
          </span>
        </div>
      </div>

      {/* Project Keys */}
      <div className="card p-6">
        <h3 className="text-sm font-semibold mb-3" style={{ fontFamily: 'var(--font-heading)' }}>Your Project Keys</h3>
        <div className="flex flex-col gap-2">
          {projects.map((p) => (
            <div key={p.id} className="flex items-center gap-3 p-3 rounded-lg" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
              <span className="text-[12px] font-semibold flex-shrink-0">{p.name}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>Public:</span>
                  <code className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>{p.apiKeyPublic}</code>
                  <CopyButton text={p.apiKeyPublic} field={`pub-${p.id}`} />
                </div>
                {p.apiKeySecret && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>Secret:</span>
                    <code className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>{p.apiKeySecret.slice(0, 8)}...{p.apiKeySecret.slice(-4)}</code>
                    <CopyButton text={p.apiKeySecret} field={`sec-${p.id}`} />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Read Access */}
      <div className="card p-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full" style={{ background: '#DCFCE7', color: '#166534' }}>Read</span>
          <h3 className="text-sm font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>Pull feedback items assigned to you</h3>
        </div>

        <div className="mb-4">
          <p className="text-[12px] mb-2 font-medium">Endpoint</p>
          <CodeBlock
            field="read-endpoint"
            code={`GET ${appUrl}/api/v1/projects/{projectId}/feedback`}
          />
        </div>

        <div className="mb-4">
          <p className="text-[12px] mb-2 font-medium">Query Parameters</p>
          <div className="overflow-x-auto">
            <table className="w-full text-[12px]" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th className="text-left py-2 px-3 font-semibold" style={{ color: 'var(--text-muted)' }}>Param</th>
                  <th className="text-left py-2 px-3 font-semibold" style={{ color: 'var(--text-muted)' }}>Type</th>
                  <th className="text-left py-2 px-3 font-semibold" style={{ color: 'var(--text-muted)' }}>Description</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['owner', 'string', 'Filter by owner userId — use this to get only your items'],
                  ['stage', 'string', 'Filter by stage: working, pondering, completed'],
                  ['status', 'string', 'Filter by status: in_dev, waiting, shipped, delete'],
                  ['type', 'string', 'Filter by type: feedback, support, fanmail'],
                  ['category', 'string', 'Filter by AI-assigned category'],
                  ['limit', 'number', 'Max items to return (default 50, max 100)'],
                  ['offset', 'number', 'Pagination offset'],
                ].map(([param, type, desc]) => (
                  <tr key={param} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td className="py-2 px-3"><code style={{ background: 'var(--bg)', padding: '1px 4px', borderRadius: 4 }}>{param}</code></td>
                    <td className="py-2 px-3" style={{ color: 'var(--text-muted)' }}>{type}</td>
                    <td className="py-2 px-3">{desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mb-4">
          <p className="text-[12px] mb-2 font-medium">Response Fields</p>
          <div className="overflow-x-auto">
            <table className="w-full text-[12px]" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th className="text-left py-2 px-3 font-semibold" style={{ color: 'var(--text-muted)' }}>Field</th>
                  <th className="text-left py-2 px-3 font-semibold" style={{ color: 'var(--text-muted)' }}>Description</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['id', 'Unique feedback ID'],
                  ['projectId', 'Which project this belongs to'],
                  ['type', 'feedback | support | fanmail'],
                  ['responses.primary', 'The actual feedback/support text from the user'],
                  ['category', 'AI-assigned category (e.g., "bug", "feature request")'],
                  ['status', 'Current status: null, in_dev, waiting, shipped, delete'],
                  ['stage', 'Kanban stage: pondering, working, completed'],
                  ['owner', 'userId of the person assigned to this item'],
                  ['votes', 'Vote count'],
                  ['sentiment', 'AI sentiment score (1-5)'],
                  ['createdAt', 'ISO timestamp'],
                  ['metadata', 'Custom metadata object passed at submission time'],
                ].map(([field, desc]) => (
                  <tr key={field} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td className="py-2 px-3"><code style={{ background: 'var(--bg)', padding: '1px 4px', borderRadius: 4 }}>{field}</code></td>
                    <td className="py-2 px-3">{desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <p className="text-[12px] mb-2 font-medium">Example — pull all items assigned to you</p>
          <CodeBlock
            field="read-example"
            code={`curl "${appUrl}/api/v1/projects/{projectId}/feedback?owner={yourUserId}&stage=working" \\
  -H "x-api-key: YOUR_SECRET_KEY"`}
          />
        </div>
      </div>

      {/* Write Access */}
      <div className="card p-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full" style={{ background: '#DBEAFE', color: '#1E40AF' }}>Write</span>
          <h3 className="text-sm font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>Push updates back to Two Cents</h3>
        </div>

        {/* Add Notes */}
        <div className="mb-6 pb-6" style={{ borderBottom: '1px solid var(--border)' }}>
          <h4 className="text-[13px] font-semibold mb-2">Add a note (general or git)</h4>
          <p className="text-[12px] mb-3" style={{ color: 'var(--text-muted)' }}>
            Post internal notes, pushback, clarification requests, or git references (commits, PRs) to any feedback item.
          </p>
          <CodeBlock
            field="write-note"
            code={`POST ${appUrl}/api/v1/feedback/{feedbackId}
Content-Type: application/json
x-api-key: YOUR_SECRET_KEY

{
  "author": "Harness Bot",
  "body": "Pushed fix in commit abc123 — PR #42 open for review"
}`}
          />
        </div>

        {/* Update Status */}
        <div className="mb-6 pb-6" style={{ borderBottom: '1px solid var(--border)' }}>
          <h4 className="text-[13px] font-semibold mb-2">Update status</h4>
          <p className="text-[12px] mb-3" style={{ color: 'var(--text-muted)' }}>
            Mark items as in development, waiting, shipped, or deleted.
          </p>
          <CodeBlock
            field="write-status"
            code={`PATCH ${appUrl}/api/v1/feedback/{feedbackId}
Content-Type: application/json
x-api-key: YOUR_SECRET_KEY

{
  "status": "shipped"
}

// Valid statuses: null, "in_dev", "waiting", "shipped", "delete"`}
          />
        </div>

        {/* Move Stage */}
        <div className="mb-6 pb-6" style={{ borderBottom: '1px solid var(--border)' }}>
          <h4 className="text-[13px] font-semibold mb-2">Move stage (kanban)</h4>
          <p className="text-[12px] mb-3" style={{ color: 'var(--text-muted)' }}>
            Move items between Working → Pondering → Completed. Use this as your &quot;ready for review&quot; signal.
          </p>
          <CodeBlock
            field="write-stage"
            code={`POST ${appUrl}/api/v1/stage
Content-Type: application/json
x-api-key: YOUR_SECRET_KEY

{
  "feedbackId": "item-id-here",
  "stage": "completed"
}

// Valid stages: "working", "pondering", "completed"`}
          />
        </div>

        {/* Assign Owner */}
        <div>
          <h4 className="text-[13px] font-semibold mb-2">Assign owner</h4>
          <p className="text-[12px] mb-3" style={{ color: 'var(--text-muted)' }}>
            Assign or reassign a feedback item to a specific team member by userId.
          </p>
          <CodeBlock
            field="write-owner"
            code={`PATCH ${appUrl}/api/v1/feedback/{feedbackId}
Content-Type: application/json
x-api-key: YOUR_SECRET_KEY

{
  "owner": "user-id-here"
}`}
          />
        </div>
      </div>

      {/* Recommended Sync Flow */}
      <div className="card p-6">
        <h3 className="text-sm font-semibold mb-3" style={{ fontFamily: 'var(--font-heading)' }}>Recommended Sync Flow</h3>
        <div className="flex flex-col gap-3">
          {[
            { step: '1', title: 'Pull your items', desc: 'On a schedule or at session start, GET feedback items filtered by your userId and stage=working.' },
            { step: '2', title: 'Work in your harness', desc: 'Process items in your local environment. Two Cents stays the source of truth for the ask.' },
            { step: '3', title: 'Push notes', desc: 'As you work, POST notes with git refs, clarifications, or pushback. This keeps the conversation in one place.' },
            { step: '4', title: 'Mark complete', desc: 'When done, POST stage=completed or PATCH status=shipped. Subscribers get notified automatically.' },
          ].map((s) => (
            <div key={s.step} className="flex gap-3">
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0"
                style={{ background: 'var(--tag-bg)', color: 'var(--accent)' }}
              >
                {s.step}
              </div>
              <div>
                <p className="text-[13px] font-semibold">{s.title}</p>
                <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Team Members */}
      <div className="card p-6">
        <h3 className="text-sm font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Need your userId?</h3>
        <p className="text-[12px] mb-3" style={{ color: 'var(--text-muted)' }}>
          Use the members endpoint to look up userIds for owner filtering:
        </p>
        <CodeBlock
          field="members"
          code={`GET ${appUrl}/api/v1/members
x-api-key: YOUR_SECRET_KEY

// Returns: [{ id, email, name, role }]`}
        />
      </div>
    </div>
  );
}
