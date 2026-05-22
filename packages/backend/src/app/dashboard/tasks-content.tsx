'use client';

import { useState } from 'react';

interface Task {
  id: string;
  title: string;
  description: string | null;
  status: string;
  projectName: string;
  projectId: string;
  createdByName: string;
  assigneeName: string;
  assigneeId: string;
  createdAt: string;
}

interface Member {
  id: string;
  name: string | null;
  email: string;
  projectId: string;
}

interface Project {
  id: string;
  name: string;
}

interface TasksContentProps {
  tasks: Task[];
  projects: Project[];
  members: Member[];
  userId: string;
}

export function TasksContent({ tasks: initialTasks, projects, members, userId }: TasksContentProps) {
  const [tasks, setTasks] = useState(initialTasks);
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newProjectId, setNewProjectId] = useState(projects[0]?.id || '');
  const [newAssigneeId, setNewAssigneeId] = useState('');
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState<'all' | 'mine' | 'created'>('all');

  const openTasks = tasks.filter((t) => t.status !== 'done');
  const doneTasks = tasks.filter((t) => t.status === 'done');

  const filtered = (list: Task[]) => {
    if (filter === 'mine') return list.filter((t) => t.assigneeId === userId);
    if (filter === 'created') return list.filter((t) => t.assigneeId !== userId);
    return list;
  };

  const projectMembers = members.filter((m) => m.projectId === newProjectId);

  async function createTask() {
    if (!newTitle.trim() || !newProjectId || !newAssigneeId) return;
    setCreating(true);
    try {
      const res = await fetch('/api/v1/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: newProjectId,
          title: newTitle.trim(),
          description: newDescription.trim() || undefined,
          assigneeId: newAssigneeId,
        }),
      });
      if (res.ok) {
        const task = await res.json();
        setTasks([{
          id: task.id,
          title: task.title,
          description: task.description,
          status: task.status,
          projectName: task.project?.name || projects.find((p) => p.id === newProjectId)?.name || '',
          projectId: task.projectId,
          createdByName: task.createdBy?.name || task.createdBy?.email || 'You',
          assigneeName: task.assignee?.name || task.assignee?.email || '',
          assigneeId: task.assigneeId,
          createdAt: task.createdAt,
        }, ...tasks]);
        setNewTitle('');
        setNewDescription('');
        setShowCreate(false);
      }
    } finally {
      setCreating(false);
    }
  }

  async function changeStatus(taskId: string, newStatus: string) {
    const res = await fetch('/api/v1/tasks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ taskId, status: newStatus }),
    });
    if (res.ok) {
      setTasks(tasks.map((t) => t.id === taskId ? { ...t, status: newStatus } : t));
    }
  }

  const statusOptions = [
    { key: 'assigned', label: 'Assigned', bg: 'var(--pill-blue-bg)', color: 'var(--pill-blue-text)' },
    { key: 'in_progress', label: 'In Progress', bg: '#DBEAFE', color: '#1E40AF' },
    { key: 'done', label: 'Completed', bg: '#DCFCE7', color: '#166534' },
  ];

  return (
    <>
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'var(--font-heading)' }}>
            Tasks
          </h1>
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="text-[13px] font-medium px-4 py-2 rounded-lg transition-all"
            style={{ background: 'var(--accent)', color: '#fff', border: 'none', cursor: 'pointer' }}
          >
            + New Task
          </button>
        </div>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Assign tasks to teammates and track what needs to get done.
        </p>
      </div>

      {/* Create task form */}
      {showCreate && (
        <div className="card p-5 mb-6">
          <h3 className="text-sm font-semibold mb-3" style={{ fontFamily: 'var(--font-heading)' }}>New Task</h3>
          <div className="flex flex-col gap-3">
            <input
              type="text"
              placeholder="Task title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="text-sm px-3 py-2 rounded-lg"
              style={{ border: '1px solid var(--border)', background: 'var(--bg)', outline: 'none' }}
            />
            <textarea
              placeholder="Description (optional)"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              rows={2}
              className="text-sm px-3 py-2 rounded-lg resize-none"
              style={{ border: '1px solid var(--border)', background: 'var(--bg)', outline: 'none' }}
            />
            <div className="flex gap-3">
              <select
                value={newProjectId}
                onChange={(e) => { setNewProjectId(e.target.value); setNewAssigneeId(''); }}
                className="text-sm px-3 py-2 rounded-lg flex-1"
                style={{ border: '1px solid var(--border)', background: 'var(--bg)' }}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <select
                value={newAssigneeId}
                onChange={(e) => setNewAssigneeId(e.target.value)}
                className="text-sm px-3 py-2 rounded-lg flex-1"
                style={{ border: '1px solid var(--border)', background: 'var(--bg)' }}
              >
                <option value="">Assign to...</option>
                {projectMembers.map((m) => (
                  <option key={m.id} value={m.id}>{m.name || m.email}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowCreate(false)}
                className="text-[13px] px-3 py-1.5 rounded-lg"
                style={{ background: 'none', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                Cancel
              </button>
              <button
                onClick={createTask}
                disabled={creating || !newTitle.trim() || !newAssigneeId}
                className="text-[13px] font-medium px-4 py-1.5 rounded-lg"
                style={{ background: 'var(--accent)', color: '#fff', border: 'none', cursor: 'pointer', opacity: creating || !newTitle.trim() || !newAssigneeId ? 0.5 : 1 }}
              >
                {creating ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter pills */}
      <div className="flex gap-2 mb-5">
        {(['all', 'mine', 'created'] as const).map((f) => {
          const labels = { all: 'All', mine: 'Assigned to me', created: 'Assigned to others' };
          const isActive = filter === f;
          return (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className="text-[12px] font-medium px-3 py-1.5 rounded-full transition-all"
              style={{
                background: isActive ? 'var(--accent)' : 'var(--bg)',
                color: isActive ? '#fff' : 'var(--text-muted)',
                border: isActive ? 'none' : '1px solid var(--border)',
                cursor: 'pointer',
              }}
            >
              {labels[f]}
            </button>
          );
        })}
      </div>

      {/* Open tasks */}
      {filtered(openTasks).length === 0 && filtered(doneTasks).length === 0 ? (
        <div className="card p-12 text-center">
          <div className="text-4xl mb-3">{'\u{2705}'}</div>
          <h2 className="text-lg font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            No tasks yet
          </h2>
          <p className="text-sm max-w-sm mx-auto" style={{ color: 'var(--text-muted)' }}>
            Create a task to assign work to a teammate. They&apos;ll see it in their Tasks tab.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            {filtered(openTasks).map((task) => (
              <div key={task.id} className="card p-4">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className="text-sm font-medium flex-1">{task.title}</span>
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                    {task.projectName}
                  </span>
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {new Date(task.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                </div>
                {task.description && (
                  <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>{task.description}</p>
                )}
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Assigned to {task.assigneeName} by {task.createdByName}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>Status:</span>
                  {statusOptions.map((s) => (
                    <button
                      key={s.key}
                      onClick={() => changeStatus(task.id, s.key)}
                      className="text-[10px] font-medium px-2 py-0.5 rounded-full transition-all"
                      style={{
                        background: task.status === s.key ? s.bg : 'transparent',
                        color: task.status === s.key ? s.color : 'var(--text-muted)',
                        border: task.status === s.key ? 'none' : '1px solid var(--border)',
                        cursor: 'pointer',
                      }}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Completed tasks — auto-delete after 24h */}
          {filtered(doneTasks).length > 0 && (
            <details className="mt-6">
              <summary className="text-xs font-medium cursor-pointer mb-3" style={{ color: 'var(--text-muted)' }}>
                Completed ({filtered(doneTasks).length}) — auto-removes after 24h
              </summary>
              <div className="flex flex-col gap-2">
                {filtered(doneTasks).map((task) => (
                  <div key={task.id} className="card p-4" style={{ opacity: 0.6 }}>
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-sm font-medium" style={{ textDecoration: 'line-through' }}>{task.title}</span>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                        {task.projectName}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-2">
                      <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>Status:</span>
                      {statusOptions.map((s) => (
                        <button
                          key={s.key}
                          onClick={() => changeStatus(task.id, s.key)}
                          className="text-[10px] font-medium px-2 py-0.5 rounded-full transition-all"
                          style={{
                            background: task.status === s.key ? s.bg : 'transparent',
                            color: task.status === s.key ? s.color : 'var(--text-muted)',
                            border: task.status === s.key ? 'none' : '1px solid var(--border)',
                            cursor: 'pointer',
                          }}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </details>
          )}
        </>
      )}
    </>
  );
}
