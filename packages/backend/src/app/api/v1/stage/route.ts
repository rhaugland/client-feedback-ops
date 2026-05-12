import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { feedbackId, stage, floatDays } = await req.json();
  if (!feedbackId || !stage || !['keep', 'float', 'kill'].includes(stage)) {
    return NextResponse.json({ error: 'feedbackId and valid stage required' }, { status: 400 });
  }

  // Verify user has access
  const feedback = await db.feedback.findUnique({ where: { id: feedbackId }, select: { projectId: true } });
  if (!feedback) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const membership = await db.projectMember.findUnique({ where: { projectId_userId: { projectId: feedback.projectId, userId: session.userId } } });
  if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

  const data: any = { stage };

  if (stage === 'float') {
    const days = parseInt(floatDays) || 7;
    data.floatUntil = new Date(Date.now() + days * 86400000);
  } else if (stage === 'kill') {
    data.status = 'delete';
    data.deletedAt = new Date();
  } else {
    data.floatUntil = null;
  }

  const updated = await db.feedback.update({ where: { id: feedbackId }, data });
  return NextResponse.json({ stage: updated.stage, floatUntil: updated.floatUntil });
}
