import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { projectId, title, description, assigneeId } = await req.json();
  if (!projectId || !title?.trim() || !assigneeId) {
    return NextResponse.json({ error: 'projectId, title, and assigneeId required' }, { status: 400 });
  }

  // Verify creator has access to project
  const membership = await db.projectMember.findUnique({ where: { projectId_userId: { projectId, userId: session.userId } } });
  if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

  // Verify assignee is a member
  const assigneeMember = await db.projectMember.findUnique({ where: { projectId_userId: { projectId, userId: assigneeId } } });
  if (!assigneeMember) return NextResponse.json({ error: 'Assignee not a member' }, { status: 400 });

  const task = await db.task.create({
    data: {
      projectId,
      title: title.trim(),
      description: description?.trim() || null,
      createdById: session.userId,
      assigneeId,
    },
    include: { createdBy: { select: { name: true, email: true } }, assignee: { select: { name: true, email: true } }, project: { select: { name: true } } },
  });

  return NextResponse.json(task);
}

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const tasks = await db.task.findMany({
    where: { assigneeId: session.userId },
    include: { createdBy: { select: { name: true, email: true } }, project: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  return NextResponse.json(tasks);
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { taskId, status } = await req.json();
  if (!taskId || !status || !['assigned', 'in_progress', 'done'].includes(status)) {
    return NextResponse.json({ error: 'taskId and valid status (assigned, in_progress, done) required' }, { status: 400 });
  }

  const task = await db.task.findUnique({ where: { id: taskId } });
  if (!task || (task.assigneeId !== session.userId && task.createdById !== session.userId)) {
    return NextResponse.json({ error: 'Not found or no access' }, { status: 404 });
  }

  const data: any = { status };
  if (status === 'done') {
    data.completedAt = new Date();
  } else {
    data.completedAt = null;
  }
  const updated = await db.task.update({ where: { id: taskId }, data });
  return NextResponse.json(updated);
}
