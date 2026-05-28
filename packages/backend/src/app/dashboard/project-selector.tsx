'use client';

import { useState, useRef, useEffect } from 'react';

interface Project {
  id: string;
  name: string;
}

export function ProjectSelector({ projects, selectedId }: { projects: Project[]; selectedId: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const isAll = !selectedId || selectedId === 'all';
  const selected = isAll ? null : projects.find((p) => p.id === selectedId);
  const label = selected ? selected.name : 'All Projects';

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  function select(id: string) {
    document.cookie = `tc_project=${id};path=/;max-age=${60 * 60 * 24 * 365};samesite=lax`;
    window.location.reload();
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 text-[13px] font-medium rounded-md px-2.5 py-1.5 transition-all"
        style={{
          background: open ? 'var(--accent-light)' : 'transparent',
          border: '1px solid var(--border)',
          color: 'var(--text)',
        }}
      >
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: isAll ? 'var(--text-muted)' : 'var(--accent)',
            flexShrink: 0,
          }}
        />
        {label}
        <svg
          width="10" height="10" viewBox="0 0 10 10" fill="none"
          style={{ marginLeft: 2, transition: 'transform 0.15s', transform: open ? 'rotate(180deg)' : '' }}
        >
          <path d="M2.5 3.75L5 6.25L7.5 3.75" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          className="absolute top-full left-0 mt-1.5 min-w-[180px] py-1 rounded-lg z-50"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            boxShadow: 'var(--shadow-lg)',
            animation: 'dropIn 0.15s ease',
          }}
        >
          {/* All Projects option */}
          <button
            onClick={() => { setOpen(false); select('all'); }}
            className="w-full text-left px-3 py-1.5 text-[12px] flex items-center gap-2 transition-colors"
            style={{
              background: isAll ? 'var(--accent-light)' : 'transparent',
              color: isAll ? 'var(--accent)' : 'var(--text)',
              fontWeight: isAll ? 500 : 400,
              border: 'none',
              cursor: 'pointer',
            }}
            onMouseEnter={(e) => { if (!isAll) e.currentTarget.style.background = 'rgba(45,42,38,0.04)'; }}
            onMouseLeave={(e) => { if (!isAll) e.currentTarget.style.background = 'transparent'; }}
          >
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: isAll ? 'var(--accent)' : 'var(--border)', flexShrink: 0 }} />
            All Projects
          </button>

          <div style={{ height: 1, background: 'var(--border)', margin: '4px 8px' }} />

          {projects.map((p) => {
            const active = selectedId === p.id;
            return (
              <button
                key={p.id}
                onClick={() => { setOpen(false); select(p.id); }}
                className="w-full text-left px-3 py-1.5 text-[12px] flex items-center gap-2 transition-colors"
                style={{
                  background: active ? 'var(--accent-light)' : 'transparent',
                  color: active ? 'var(--accent)' : 'var(--text)',
                  fontWeight: active ? 500 : 400,
                  border: 'none',
                  cursor: 'pointer',
                }}
                onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = 'rgba(45,42,38,0.04)'; }}
                onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = 'transparent'; }}
              >
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: active ? 'var(--accent)' : 'var(--border)', flexShrink: 0 }} />
                {p.name}
              </button>
            );
          })}
        </div>
      )}

      <style jsx global>{`
        @keyframes dropIn {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
