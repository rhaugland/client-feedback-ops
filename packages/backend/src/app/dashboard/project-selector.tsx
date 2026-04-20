'use client';

import { useState, useRef, useEffect } from 'react';

interface Project {
  id: string;
  name: string;
}

export function ProjectSelector({ projects, selectedId }: { projects: Project[]; selectedId: string }) {
  const [open, setOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const selected = projects.find((p) => p.id === selectedId) || projects[0];

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  function selectProject(id: string) {
    document.cookie = `tc_project=${id};path=/;max-age=${60 * 60 * 24 * 365};samesite=lax`;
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
    <>
      <div ref={ref} className="relative">
        {/* Trigger */}
        <button
          onClick={() => setOpen(!open)}
          className="flex items-center gap-1.5 text-sm font-medium rounded-md px-2.5 py-1.5 transition-all"
          style={{
            background: open ? 'var(--accent-light)' : 'var(--bg)',
            border: '1px solid var(--border)',
            color: 'var(--text)',
          }}
        >
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)', flexShrink: 0 }} />
          {selected?.name || 'Select project'}
          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            style={{
              marginLeft: 2,
              transition: 'transform 0.2s',
              transform: open ? 'rotate(180deg)' : 'rotate(0)',
            }}
          >
            <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* Dropdown */}
        {open && (
          <div
            className="absolute top-full left-0 mt-1.5 min-w-[200px] py-1.5 rounded-lg overflow-hidden z-50"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              boxShadow: 'var(--shadow-lg)',
              animation: 'dropIn 0.15s ease',
            }}
          >
            {projects.map((p) => (
              <button
                key={p.id}
                onClick={() => { setOpen(false); selectProject(p.id); }}
                className="w-full text-left px-3.5 py-2 text-sm flex items-center gap-2 transition-colors"
                style={{
                  background: p.id === selectedId ? 'var(--accent-light)' : 'transparent',
                  color: p.id === selectedId ? 'var(--accent)' : 'var(--text)',
                  fontWeight: p.id === selectedId ? 500 : 400,
                }}
                onMouseEnter={(e) => {
                  if (p.id !== selectedId) e.currentTarget.style.background = 'rgba(45,42,38,0.04)';
                }}
                onMouseLeave={(e) => {
                  if (p.id !== selectedId) e.currentTarget.style.background = 'transparent';
                }}
              >
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: p.id === selectedId ? 'var(--accent)' : 'var(--border)',
                    flexShrink: 0,
                  }}
                />
                {p.name}
              </button>
            ))}

            {/* Divider */}
            <div style={{ height: 1, background: 'var(--border)', margin: '6px 0' }} />

            {/* New Project */}
            <button
              onClick={() => { setOpen(false); setShowForm(true); }}
              className="w-full text-left px-3.5 py-2 text-sm flex items-center gap-2 transition-colors"
              style={{ color: 'var(--accent)' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--accent-light)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M6 2.5V9.5M2.5 6H9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              New Project
            </button>
          </div>
        )}
      </div>

      {/* Create modal */}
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
            style={{ animation: 'dropIn 0.2s ease' }}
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

      <style jsx global>{`
        @keyframes dropIn {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </>
  );
}
