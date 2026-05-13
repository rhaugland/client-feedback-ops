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

  return NextResponse.json({ ok: true });
}
