import { NextRequest, NextResponse } from 'next/server';
import { getSession, getSessionOrApiKey } from '@/lib/auth';
import { db } from '@/lib/db';
import { sendMemberInvite } from '@/lib/email';

// Helper: get projects the caller can manage (owner or admin)
async function getManageableProjectIds(userId: string) {
  const memberships = await db.projectMember.findMany({
    where: { userId, role: { in: ['owner', 'admin'] } },
    select: { projectId: true },
  });
  return memberships.map((p) => p.projectId);
}

// GET — list members for a specific project (via ?projectId= query param)
export async function GET(req: NextRequest) {
  const session = await getSessionOrApiKey(req);
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const manageableIds = await getManageableProjectIds(session.userId);

  // If projectId specified, filter to just that project
  const requestedProjectId = req.nextUrl.searchParams.get('projectId');

  const projectIds = requestedProjectId && manageableIds.includes(requestedProjectId)
    ? [requestedProjectId]
    : manageableIds;

  // Get all members of those projects
  const memberships = await db.projectMember.findMany({
    where: { projectId: { in: projectIds } },
    include: {
      user: { select: { id: true, email: true, name: true } },
      project: { select: { id: true, name: true } },
    },
  });

  // Group by user — show per-project role info
  const memberMap: Record<string, {
    id: string;
    email: string;
    name: string | null;
    role: string;
    projects: { id: string; name: string; role: string }[];
  }> = {};

  for (const m of memberships) {
    if (!memberMap[m.userId]) {
      memberMap[m.userId] = {
        id: m.user.id,
        email: m.user.email,
        name: m.user.name,
        role: m.role, // will be set to project-specific role below
        projects: [],
      };
    }
    memberMap[m.userId].projects.push({
      id: m.project.id,
      name: m.project.name,
      role: m.role,
    });
  }

  // When viewing a single project, set the top-level role to the user's role on that project
  // When viewing all projects, use highest role (for display purposes only)
  const roleRank = (r: string) => r === 'owner' ? 3 : r === 'admin' ? 2 : 1;
  for (const member of Object.values(memberMap)) {
    if (requestedProjectId) {
      const projectEntry = member.projects.find((p) => p.id === requestedProjectId);
      member.role = projectEntry?.role || 'member';
    } else {
      member.role = member.projects.reduce(
        (best, p) => roleRank(p.role) > roleRank(best) ? p.role : best,
        'member',
      );
    }
  }

  return NextResponse.json({
    members: Object.values(memberMap),
    projects: await db.project.findMany({
      where: { id: { in: manageableIds } },
      select: { id: true, name: true },
    }),
  });
}

// POST — invite a new member (only owner/admin can do this)
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const body = await req.json();
  const { email, name, role, projectIds } = body as {
    email?: string;
    name?: string;
    role?: string;
    projectIds?: string[];
  };

  if (!email || !email.includes('@')) {
    return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
  }

  if (!projectIds || projectIds.length === 0) {
    return NextResponse.json({ error: 'At least one project required' }, { status: 400 });
  }

  // Verify caller can manage all specified projects
  const manageableIds = await getManageableProjectIds(session.userId);
  const manageableSet = new Set(manageableIds);
  const allManageable = projectIds.every((pid) => manageableSet.has(pid));
  if (!allManageable) {
    return NextResponse.json({ error: 'You can only assign projects you manage' }, { status: 403 });
  }

  const assignRole = role === 'admin' ? 'admin' : 'member';

  // Only owners can create admins — check ownership on target projects
  if (assignRole === 'admin') {
    const ownerOnTargets = await db.projectMember.findMany({
      where: { userId: session.userId, projectId: { in: projectIds }, role: 'owner' },
      select: { projectId: true },
    });
    const ownerSet = new Set(ownerOnTargets.map((o) => o.projectId));
    const allOwner = projectIds.every((pid) => ownerSet.has(pid));
    if (!allOwner) {
      return NextResponse.json({ error: 'Only owners can assign admin role on a project' }, { status: 403 });
    }
  }

  // Find or create user
  let user = await db.user.findUnique({ where: { email } });
  if (!user) {
    user = await db.user.create({
      data: { email, name: name || null },
    });
  } else if (name && !user.name) {
    user = await db.user.update({ where: { id: user.id }, data: { name } });
  }

  // Add to specified projects
  for (const pid of projectIds) {
    await db.projectMember.upsert({
      where: { projectId_userId: { projectId: pid, userId: user.id } },
      create: { projectId: pid, userId: user.id, role: assignRole },
      update: { role: assignRole },
    });
  }

  // Send invite email (fire-and-forget)
  const inviter = await db.user.findUnique({ where: { id: session.userId }, select: { name: true, email: true } });
  const inviterName = inviter?.name || inviter?.email || 'A teammate';
  const projectNames = await db.project.findMany({ where: { id: { in: projectIds } }, select: { name: true } });
  const projectLabel = projectNames.map((p) => p.name).join(', ') || 'your workspace';
  sendMemberInvite(user.email, user.name, inviterName, projectLabel, assignRole).catch(() => {});

  return NextResponse.json({
    id: user.id,
    email: user.email,
    name: user.name,
    role: assignRole,
  });
}

// PATCH — update member's role on a specific project (owner/admin only)
export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const manageableIds = await getManageableProjectIds(session.userId);
  if (manageableIds.length === 0) {
    return NextResponse.json({ error: 'Only owners and admins can edit members' }, { status: 403 });
  }

  const body = await req.json();
  const { userId, name, role, projectId, projectIds } = body as {
    userId: string;
    name?: string;
    role?: string;
    projectId?: string;
    projectIds?: string[];
  };

  if (!userId) {
    return NextResponse.json({ error: 'userId required' }, { status: 400 });
  }

  if (userId === session.userId) {
    return NextResponse.json({ error: 'Cannot modify your own membership here' }, { status: 400 });
  }

  const manageableSet = new Set(manageableIds);

  // Role change — now scoped to a specific project
  if (role !== undefined && projectId) {
    if (!manageableSet.has(projectId)) {
      return NextResponse.json({ error: 'You cannot manage this project' }, { status: 403 });
    }
    // Only owners of this project can change roles on it
    const isOwnerOnProject = await db.projectMember.findFirst({
      where: { userId: session.userId, projectId, role: 'owner' },
    });
    if (!isOwnerOnProject) {
      return NextResponse.json({ error: 'Only project owners can change roles' }, { status: 403 });
    }
    const validRole = role === 'admin' ? 'admin' : 'member';
    await db.projectMember.updateMany({
      where: {
        userId,
        projectId,
        role: { not: 'owner' },
      },
      data: { role: validRole },
    });
  }

  if (name !== undefined) {
    await db.user.update({ where: { id: userId }, data: { name } });
  }

  // Project assignment changes
  if (projectIds !== undefined) {
    const validIds = projectIds.filter((pid) => manageableSet.has(pid));
    const assignRole = role === 'admin' ? 'admin' : 'member';

    // Remove from manageable projects not in the new list
    await db.projectMember.deleteMany({
      where: {
        userId,
        projectId: { in: manageableIds.filter((pid) => !validIds.includes(pid)) },
        role: { not: 'owner' },
      },
    });

    // Add to new projects
    for (const pid of validIds) {
      await db.projectMember.upsert({
        where: { projectId_userId: { projectId: pid, userId } },
        create: { projectId: pid, userId, role: assignRole },
        update: {},
      });
    }
  }

  return NextResponse.json({ ok: true });
}

// DELETE — remove a member from managed projects (owner/admin only)
export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const manageableIds = await getManageableProjectIds(session.userId);
  if (manageableIds.length === 0) {
    return NextResponse.json({ error: 'Only owners and admins can remove members' }, { status: 403 });
  }

  const { userId, projectId } = await req.json();
  if (!userId || userId === session.userId) {
    return NextResponse.json({ error: 'Invalid userId' }, { status: 400 });
  }

  // If projectId specified, scope to just that project
  const targetIds = projectId && manageableIds.includes(projectId)
    ? [projectId]
    : manageableIds;

  // Check if caller is owner on the target project(s)
  const callerOwnerProjects = await db.projectMember.findMany({
    where: { userId: session.userId, projectId: { in: targetIds }, role: 'owner' },
    select: { projectId: true },
  });
  const ownerProjectSet = new Set(callerOwnerProjects.map((o) => o.projectId));

  // For projects where caller is owner, can remove admins and members
  // For projects where caller is admin, can only remove members
  if (ownerProjectSet.size > 0) {
    await db.projectMember.deleteMany({
      where: {
        userId,
        projectId: { in: Array.from(ownerProjectSet) },
        role: { not: 'owner' },
      },
    });
  }

  const adminOnlyProjects = targetIds.filter((pid) => !ownerProjectSet.has(pid));
  if (adminOnlyProjects.length > 0) {
    await db.projectMember.deleteMany({
      where: {
        userId,
        projectId: { in: adminOnlyProjects },
        role: 'member',
      },
    });
  }

  return NextResponse.json({ ok: true });
}
