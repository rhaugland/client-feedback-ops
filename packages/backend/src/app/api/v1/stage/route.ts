import { NextRequest, NextResponse } from 'next/server';
import { getSessionOrApiKey } from '@/lib/auth';
import { db } from '@/lib/db';
import { notifyStageChange } from '@/lib/email';

export async function POST(req: NextRequest) {
  const session = await getSessionOrApiKey(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { feedbackId, stage, assigneeId } = await req.json();
  const validStages = ['pondering', 'working', 'completed'];
  if (!feedbackId || !stage || !validStages.includes(stage)) {
    return NextResponse.json({ error: 'feedbackId and valid stage required' }, { status: 400 });
  }

  const data: any = { stage };
  if (stage === 'completed') {
    data.completedStageAt = new Date();
  } else {
    data.completedStageAt = null;
  }

  // If assigneeId provided, assign to that user; otherwise set owner to claiming user if not already set
  if (assigneeId) {
    data.owner = assigneeId;
  } else {
    const existing = await db.feedback.findUnique({ where: { id: feedbackId }, select: { owner: true } });
    if (!existing?.owner) {
      data.owner = session.userId;
    }
  }

  const feedback = await db.feedback.findUnique({
    where: { id: feedbackId },
    select: { projectId: true, stage: true, type: true, responses: true, replyToken: true },
  });
  if (!feedback) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId: feedback.projectId, userId: session.userId } },
  });
  if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

  const updated = await db.feedback.update({ where: { id: feedbackId }, data });

  // Log activity
  const user = await db.user.findUnique({ where: { id: session.userId }, select: { email: true, name: true } });
  const userName = user?.name || user?.email || 'Unknown';
  const preview = ((feedback.responses as any)?.primary || '').slice(0, 80);
  const fromStage = feedback.stage;
  const isClaim = !fromStage && stage === 'working';
  const isAssign = !!assigneeId && assigneeId !== session.userId;

  let assigneeName = userName;
  if (isAssign) {
    const assigneeUser = await db.user.findUnique({ where: { id: assigneeId }, select: { email: true, name: true } });
    assigneeName = assigneeUser?.name || assigneeUser?.email || 'Unknown';
  }

  await db.activityLog.create({
    data: {
      projectId: feedback.projectId,
      feedbackId,
      userId: session.userId,
      userName,
      action: isAssign ? 'assigned' : isClaim ? 'claimed' : 'stage_changed',
      details: {
        fromStage: fromStage || 'inbox',
        toStage: stage,
        itemType: feedback.type,
        itemPreview: preview,
        ...(isAssign ? { assignedTo: assigneeName, assignedToId: assigneeId } : {}),
      },
    },
  });

  // Notify watchers (fire-and-forget)
  const watchers = db.subscription.findMany({
    where: { feedbackId, watching: true },
    select: { email: true, name: true },
  });
  const project = await db.project.findUnique({
    where: { id: feedback.projectId },
    select: { name: true, apiKeyPublic: true },
  });
  watchers.then(async (subs) => {
    if (subs.length === 0 || !project) return;
    const portalUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'https://isotropicbackend-production.up.railway.app'}/my/${project.apiKeyPublic}`;
    await notifyStageChange(subs, preview, fromStage || 'inbox', stage, project.name, portalUrl, feedback.replyToken);
  }).catch(() => {});

  return NextResponse.json({ stage: updated.stage });
}
