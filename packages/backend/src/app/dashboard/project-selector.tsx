'use client';

import { useState } from 'react';

interface Project {
  id: string;
  name: string;
}

export function ProjectSelector({ projects, selectedId }: { projects: Project[]; selectedId: string }) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const value = e.target.value;
    if (value === '__new__') {
      setShowForm(true);
      return;
    }
    document.cookie = `tc_project=${value};path=/;max-age=${60 * 60 * 24 * 365};samesite=lax`;
    window.location.reload();
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || loading) return;
    setLoading(true);

    const res = await fetch('/api/v1/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim() }),
    });

    if (res.ok) {
      const project = await res.json();
      document.cookie = `tc_project=${project.id};path=/;max-age=${60 * 60 * 24 * 365};samesite=lax`;
      window.location.reload();
    } else {
      setLoading(false);
      alert('Failed to create project');
    }
  }

  return (
    <div className="relative flex items-center gap-2">
      <select
        value={selectedId}
        onChange={handleChange}
        className="text-sm font-medium rounded-md px-2.5 py-1.5 cursor-pointer"
        style={{
          background: 'var(--bg)',
          border: '1px solid var(--border)',
          color: 'var(--text)',
        }}
      >
        {projects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
        <option value="__new__">+ New Project</option>
      </select>

      {showForm && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.3)' }}
          onClick={() => setShowForm(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreate}
            className="card p-6 flex flex-col gap-4 w-80"
          >
            <h3 className="text-base font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>
              New Project
            </h3>
            <input
              type="text"
              placeholder="Project name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              maxLength={100}
            />
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-sm px-3 py-1.5 rounded-md"
                style={{ color: 'var(--text-muted)' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !name.trim()}
                className="btn-primary"
                style={{ opacity: loading || !name.trim() ? 0.5 : 1 }}
              >
                {loading ? 'Creating...' : 'Create'}
              </button>
            </div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              A widget embed code and API keys will be generated automatically.
            </p>
          </form>
        </div>
      )}
    </div>
  );
}
