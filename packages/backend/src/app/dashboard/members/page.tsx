import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { MembersContent } from './members-content';

export default async function MembersPage() {
  const session = await getSession();
  if (!session) return null;

  // Get all projects this user owns
  const ownedMemberships = await db.projectMember.findMany({
    where: { userId: session.userId, role: 'owner' },
    include: { project: { select: { id: true, name: true } } },
  });

  const projectIds = ownedMemberships.map((m) => m.projectId);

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
    isOwner: boolean;
    projects: { id: string; name: string }[];
  }> = {};

  for (const m of allMemberships) {
    if (!memberMap[m.userId]) {
      memberMap[m.userId] = {
        id: m.user.id,
        email: m.user.email,
        name: m.user.name,
        isOwner: m.userId === session.userId,
        projects: [],
      };
    }
    memberMap[m.userId].projects.push({
      id: m.project.id,
      name: m.project.name,
    });
  }

  const members = Object.values(memberMap).sort((a, b) => {
    if (a.isOwner && !b.isOwner) return -1;
    if (!a.isOwner && b.isOwner) return 1;
    return (a.name || a.email).localeCompare(b.name || b.email);
  });

  const projects = ownedMemberships.map((m) => ({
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
      <MembersContent members={members} projects={projects} />
    </div>
  );
}
