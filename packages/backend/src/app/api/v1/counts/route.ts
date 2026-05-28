import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    select: { projectId: true },
  });
  const allProjectIds = memberships.map((m) => m.projectId);

  const cookieStore = await cookies();
  const cookieProjectId = cookieStore.get('tc_project')?.value || 'all';
  const projectIds = cookieProjectId === 'all'
    ? allProjectIds
    : allProjectIds.filter((id) => id === cookieProjectId);

  if (projectIds.length === 0) return NextResponse.json({ inbox: 0, pondering: 0, working: 0, completed: 0, dismissed: 0 });

  const notDeletedOrShipped = { OR: [{ status: null }, { status: { notIn: ['delete', 'shipped'] } }] };
  const unread = { readAt: null };
  const [feedbackCount, supportCount, fanmailCount, ponderingCount, workingCount, completedCount, dismissedCount, alertCount] = await Promise.all([
    db.feedback.count({ where: { projectId: { in: projectIds }, type: 'feedback', stage: null, ...notDeletedOrShipped, ...unread } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, type: 'support', stage: null, ...notDeletedOrShipped, ...unread } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, type: 'fanmail', stage: null, ...notDeletedOrShipped, ...unread } }),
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
