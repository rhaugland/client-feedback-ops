import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { MembersContent } from './members-content';

export default async function MembersPage() {
  const session = await getSession();
  if (!session) return null;

  // Get all projects this user can manage (owner or admin)
  const manageableMemberships = await db.projectMember.findMany({
    where: { userId: session.userId, role: { in: ['owner', 'admin'] } },
    include: { project: { select: { id: true, name: true } } },
  });

  const callerIsOwner = manageableMemberships.some((m) => m.role === 'owner');
  const callerRole = callerIsOwner ? 'owner' : manageableMemberships.length > 0 ? 'admin' : 'member';

  // Regular members see a restricted view
  if (callerRole === 'member') {
    return (
      <div>
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            Members
          </h1>
        </div>
        <div className="card p-12 text-center">
          <div className="text-4xl mb-4">{'\u{1F512}'}</div>
          <h2 className="text-xl font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            Admin access required
          </h2>
          <p className="text-sm max-w-sm mx-auto" style={{ color: 'var(--text-muted)' }}>
            Only owners and admins can manage team members. Contact your workspace owner to request access.
          </p>
        </div>
      </div>
    );
  }

  const projectIds = manageableMemberships.map((m) => m.projectId);

  // Get all members across owned projects
  const allMemberships = await db.projectMember.findMany({
    where: { projectId: { in: projectIds } },
    include: {
      user: { select: { id: true, email: true, name: true } },
      project: { select: { id: true, name: true } },
    },
  });

  // Group by user
  const memberMap: Record<string, {
    id: string;
    email: string;
    name: string | null;
    role: 'owner' | 'admin' | 'member';
    projects: { id: string; name: string }[];
    domains: string[];
  }> = {};

  const roleRank = (r: string) => r === 'owner' ? 3 : r === 'admin' ? 2 : 1;

  for (const m of allMemberships) {
    if (!memberMap[m.userId]) {
      memberMap[m.userId] = {
        id: m.user.id,
        email: m.user.email,
        name: m.user.name,
        role: m.role as 'owner' | 'admin' | 'member',
        projects: [],
        domains: m.domains ?? [],
      };
    }
    // Use highest role across projects
    if (roleRank(m.role) > roleRank(memberMap[m.userId].role)) {
      memberMap[m.userId].role = m.role as 'owner' | 'admin' | 'member';
    }
    // Merge domains from all project memberships (deduplicated)
    for (const d of (m.domains ?? [])) {
      if (!memberMap[m.userId].domains.includes(d)) {
        memberMap[m.userId].domains.push(d);
      }
    }
    memberMap[m.userId].projects.push({
      id: m.project.id,
      name: m.project.name,
    });
  }

  const members = Object.values(memberMap).sort((a, b) => {
    const ra = roleRank(a.role), rb = roleRank(b.role);
    if (ra !== rb) return rb - ra;
    return (a.name || a.email).localeCompare(b.name || b.email);
  });

  const projects = manageableMemberships.map((m) => ({
    id: m.project.id,
    name: m.project.name,
  }));

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Members
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Manage your team and control who sees which projects.
        </p>
      </div>
      <MembersContent members={members} projects={projects} callerRole={callerRole as 'owner' | 'admin'} currentUserId={session.userId} />
    </div>
  );
}
