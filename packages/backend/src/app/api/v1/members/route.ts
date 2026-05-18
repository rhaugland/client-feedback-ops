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

// GET — list all members across user's manageable projects
export async function GET(req: NextRequest) {
  const session = await getSessionOrApiKey(req);
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const projectIds = await getManageableProjectIds(session.userId);

  // Get all members of those projects
  const memberships = await db.projectMember.findMany({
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
    role: string;
    projects: { id: string; name: string; role: string }[];
  }> = {};

  for (const m of memberships) {
    if (!memberMap[m.userId]) {
      memberMap[m.userId] = {
        id: m.user.id,
        email: m.user.email,
        name: m.user.name,
        role: m.role, // highest role across projects
        projects: [],
      };
    }
    // Escalate role: owner > admin > member
    const roleRank = (r: string) => r === 'owner' ? 3 : r === 'admin' ? 2 : 1;
    if (roleRank(m.role) > roleRank(memberMap[m.userId].role)) {
      memberMap[m.userId].role = m.role;
    }
    memberMap[m.userId].projects.push({
      id: m.project.id,
      name: m.project.name,
      role: m.role,
    });
  }

  return NextResponse.json({
    members: Object.values(memberMap),
    projects: await db.project.findMany({
      where: { id: { in: projectIds } },
      select: { id: true, name: true },
    }),
  });
}

// POST — invite a new member (only owner/admin can do this)
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const manageableIds = await getManageableProjectIds(session.userId);
  if (manageableIds.length === 0) {
    return NextResponse.json({ error: 'Only owners and admins can add members' }, { status: 403 });
  }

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

  const assignRole = role === 'admin' ? 'admin' : 'member';

  // Only owners can create admins
  if (assignRole === 'admin') {
    const isOwner = await db.projectMember.findFirst({
      where: { userId: session.userId, role: 'owner' },
    });
    if (!isOwner) {
      return NextResponse.json({ error: 'Only owners can assign admin role' }, { status: 403 });
    }
  }

  // Verify the caller can manage these projects
  if (projectIds && projectIds.length > 0) {
    const manageableSet = new Set(manageableIds);
    const allManageable = projectIds.every((pid) => manageableSet.has(pid));
    if (!allManageable) {
      return NextResponse.json({ error: 'You can only assign projects you manage' }, { status: 403 });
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
  if (projectIds && projectIds.length > 0) {
    for (const pid of projectIds) {
      await db.projectMember.upsert({
        where: { projectId_userId: { projectId: pid, userId: user.id } },
        create: { projectId: pid, userId: user.id, role: assignRole },
        update: { role: assignRole },
      });
    }
  }

  // Send invite email (fire-and-forget)
  const inviter = await db.user.findUnique({ where: { id: session.userId }, select: { name: true, email: true } });
  const inviterName = inviter?.name || inviter?.email || 'A teammate';
  const projectNames = projectIds && projectIds.length > 0
    ? await db.project.findMany({ where: { id: { in: projectIds } }, select: { name: true } })
    : [];
  const projectLabel = projectNames.map((p) => p.name).join(', ') || 'your workspace';
  sendMemberInvite(user.email, user.name, inviterName, projectLabel, assignRole).catch(() => {});

  return NextResponse.json({
    id: user.id,
    email: user.email,
    name: user.name,
    role: assignRole,
  });
}

// PATCH — update member's project assignments, role, or name (owner/admin only)
export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const manageableIds = await getManageableProjectIds(session.userId);
  if (manageableIds.length === 0) {
    return NextResponse.json({ error: 'Only owners and admins can edit members' }, { status: 403 });
  }

  const body = await req.json();
  const { userId, name, role, projectIds } = body as {
    userId: string;
    name?: string;
    role?: string;
    projectIds?: string[];
  };

  if (!userId) {
    return NextResponse.json({ error: 'userId required' }, { status: 400 });
  }

  if (userId === session.userId) {
    return NextResponse.json({ error: 'Cannot modify your own membership here' }, { status: 400 });
  }

  const manageableSet = new Set(manageableIds);

  // Only owners can promote to admin or change roles
  if (role !== undefined) {
    const isOwner = await db.projectMember.findFirst({
      where: { userId: session.userId, role: 'owner' },
    });
    if (!isOwner) {
      return NextResponse.json({ error: 'Only owners can change roles' }, { status: 403 });
    }
    const validRole = role === 'admin' ? 'admin' : 'member';
    // Update role on all manageable project memberships for this user
    await db.projectMember.updateMany({
      where: {
        userId,
        projectId: { in: manageableIds },
        role: { not: 'owner' },
      },
      data: { role: validRole },
    });
  }

  if (name !== undefined) {
    await db.user.update({ where: { id: userId }, data: { name } });
  }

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

// DELETE — remove a member (owner/admin only, admins can't remove other admins)
export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const manageableIds = await getManageableProjectIds(session.userId);
  if (manageableIds.length === 0) {
    return NextResponse.json({ error: 'Only owners and admins can remove members' }, { status: 403 });
  }

  const { userId } = await req.json();
  if (!userId || userId === session.userId) {
    return NextResponse.json({ error: 'Invalid userId' }, { status: 400 });
  }

  // Check if caller is owner
  const callerIsOwner = await db.projectMember.findFirst({
    where: { userId: session.userId, role: 'owner' },
  });

  // Admins can only remove members, not other admins
  const rolesToRemove = callerIsOwner
    ? { not: 'owner' as const }
    : { equals: 'member' as const };

  await db.projectMember.deleteMany({
    where: {
      userId,
      projectId: { in: manageableIds },
      role: rolesToRemove,
    },
  });

  return NextResponse.json({ ok: true });
}
