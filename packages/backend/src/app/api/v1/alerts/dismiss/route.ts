import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { eventId } = await req.json();
  if (!eventId) return NextResponse.json({ error: 'eventId required' }, { status: 400 });

  const event = await db.costAlertEvent.findUnique({
    where: { id: eventId },
    select: { projectId: true },
  });
  if (!event) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId: event.projectId, userId: session.userId } },
  });
  if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

  await db.costAlertEvent.update({
    where: { id: eventId },
    data: { readAt: new Date() },
  });

  // Log activity
  const user = await db.user.findUnique({ where: { id: session.userId }, select: { email: true, name: true } });
  const userName = user?.name || user?.email || 'Unknown';
  const alertEvent = await db.costAlertEvent.findUnique({ where: { id: eventId }, select: { message: true } });

  await db.activityLog.create({
    data: {
      projectId: event.projectId,
      userId: session.userId,
      userName,
      action: 'dismissed',
      details: {
        itemType: 'alert',
        itemPreview: alertEvent?.message?.slice(0, 80) || '',
      },
    },
  });

  return NextResponse.json({ ok: true });
}
