import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

// GET — list all members across user's projects
export async function GET() {
  const session = await getSession();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  // Get all projects this user owns
  const ownedProjects = await db.projectMember.findMany({
    where: { userId: session.userId, role: 'owner' },
    select: { projectId: true },
  });
  const projectIds = ownedProjects.map((p) => p.projectId);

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
        role: m.userId === session.userId ? 'owner' : 'member',
        projects: [],
      };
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

// POST — invite a new member
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const body = await req.json();
  const { email, name, projectIds } = body as {
    email?: string;
    name?: string;
    projectIds?: string[];
  };

  if (!email || !email.includes('@')) {
    return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
  }

  // Verify the caller owns these projects
  if (projectIds && projectIds.length > 0) {
    const owned = await db.projectMember.findMany({
      where: { userId: session.userId, role: 'owner', projectId: { in: projectIds } },
    });
    if (owned.length !== projectIds.length) {
      return NextResponse.json({ error: 'You can only assign projects you own' }, { status: 403 });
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
        create: { projectId: pid, userId: user.id, role: 'member' },
        update: {},
      });
    }
  }

  return NextResponse.json({
    id: user.id,
    email: user.email,
    name: user.name,
  });
}

// PATCH — update member's project assignments or name
export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const body = await req.json();
  const { userId, name, projectIds } = body as {
    userId: string;
    name?: string;
    projectIds?: string[];
  };

  if (!userId) {
    return NextResponse.json({ error: 'userId required' }, { status: 400 });
  }

  // Don't let someone modify themselves through this endpoint
  if (userId === session.userId) {
    return NextResponse.json({ error: 'Cannot modify your own membership here' }, { status: 400 });
  }

  // Get all projects the caller owns
  const ownedProjects = await db.projectMember.findMany({
    where: { userId: session.userId, role: 'owner' },
    select: { projectId: true },
  });
  const ownedIds = new Set(ownedProjects.map((p) => p.projectId));

  if (name !== undefined) {
    await db.user.update({ where: { id: userId }, data: { name } });
  }

  if (projectIds !== undefined) {
    // Only allow assigning to projects the caller owns
    const validIds = projectIds.filter((pid) => ownedIds.has(pid));

    // Remove from owned projects not in the new list
    await db.projectMember.deleteMany({
      where: {
        userId,
        projectId: { in: [...ownedIds].filter((pid) => !validIds.includes(pid)) },
        role: { not: 'owner' },
      },
    });

    // Add to new projects
    for (const pid of validIds) {
      await db.projectMember.upsert({
        where: { projectId_userId: { projectId: pid, userId } },
        create: { projectId: pid, userId, role: 'member' },
        update: {},
      });
    }
  }

  return NextResponse.json({ ok: true });
}

// DELETE — remove a member from all projects
export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const { userId } = await req.json();
  if (!userId || userId === session.userId) {
    return NextResponse.json({ error: 'Invalid userId' }, { status: 400 });
  }

  // Only remove from projects the caller owns
  const ownedProjects = await db.projectMember.findMany({
    where: { userId: session.userId, role: 'owner' },
    select: { projectId: true },
  });

  await db.projectMember.deleteMany({
    where: {
      userId,
      projectId: { in: ownedProjects.map((p) => p.projectId) },
      role: { not: 'owner' },
    },
  });

  return NextResponse.json({ ok: true });
}
