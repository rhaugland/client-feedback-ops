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
  const unread = { readAt: null };
  const [feedbackCount, supportCount, fanmailCount, ponderingCount, workingCount, completedCount, dismissedCount, alertCount] = await Promise.all([
    db.feedback.count({ where: { projectId: { in: projectIds }, type: 'feedback', ...notDeletedOrShipped, ...unread } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, type: 'support', ...notDeletedOrShipped, ...unread } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, type: 'fanmail', ...notDeletedOrShipped, ...unread } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, stage: 'pondering' } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, stage: 'working' } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, stage: 'completed', completedStageAt: { gt: new Date(Date.now() - 72 * 60 * 60 * 1000) } } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, status: 'delete' } }),
    db.costAlertEvent.count({ where: { projectId: { in: projectIds }, readAt: null } }),
  ]);

  return NextResponse.json({
    inbox: feedbackCount + supportCount + fanmailCount + alertCount,
    pondering: ponderingCount,
    working: workingCount,
    completed: completedCount,
    dismissed: dismissedCount,
  });
}
