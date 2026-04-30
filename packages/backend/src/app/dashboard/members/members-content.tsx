'use client';

import { useState } from 'react';

interface Member {
  id: string;
  email: string;
  name: string | null;
  isOwner: boolean;
  projects: { id: string; name: string }[];
}

interface Project {
  id: string;
  name: string;
}

export function MembersContent({
  members: initialMembers,
  projects,
}: {
  members: Member[];
  projects: Project[];
}) {
  const [members, setMembers] = useState(initialMembers);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteProjects, setInviteProjects] = useState<string[]>([]);
  const [inviting, setInviting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editProjects, setEditProjects] = useState<string[]>([]);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.includes('@')) return;
    setInviting(true);
    try {
      const res = await fetch('/api/v1/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: inviteEmail,
          name: inviteName || undefined,
          projectIds: inviteProjects,
        }),
      });
      if (res.ok) {
        const user = await res.json();
        setMembers((prev) => [
          ...prev,
          {
            id: user.id,
            email: user.email,
            name: user.name,
            isOwner: false,
            projects: projects.filter((p) => inviteProjects.includes(p.id)),
          },
        ]);
        setInviteEmail('');
        setInviteName('');
        setInviteProjects([]);
        setShowInvite(false);
      }
    } finally {
      setInviting(false);
    }
  }

  async function handleUpdateProjects(userId: string) {
    await fetch('/api/v1/members', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, projectIds: editProjects }),
    });
    setMembers((prev) =>
      prev.map((m) =>
        m.id === userId
          ? { ...m, projects: projects.filter((p) => editProjects.includes(p.id)) }
          : m,
      ),
    );
    setEditingId(null);
  }

  async function handleRemove(userId: string) {
    await fetch('/api/v1/members', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });
    setMembers((prev) => prev.filter((m) => m.id !== userId));
  }

  function toggleProject(list: string[], pid: string, setter: (v: string[]) => void) {
    setter(list.includes(pid) ? list.filter((id) => id !== pid) : [...list, pid]);
  }

  return (
    <>
      {/* Invite button */}
      <div className="flex justify-end mb-6">
        <button
          onClick={() => setShowInvite(!showInvite)}
          className="px-4 py-2 rounded-lg text-sm font-medium text-white"
          style={{ background: 'var(--accent)', border: 'none', cursor: 'pointer' }}
        >
          + Add Member
        </button>
      </div>

      {/* Invite form */}
      {showInvite && (
        <div className="card p-5 mb-6">
          <h3 className="text-sm font-semibold mb-4">Add a team member</h3>
          <form onSubmit={handleInvite} className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--text-muted)' }}>
                  Email *
                </label>
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="teammate@company.com"
                  required
                  className="w-full text-sm px-3 py-2 rounded-lg"
                  style={{ border: '1px solid var(--border)', outline: 'none' }}
                />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--text-muted)' }}>
                  Name
                </label>
                <input
                  type="text"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Jane Smith"
                  className="w-full text-sm px-3 py-2 rounded-lg"
                  style={{ border: '1px solid var(--border)', outline: 'none' }}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium mb-2 block" style={{ color: 'var(--text-muted)' }}>
                Assign to projects
              </label>
              <div className="flex flex-wrap gap-2">
                {projects.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleProject(inviteProjects, p.id, setInviteProjects)}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg transition-all"
                    style={{
                      border: `1.5px solid ${inviteProjects.includes(p.id) ? 'var(--accent)' : 'var(--border)'}`,
                      background: inviteProjects.includes(p.id) ? 'var(--accent-light)' : 'transparent',
                      color: inviteProjects.includes(p.id) ? 'var(--accent)' : 'var(--text-muted)',
                      cursor: 'pointer',
                    }}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={inviting || !inviteEmail.includes('@')}
                className="px-4 py-2 rounded-lg text-sm font-medium text-white"
                style={{ background: 'var(--accent)', opacity: inviting ? 0.6 : 1, border: 'none', cursor: 'pointer' }}
              >
                {inviting ? 'Adding...' : 'Add Member'}
              </button>
              <button
                type="button"
                onClick={() => setShowInvite(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium"
                style={{ background: 'transparent', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Members list */}
      <div className="flex flex-col gap-3">
        {members.map((member) => (
          <div key={member.id} className="card p-5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                {/* Avatar */}
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold"
                  style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
                >
                  {(member.name || member.email).charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">
                      {member.name || member.email.split('@')[0]}
                    </span>
                    {member.isOwner && (
                      <span
                        className="text-xs px-2 py-0.5 rounded-full font-medium"
                        style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
                      >
                        Owner
                      </span>
                    )}
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {member.email}
                  </p>
                </div>
              </div>

              {/* Actions */}
              {!member.isOwner && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      if (editingId === member.id) {
                        setEditingId(null);
                      } else {
                        setEditingId(member.id);
                        setEditProjects(member.projects.map((p) => p.id));
                      }
                    }}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg"
                    style={{ background: 'var(--bg)', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-muted)' }}
                  >
                    Edit Projects
                  </button>
                  <button
                    onClick={() => handleRemove(member.id)}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg"
                    style={{ background: '#FEE2E2', border: 'none', cursor: 'pointer', color: '#DC2626' }}
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            {/* Project badges */}
            <div className="flex flex-wrap gap-1.5 mt-3">
              {member.projects.map((p) => (
                <span
                  key={p.id}
                  className="text-xs px-2 py-0.5 rounded-full"
                  style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}
                >
                  {p.name}
                </span>
              ))}
              {member.projects.length === 0 && (
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  No projects assigned
                </span>
              )}
            </div>

            {/* Edit project assignments */}
            {editingId === member.id && (
              <div className="mt-4 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
                <label className="text-xs font-medium mb-2 block" style={{ color: 'var(--text-muted)' }}>
                  Project access
                </label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {projects.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleProject(editProjects, p.id, setEditProjects)}
                      className="text-xs font-medium px-3 py-1.5 rounded-lg transition-all"
                      style={{
                        border: `1.5px solid ${editProjects.includes(p.id) ? 'var(--accent)' : 'var(--border)'}`,
                        background: editProjects.includes(p.id) ? 'var(--accent-light)' : 'transparent',
                        color: editProjects.includes(p.id) ? 'var(--accent)' : 'var(--text-muted)',
                        cursor: 'pointer',
                      }}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleUpdateProjects(member.id)}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg text-white"
                    style={{ background: 'var(--accent)', border: 'none', cursor: 'pointer' }}
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg"
                    style={{ background: 'transparent', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-muted)' }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {members.length <= 1 && !showInvite && (
        <div className="card p-12 text-center mt-6">
          <div className="text-4xl mb-4">{'\u{1F465}'}</div>
          <h2 className="text-xl font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            It's just you for now
          </h2>
          <p className="text-sm max-w-sm mx-auto" style={{ color: 'var(--text-muted)' }}>
            Add team members so they can view projects, get assigned feedback, and help manage support.
          </p>
        </div>
      )}
    </>
  );
}
