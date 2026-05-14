import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    select: { projectId: true },
  });
  const projectIds = memberships.map((m) => m.projectId);

  const { searchParams } = req.nextUrl;
  const filterAction = searchParams.get('action');
  const filterUser = searchParams.get('user');

  const where: any = { projectId: { in: projectIds } };
  if (filterAction) where.action = filterAction;
  if (filterUser) where.userId = filterUser;

  const logs = await db.activityLog.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: { project: { select: { name: true } } },
  });

  return NextResponse.json(logs.map((l) => ({
    id: l.id,
    projectId: l.projectId,
    projectName: l.project.name,
    feedbackId: l.feedbackId,
    userId: l.userId,
    userName: l.userName,
    action: l.action,
    details: l.details,
    createdAt: l.createdAt.toISOString(),
  })));
}
