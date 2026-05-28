import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { cookies } from 'next/headers';
import { MembersContent } from './members-content';

export default async function MembersPage() {
  const session = await getSession();
  if (!session) return null;

  const cookieStore = await cookies();
  const selectedProjectId = cookieStore.get('tc_project')?.value;

  // Get all projects this user can manage (owner or admin)
  const manageableMemberships = await db.projectMember.findMany({
    where: { userId: session.userId, role: { in: ['owner', 'admin'] } },
    include: { project: { select: { id: true, name: true } } },
  });

  // If a specific project is selected, check caller's role on THAT project
  const callerMembershipOnSelected = selectedProjectId
    ? manageableMemberships.find((m) => m.projectId === selectedProjectId)
    : null;

  const callerRole = callerMembershipOnSelected
    ? (callerMembershipOnSelected.role as 'owner' | 'admin')
    : manageableMemberships.some((m) => m.role === 'owner')
      ? 'owner'
      : manageableMemberships.length > 0
        ? 'admin'
        : 'member';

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
          <div className="text-4xl mb-4">{String.fromCodePoint(0x1F512)}</div>
          <h2 className="text-xl font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            Admin access required
          </h2>
          <p className="text-sm max-w-sm mx-auto" style={{ color: 'var(--text-muted)' }}>
            Only owners and admins can manage team members. Contact your project owner to request access.
          </p>
        </div>
      </div>
    );
  }

  const manageableProjectIds = manageableMemberships.map((m) => m.projectId);

  // If a project is selected, filter to just that project's members
  const projectIds = selectedProjectId && manageableProjectIds.includes(selectedProjectId)
    ? [selectedProjectId]
    : manageableProjectIds;

  // Get all members across targeted projects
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
    projects: { id: string; name: string; role: string }[];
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
    memberMap[m.userId].projects.push({
      id: m.project.id,
      name: m.project.name,
      role: m.role,
    });
    // Merge domains from all project memberships (deduplicated)
    for (const d of (m.domains ?? [])) {
      if (!memberMap[m.userId].domains.includes(d)) {
        memberMap[m.userId].domains.push(d);
      }
    }
  }

  // Set role: if viewing a single project, use the user's role on that project
  // If viewing all, use highest role across visible projects
  for (const member of Object.values(memberMap)) {
    if (selectedProjectId && projectIds.length === 1) {
      const projectEntry = member.projects.find((p) => p.id === selectedProjectId);
      member.role = (projectEntry?.role || 'member') as 'owner' | 'admin' | 'member';
    } else {
      member.role = member.projects.reduce(
        (best, p) => roleRank(p.role) > roleRank(best) ? p.role : best,
        'member' as string,
      ) as 'owner' | 'admin' | 'member';
    }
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
      <MembersContent
        members={members}
        projects={projects}
        callerRole={callerRole}
        currentUserId={session.userId}
        selectedProjectId={selectedProjectId && projectIds.length === 1 ? selectedProjectId : undefined}
      />
    </div>
  );
}
