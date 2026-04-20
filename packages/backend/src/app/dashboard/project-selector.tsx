'use client';

interface Project {
  id: string;
  name: string;
}

export function ProjectSelector({ projects, selectedId }: { projects: Project[]; selectedId: string }) {
  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const projectId = e.target.value;
    // Set cookie and reload
    document.cookie = `tc_project=${projectId};path=/;max-age=${60 * 60 * 24 * 365};samesite=lax`;
    window.location.reload();
  }

  return (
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
    </select>
  );
}
