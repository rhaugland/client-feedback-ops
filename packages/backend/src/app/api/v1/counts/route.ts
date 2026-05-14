import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    select: { projectId: true },
  });
  const projectIds = memberships.map((m) => m.projectId);

  const notDeletedOrShipped = { OR: [{ status: null }, { status: { notIn: ['delete', 'shipped'] } }] };
  const [feedbackCount, supportCount, ponderingCount, askingCount, workingCount, completedCount, alertCount] = await Promise.all([
    db.feedback.count({ where: { projectId: { in: projectIds }, type: 'feedback', ...notDeletedOrShipped } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, type: 'support', ...notDeletedOrShipped } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, stage: 'pondering' } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, stage: 'asking' } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, stage: 'working' } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, stage: 'completed', completedStageAt: { gt: new Date(Date.now() - 72 * 60 * 60 * 1000) } } }),
    db.costAlertEvent.count({ where: { projectId: { in: projectIds }, readAt: null } }),
  ]);

  return NextResponse.json({
    inbox: feedbackCount + supportCount + alertCount,
    pondering: ponderingCount,
    asking: askingCount,
    working: workingCount,
    completed: completedCount,
  });
}
