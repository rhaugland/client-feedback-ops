import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { feedbackId, taskId, stage } = await req.json();
  const validStages = ['pondering', 'asking', 'working', 'completed'];
  if ((!feedbackId && !taskId) || !stage || !validStages.includes(stage)) {
    return NextResponse.json({ error: 'feedbackId or taskId and valid stage required' }, { status: 400 });
  }

  const data: any = { stage };
  if (stage === 'completed') {
    data.completedStageAt = new Date();
  } else {
    data.completedStageAt = null;
  }

  if (taskId) {
    const task = await db.task.findUnique({ where: { id: taskId }, select: { projectId: true } });
    if (!task) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const membership = await db.projectMember.findUnique({ where: { projectId_userId: { projectId: task.projectId, userId: session.userId } } });
    if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

    const updated = await db.task.update({ where: { id: taskId }, data });
    return NextResponse.json({ stage: updated.stage });
  }

  const feedback = await db.feedback.findUnique({ where: { id: feedbackId }, select: { projectId: true } });
  if (!feedback) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const membership = await db.projectMember.findUnique({ where: { projectId_userId: { projectId: feedback.projectId, userId: session.userId } } });
  if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

  const updated = await db.feedback.update({ where: { id: feedbackId }, data });
  return NextResponse.json({ stage: updated.stage });
}
