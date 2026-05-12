'use client';

import { useState, useEffect } from 'react';

interface Project {
  id: string;
  name: string;
}

interface InboxItem {
  id: string;
  projectId: string;
  projectName: string;
  sentiment: number;
  category: string | null;
  responses: { primary: string };
  votes: number;
  status: string | null;
  owner: string | null;
  type: string;
  supportCategory?: string | null;
  replyToken?: string | null;
  cluster: { count: number } | null;
  comments: { id: string; author: string; body: string; visibleToSubmitter?: boolean; createdAt: string }[];
  tags: string[];
  subscriptions: { email: string; name: string }[];
  createdAt: string;
}

interface InboxTask {
  id: string;
  projectId: string;
  projectName: string;
  title: string;
  description: string | null;
  status: string;
  createdByName: string;
  assigneeName: string;
  createdAt: string;
}

interface MemberOption {
  id: string;
  email: string;
  name: string | null;
  projectId?: string;
}

const sentimentEmojis = ['', '\u{1F624}', '\u{1F615}', '\u{1F610}', '\u{1F642}', '\u{1F60D}'];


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

const taskStatusOptions = [
  { key: 'assigned', label: 'Assigned', bg: '#FEF3C7', color: '#92400E' },
  { key: 'in_progress', label: 'In Progress', bg: '#DBEAFE', color: '#1E40AF' },
  { key: 'done', label: 'Completed', bg: '#DCFCE7', color: '#166534' },
];

function TaskStatusBar({ taskId, currentStatus, onUpdate }: { taskId: string; currentStatus: string; onUpdate: (id: string, status: string) => void }) {
  return (
    <div style={{ padding: '12px 24px' }}>
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>Status:</span>
        {taskStatusOptions.map((s) => (
          <button
            key={s.key}
            onClick={() => onUpdate(taskId, s.key)}
            className="text-[11px] font-medium px-2.5 py-1 rounded-full transition-all"
            style={{
              background: currentStatus === s.key ? s.bg : 'transparent',
              color: currentStatus === s.key ? s.color : 'var(--text-muted)',
              border: currentStatus === s.key ? 'none' : '1px solid var(--border)',
              cursor: 'pointer',
            }}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function InboxContent({
  projects,
  items,
  members,
  tasks = [],
}: {
  projects: Project[];
  items: InboxItem[];
  members: MemberOption[];
  tasks?: InboxTask[];
}) {
  const [selectedProjectIds, setSelectedProjectIds] = useState<Set<string>>(
    new Set(projects.map((p) => p.id))
  );
  const [filterType, setFilterType] = useState<'all' | 'feedback' | 'support' | 'task'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'most_voted' | 'least_voted'>('newest');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());

  // Comment/reply state
  const [commentText, setCommentText] = useState('');
  const [sendingComment, setSendingComment] = useState(false);
  const [localComments, setLocalComments] = useState<Record<string, InboxItem['comments']>>({});


  // Email sent confirmation
  const [emailSent, setEmailSent] = useState(false);

  // Build with AI state
  const [buildPrompt, setBuildPrompt] = useState('');
  const [building, setBuilding] = useState(false);
  const [buildResult, setBuildResult] = useState<{ id: string; plan: string } | null>(null);

  // Stage actions
  const [stageMenuId, setStageMenuId] = useState<string | null>(null);
  const [floatDaysInput, setFloatDaysInput] = useState('7');
  const [stagingId, setStagingId] = useState<string | null>(null);
  const [stagedIds, setStagedIds] = useState<Set<string>>(new Set());

  // Listen for project filter changes from sidebar
  useEffect(() => {
    function handleFilter(e: Event) {
      const ids = (e as CustomEvent).detail as string[];
      setSelectedProjectIds(new Set(ids));
    }
    window.addEventListener('tc-project-filter', handleFilter);
    return () => window.removeEventListener('tc-project-filter', handleFilter);
  }, []);

  // Task status management
  const [taskStatuses, setTaskStatuses] = useState<Record<string, string>>({});

  // Create task state
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDescription, setNewTaskDescription] = useState('');
  const [newTaskProjectId, setNewTaskProjectId] = useState(projects[0]?.id || '');
  const [newTaskAssigneeId, setNewTaskAssigneeId] = useState('');
  const [creatingTask, setCreatingTask] = useState(false);
  const [localTasks, setLocalTasks] = useState<InboxTask[]>(tasks);

  // Convert tasks to inbox items
  const taskItems: InboxItem[] = localTasks.map((t) => ({
    id: `task-${t.id}`,
    projectId: t.projectId,
    projectName: t.projectName,
    sentiment: 0,
    category: null,
    responses: { primary: t.title + (t.description ? `\n${t.description}` : '') },
    votes: 0,
    status: taskStatuses[t.id] || t.status,
    owner: null,
    type: 'task',
    supportCategory: null,
    replyToken: null,
    cluster: null,
    comments: [],
    tags: [],
    subscriptions: [{ email: '', name: t.createdByName }],
    createdAt: t.createdAt,
    _taskId: t.id,
    _taskStatus: taskStatuses[t.id] || t.status,
    _assigneeName: t.assigneeName,
    _createdByName: t.createdByName,
  } as InboxItem & { _taskId: string; _taskStatus: string; _assigneeName: string; _createdByName: string }));

  const allItems = [...items, ...taskItems];

  const filtered = allItems.filter((item) => {
    if (!selectedProjectIds.has(item.projectId)) return false;
    if (filterType !== 'all' && item.type !== filterType) return false;
    return true;
  });

  const notStaged = filtered.filter((item) => !stagedIds.has(item.id));

  const sorted = [...notStaged].sort((a, b) => {
    if (sortBy === 'most_voted') return b.votes - a.votes;
    if (sortBy === 'least_voted') return a.votes - b.votes;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const selected = sorted.find((i) => i.id === selectedId) || null;

  function selectItem(item: InboxItem) {
    setSelectedId(item.id);
    setCommentText('');
    setBuildPrompt('');
    setBuildResult(null);
    if (!readIds.has(item.id)) {
      const next = new Set(readIds);
      next.add(item.id);
      setReadIds(next);
    }
  }

  async function sendComment() {
    if (!selected || !commentText.trim() || sendingComment) return;
    setSendingComment(true);
    try {
      // For support items, use the reply path which emails the user
      const payload = selected.type === 'support'
        ? { reply: { author: 'You', body: commentText.trim() } }
        : { comment: commentText.trim() };

      const res = await fetch(`/api/v1/feedback/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const newComment = {
          id: Date.now().toString(),
          author: 'You',
          body: commentText.trim(),
          visibleToSubmitter: selected.type === 'support',
          createdAt: new Date().toISOString(),
        };
        setLocalComments((prev) => ({
          ...prev,
          [selected.id]: [...(prev[selected.id] || selected.comments), newComment],
        }));
        setCommentText('');
        if (selected.type === 'support') {
          setEmailSent(true);
          setTimeout(() => setEmailSent(false), 3000);
        }
      }
    } finally {
      setSendingComment(false);
    }
  }


  async function startBuild() {
    if (!selected || !buildPrompt.trim() || building) return;
    setBuilding(true);
    setBuildResult(null);
    try {
      const res = await fetch('/api/v1/builds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: buildPrompt.trim(), feedbackId: selected.id }),
      });
      if (res.ok) {
        const data = await res.json();
        setBuildResult({ id: data.id, plan: data.plan });
        setBuildPrompt('');
      }
    } finally {
      setBuilding(false);
    }
  }

  async function updateTaskStatus(taskId: string, status: string) {
    const res = await fetch('/api/v1/tasks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ taskId, status }),
    });
    if (res.ok) {
      setTaskStatuses((prev) => ({ ...prev, [taskId]: status }));
    }
  }

  const newTaskProjectMembers = members.filter((m) => m.projectId === newTaskProjectId);

  async function createTask() {
    if (!newTaskTitle.trim() || !newTaskProjectId || !newTaskAssigneeId) return;
    setCreatingTask(true);
    try {
      const res = await fetch('/api/v1/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: newTaskProjectId,
          title: newTaskTitle.trim(),
          description: newTaskDescription.trim() || undefined,
          assigneeId: newTaskAssigneeId,
        }),
      });
      if (res.ok) {
        const task = await res.json();
        const newTask: InboxTask = {
          id: task.id,
          projectId: task.projectId,
          projectName: task.project?.name || projects.find((p) => p.id === newTaskProjectId)?.name || '',
          title: task.title,
          description: task.description,
          status: task.status,
          createdByName: task.createdBy?.name || task.createdBy?.email || 'You',
          assigneeName: task.assignee?.name || task.assignee?.email || '',
          createdAt: task.createdAt,
        };
        setLocalTasks((prev) => [newTask, ...prev]);
        setNewTaskTitle('');
        setNewTaskDescription('');
        setShowCreateTask(false);
      }
    } finally {
      setCreatingTask(false);
    }
  }

  async function setStage(feedbackId: string, stage: 'keep' | 'float' | 'kill', floatDays?: number) {
    setStagingId(feedbackId);
    try {
      const res = await fetch('/api/v1/stage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedbackId, stage, floatDays }),
      });
      if (res.ok) {
        setStagedIds((prev) => new Set([...prev, feedbackId]));
        setStageMenuId(null);
        if (selectedId === feedbackId) setSelectedId(null);
      }
    } finally {
      setStagingId(null);
    }
  }

  const allComments = selected
    ? localComments[selected.id] || selected.comments
    : [];

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 120px)', margin: '-24px', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--card-bg, #fff)' }}>
      {/* Left: message list */}
      <div style={{ width: 380, flexShrink: 0, borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column' }}>
        {/* Filters bar */}
        <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', background: 'rgba(250, 248, 245, 0.5)' }}>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-semibold flex-1" style={{ fontFamily: 'var(--font-heading)' }}>
              Inbox
            </span>
            <button
              onClick={() => setShowCreateTask(!showCreateTask)}
              className="text-[11px] font-medium px-2.5 py-1 rounded-lg transition-all"
              style={{ background: 'var(--accent)', color: '#fff', border: 'none', cursor: 'pointer' }}
            >
              + Task
            </button>
          </div>
          <div className="flex gap-1 mb-2">
            {([['all', 'All'], ['feedback', 'Feedback'], ['support', 'Support'], ['task', 'Tasks']] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFilterType(key)}
                className="text-[11px] font-medium px-2 py-1 rounded transition-all"
                style={{
                  border: 'none',
                  background: filterType === key ? 'var(--accent-light)' : 'transparent',
                  color: filterType === key ? 'var(--accent)' : 'var(--text-muted)',
                  cursor: 'pointer',
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {/* Sort */}
          {filterType === 'feedback' && (
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>Sort:</span>
              {([['newest', 'Newest'], ['most_voted', 'Most voted'], ['least_voted', 'Least voted']] as const).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setSortBy(key)}
                  className="text-[11px] font-medium px-2 py-0.5 rounded transition-all"
                  style={{
                    border: 'none',
                    background: sortBy === key ? 'var(--accent-light)' : 'transparent',
                    color: sortBy === key ? 'var(--accent)' : 'var(--text-muted)',
                    cursor: 'pointer',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Create task form */}
        {showCreateTask && (
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', background: 'rgba(250, 248, 245, 0.8)' }}>
            <div className="flex flex-col gap-2">
              <input
                type="text"
                placeholder="Task title"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                className="text-[13px] px-3 py-2 rounded-lg"
                style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)', outline: 'none' }}
              />
              <textarea
                placeholder="Description (optional)"
                value={newTaskDescription}
                onChange={(e) => setNewTaskDescription(e.target.value)}
                rows={2}
                className="text-[13px] px-3 py-2 rounded-lg resize-none"
                style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)', outline: 'none' }}
              />
              <div className="flex gap-2">
                <select
                  value={newTaskProjectId}
                  onChange={(e) => { setNewTaskProjectId(e.target.value); setNewTaskAssigneeId(''); }}
                  className="text-[12px] px-2 py-1.5 rounded-lg flex-1"
                  style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)' }}
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <select
                  value={newTaskAssigneeId}
                  onChange={(e) => setNewTaskAssigneeId(e.target.value)}
                  className="text-[12px] px-2 py-1.5 rounded-lg flex-1"
                  style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)' }}
                >
                  <option value="">Assign to...</option>
                  {newTaskProjectMembers.map((m) => (
                    <option key={m.id} value={m.id}>{m.name || m.email}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setShowCreateTask(false)}
                  className="text-[11px] px-2.5 py-1 rounded-lg"
                  style={{ background: 'none', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-muted)' }}
                >
                  Cancel
                </button>
                <button
                  onClick={createTask}
                  disabled={creatingTask || !newTaskTitle.trim() || !newTaskAssigneeId}
                  className="text-[11px] font-medium px-3 py-1 rounded-lg"
                  style={{ background: 'var(--accent)', color: '#fff', border: 'none', cursor: 'pointer', opacity: creatingTask || !newTaskTitle.trim() || !newTaskAssigneeId ? 0.5 : 1 }}
                >
                  {creatingTask ? 'Creating...' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Message list */}
        <div className="flex-1 overflow-y-auto">
          {sorted.length === 0 ? (
            <div className="p-8 text-center">
              <div className="text-3xl mb-2">{'\u{2728}'}</div>
              <p className="text-sm font-medium mb-1">All clear</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Nothing matches your filters.
              </p>
            </div>
          ) : (
            sorted.map((item) => {
              const isRead = readIds.has(item.id);
              const isSelected = selectedId === item.id;
              const preview = item.responses.primary.slice(0, 80) + (item.responses.primary.length > 80 ? '...' : '');

              return (
                <button
                  key={item.id}
                  onClick={() => selectItem(item)}
                  className="w-full text-left transition-all"
                  style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid var(--border)',
                    background: isSelected ? 'var(--accent-light)' : 'transparent',
                    cursor: 'pointer',
                    border: 'none',
                    borderBlockEnd: '1px solid var(--border)',
                    display: 'block',
                  }}
                >
                  <div className="flex items-center gap-2 mb-1">
                    {/* Unread dot */}
                    <span
                      className="flex-shrink-0 rounded-full"
                      style={{
                        width: 7,
                        height: 7,
                        background: !isRead ? 'var(--accent)' : 'transparent',
                      }}
                    />
                    <span
                      className="text-[11px] font-medium flex-1 truncate"
                      style={{
                        color: 'var(--text-muted)',
                        fontWeight: !isRead ? 600 : 400,
                      }}
                    >
                      {item.projectName}
                    </span>
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)', opacity: 0.7, flexShrink: 0 }}>
                      {timeAgo(item.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 pl-[15px]">
                    <div className="flex-1 min-w-0">
                      <p
                        className="text-[13px] leading-snug mb-0.5 truncate"
                        style={{
                          color: 'var(--text)',
                          fontWeight: !isRead ? 600 : 400,
                        }}
                      >
                        {preview}
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {item.type === 'task' ? 'Task' : item.type === 'support' ? 'Support' : 'Feedback'}
                        </span>
                        {item.type === 'task' && (item as any)._taskStatus && (
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full" style={{
                            background: (item as any)._taskStatus === 'done' ? '#DCFCE7' : (item as any)._taskStatus === 'in_progress' ? '#DBEAFE' : '#FEF3C7',
                            color: (item as any)._taskStatus === 'done' ? '#166534' : (item as any)._taskStatus === 'in_progress' ? '#1E40AF' : '#92400E',
                          }}>
                            {(item as any)._taskStatus === 'done' ? 'Completed' : (item as any)._taskStatus === 'in_progress' ? 'In Progress' : 'Assigned'}
                          </span>
                        )}
                        {item.comments.length > 0 && (
                          <span className="text-[11px] flex items-center gap-0.5" style={{ color: 'var(--text-muted)' }}>
                            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                              <path d="M1 2h8v5H4L1 9V2z" stroke="currentColor" strokeWidth="1" />
                            </svg>
                            {item.comments.length}
                          </span>
                        )}
                        {item.votes > 0 && (
                          <span className="text-[11px] flex items-center gap-0.5" style={{ color: 'var(--text-muted)' }}>
                            {'\u25B2'} {item.votes}
                          </span>
                        )}
                      </div>
                    </div>
                    {/* Stage action buttons (not for tasks) */}
                    {item.type !== 'task' && <div className="flex items-center gap-0.5 flex-shrink-0 ml-1" style={{ position: 'relative' }}>
                      {stageMenuId === item.id ? (
                        <div
                          className="flex flex-col gap-1 p-2 rounded-lg shadow-lg"
                          style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border)', position: 'absolute', right: 0, top: -4, zIndex: 50, minWidth: 130 }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={(e) => { e.stopPropagation(); setStage(item.id, 'keep'); }}
                            disabled={stagingId === item.id}
                            className="flex items-center gap-2 px-2 py-1.5 rounded text-[11px] font-medium text-left w-full hover:bg-gray-50"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text)' }}
                          >
                            <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M8 2v6l4 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /><circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3" /></svg>
                            Keep
                          </button>
                          <div className="flex items-center gap-1 px-2 py-1.5">
                            <button
                              onClick={(e) => { e.stopPropagation(); setStage(item.id, 'float', parseInt(floatDaysInput) || 7); }}
                              disabled={stagingId === item.id}
                              className="flex items-center gap-2 text-[11px] font-medium"
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text)' }}
                            >
                              <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M2 10c1.5-1 3-1.5 6-1.5s4.5.5 6 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /><path d="M5 7V4M8 6V2M11 7V4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>
                              Float
                            </button>
                            <input
                              type="number"
                              value={floatDaysInput}
                              onChange={(e) => setFloatDaysInput(e.target.value)}
                              onClick={(e) => e.stopPropagation()}
                              min="1"
                              max="90"
                              className="text-[11px] px-1.5 py-0.5 rounded"
                              style={{ width: 36, border: '1px solid var(--border)', background: 'var(--bg)', textAlign: 'center' }}
                            />
                            <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>days</span>
                          </div>
                          <button
                            onClick={(e) => { e.stopPropagation(); setStage(item.id, 'kill'); }}
                            disabled={stagingId === item.id}
                            className="flex items-center gap-2 px-2 py-1.5 rounded text-[11px] font-medium text-left w-full hover:bg-gray-50"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#DC2626' }}
                          >
                            <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>
                            Kill
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); setStageMenuId(null); }}
                            className="text-[10px] text-center mt-0.5"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={(e) => { e.stopPropagation(); setStageMenuId(item.id); }}
                          className="p-1 rounded transition-all"
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', opacity: 0.5 }}
                          title="Move to stage"
                        >
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <circle cx="3" cy="7" r="1" fill="currentColor" />
                            <circle cx="7" cy="7" r="1" fill="currentColor" />
                            <circle cx="11" cy="7" r="1" fill="currentColor" />
                          </svg>
                        </button>
                      )}
                    </div>}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* List footer */}
        <div style={{ padding: '8px 16px', borderTop: '1px solid var(--border)', background: 'rgba(250, 248, 245, 0.5)' }}>
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {sorted.length} {sorted.length === 1 ? 'item' : 'items'}
          </span>
        </div>
      </div>

      {/* Right: detail panel */}
      <div className="flex-1 flex flex-col overflow-hidden" style={{ background: 'var(--bg)' }}>
        {!selected ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="text-4xl mb-3" style={{ opacity: 0.3 }}>
                <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                  <rect x="4" y="10" width="40" height="28" rx="4" stroke="var(--text-muted)" strokeWidth="2" />
                  <path d="M4 18L24 30L44 18" stroke="var(--text-muted)" strokeWidth="2" />
                </svg>
              </div>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Select an item to view details
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Detail header */}
            <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border)', background: 'rgba(250, 248, 245, 0.5)' }}>
              <div className="flex items-center gap-3 mb-2">
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                  {selected.projectName}
                </span>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {selected.type === 'task' ? 'Task' : selected.type === 'support' ? 'Support request' : 'Feedback'} &middot; {new Date(selected.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
                {selected.sentiment > 0 && selected.type !== 'task' && (
                  <span className="text-sm">{sentimentEmojis[selected.sentiment]}</span>
                )}
                <div className="flex-1" />
                {selected.votes > 0 && selected.type !== 'task' && (
                  <span className="text-xs font-medium flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                    {'\u25B2'} {selected.votes} {selected.votes === 1 ? 'vote' : 'votes'}
                  </span>
                )}
              </div>
              {/* Category tag — for feedback */}
              {selected.type === 'feedback' && selected.category && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] px-2 py-0.5 rounded-full" style={{ background: '#F3F4F6', color: '#6B7280' }}>
                    {selected.category}
                  </span>
                </div>
              )}
            </div>

            {/* Detail body — scrollable */}
            <div className="flex-1 overflow-y-auto" style={{ padding: '24px' }}>
              {/* Original message / task detail */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                    style={{ background: selected.type === 'task' ? '#DBEAFE' : 'var(--accent-light)', color: selected.type === 'task' ? '#1E40AF' : 'var(--accent)' }}
                  >
                    {selected.type === 'task' ? 'T' : (selected.subscriptions[0]?.name?.[0]?.toUpperCase() || (selected.type === 'support' ? 'S' : 'F'))}
                  </div>
                  <div>
                    <span className="text-sm font-medium">
                      {selected.type === 'task'
                        ? `From ${selected.subscriptions[0]?.name || 'teammate'}`
                        : (selected.subscriptions[0]?.name || (selected.type === 'support' ? 'Support request' : 'Anonymous feedback'))}
                    </span>
                    {selected.type === 'task' && (selected as any)._assigneeName && (
                      <span className="text-[11px] ml-2" style={{ color: 'var(--text-muted)' }}>
                        Assigned to {(selected as any)._assigneeName}
                      </span>
                    )}
                    {selected.type !== 'task' && selected.subscriptions[0]?.email && (
                      <span className="text-[11px] ml-2" style={{ color: 'var(--text-muted)' }}>
                        {selected.subscriptions[0].email}
                      </span>
                    )}
                  </div>
                </div>
                <div
                  className="text-sm leading-relaxed rounded-xl px-4 py-3"
                  style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border)' }}
                >
                  {selected.type === 'task' ? (
                    <div>
                      <p className="font-medium mb-1">{selected.responses.primary.split('\n')[0]}</p>
                      {selected.responses.primary.includes('\n') && (
                        <p style={{ color: 'var(--text-muted)' }}>{selected.responses.primary.split('\n').slice(1).join('\n')}</p>
                      )}
                    </div>
                  ) : selected.responses.primary}
                </div>
              </div>

              {/* Thread / comments */}
              {allComments.length > 0 && (
                <div className="flex flex-col gap-3">
                  {allComments.map((c) => {
                    const isTeam = c.author !== 'anonymous' && c.author !== 'user';
                    return (
                      <div key={c.id} className="flex gap-2" style={{ paddingLeft: isTeam ? 0 : 16 }}>
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0"
                          style={{
                            background: isTeam ? 'var(--accent)' : 'var(--border)',
                            color: isTeam ? '#fff' : 'var(--text-muted)',
                          }}
                        >
                          {c.author?.[0]?.toUpperCase() || '?'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-xs font-medium">{c.author}</span>
                            <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                              {timeAgo(c.createdAt)}
                            </span>
                            {c.visibleToSubmitter && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: '#DBEAFE', color: '#1E40AF' }}>
                                visible to user
                              </span>
                            )}
                          </div>
                          <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text)' }}>
                            {c.body}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom action area */}
            <div style={{ borderTop: '1px solid var(--border)', background: 'rgba(250, 248, 245, 0.5)' }}>
              {selected.type === 'task' ? (
                <TaskStatusBar
                  taskId={(selected as any)._taskId || selected.id.replace('task-', '')}
                  currentStatus={(selected as any)._taskStatus || 'assigned'}
                  onUpdate={updateTaskStatus}
                />
              ) : selected.type === 'support' ? (
                /* Reply box for support — sends email to user */
                <div style={{ padding: '12px 24px' }}>
                  {selected.subscriptions[0]?.email && (
                    <div className="flex items-center gap-1.5 mb-2">
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <rect x="1" y="2.5" width="10" height="7" rx="1.5" stroke="var(--text-muted)" strokeWidth="1" />
                        <path d="M1 4l5 3 5-3" stroke="var(--text-muted)" strokeWidth="1" />
                      </svg>
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        Reply will be emailed to <strong style={{ color: 'var(--text)' }}>{selected.subscriptions[0].email}</strong>
                      </span>
                    </div>
                  )}
                  {emailSent && (
                    <div className="flex items-center gap-1.5 mb-2">
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <circle cx="6" cy="6" r="5" stroke="var(--accent)" strokeWidth="1.2" />
                        <path d="M3.5 6.5L5 8L8.5 4" stroke="var(--accent)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <span className="text-[11px] font-medium" style={{ color: 'var(--accent)' }}>Email sent</span>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <textarea
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                          e.preventDefault();
                          sendComment();
                        }
                      }}
                      placeholder="Write a reply... (Cmd+Enter to send)"
                      rows={2}
                      className="flex-1 text-sm rounded-lg resize-none"
                      style={{
                        padding: '10px 12px',
                        border: '1px solid var(--border)',
                        background: 'var(--card-bg, #fff)',
                        outline: 'none',
                        fontFamily: 'inherit',
                      }}
                    />
                    <button
                      onClick={sendComment}
                      disabled={sendingComment || !commentText.trim()}
                      className="self-end px-4 py-2 rounded-lg text-sm font-medium text-white flex items-center gap-1.5"
                      style={{
                        background: commentText.trim() ? 'var(--accent)' : '#ccc',
                        border: 'none',
                        cursor: commentText.trim() ? 'pointer' : 'default',
                        opacity: sendingComment ? 0.5 : 1,
                      }}
                    >
                      {sendingComment ? 'Sending...' : (
                        <>
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                            <path d="M1 1l10 5-10 5V7l6-1-6-1V1z" fill="currentColor" />
                          </svg>
                          Send
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                /* Build with AI for feedback */
                <div style={{ padding: '12px 24px' }}>
                  {buildResult ? (
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                          <circle cx="7" cy="7" r="6" stroke="var(--accent)" strokeWidth="1.3" />
                          <path d="M4.5 7.5L6 9L9.5 5" stroke="var(--accent)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>Build plan created</span>
                        <a
                          href="/dashboard?tab=builds"
                          className="text-[11px] font-medium no-underline ml-auto"
                          style={{ color: 'var(--accent)' }}
                        >
                          View in Builds &rarr;
                        </a>
                      </div>
                      <div
                        className="text-xs leading-relaxed rounded-lg px-3 py-2 max-h-[100px] overflow-y-auto"
                        style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}
                      >
                        {buildResult.plan.slice(0, 200)}...
                      </div>
                      <button
                        onClick={() => setBuildResult(null)}
                        className="text-[11px] font-medium mt-1.5"
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                      >
                        Build another
                      </button>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center gap-1.5 mb-2">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                          <path d="M7 1L8.5 5H13L9.5 7.5L10.5 12L7 9.5L3.5 12L4.5 7.5L1 5H5.5L7 1Z" stroke="var(--accent)" strokeWidth="1.2" strokeLinejoin="round" />
                        </svg>
                        <span className="text-[11px] font-semibold" style={{ color: 'var(--accent)' }}>Build with AI</span>
                        <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                          &mdash; describe what to build from this feedback
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <textarea
                          value={buildPrompt}
                          onChange={(e) => setBuildPrompt(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                              e.preventDefault();
                              startBuild();
                            }
                          }}
                          placeholder="e.g. Add a dark mode toggle based on this feedback..."
                          rows={2}
                          className="flex-1 text-sm rounded-lg resize-none"
                          style={{
                            padding: '10px 12px',
                            border: '1px solid var(--border)',
                            background: 'var(--card-bg, #fff)',
                            outline: 'none',
                            fontFamily: 'inherit',
                          }}
                        />
                        <button
                          onClick={startBuild}
                          disabled={building || !buildPrompt.trim()}
                          className="self-end px-4 py-2 rounded-lg text-sm font-medium text-white flex items-center gap-1.5"
                          style={{
                            background: buildPrompt.trim() ? 'var(--accent)' : '#ccc',
                            border: 'none',
                            cursor: buildPrompt.trim() ? 'pointer' : 'default',
                            opacity: building ? 0.5 : 1,
                          }}
                        >
                          {building ? (
                            'Building...'
                          ) : (
                            <>
                              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                <path d="M6 1L7.2 4.2H11L7.9 6.3L8.8 10L6 7.8L3.2 10L4.1 6.3L1 4.2H4.8L6 1Z" fill="currentColor" />
                              </svg>
                              Build
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
