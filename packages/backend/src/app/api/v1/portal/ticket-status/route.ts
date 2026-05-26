import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

const STAGE_LABELS: Record<string, string> = {
  pondering: "We're thinking about this",
  asking: 'We have a question about this',
  working: "We're working on this right now",
  completed: 'This is done!',
};

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token');
  if (!token || token.length > 100) {
    return NextResponse.json({ error: 'Missing or invalid token' }, { status: 400 });
  }

  const feedback = await db.feedback.findUnique({
    where: { replyToken: token },
    select: {
      id: true,
      projectId: true,
      stage: true,
      responses: true,
      ticketName: true,
    },
  });

  if (!feedback) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const responses = feedback.responses as { primary?: string; changelog?: string } | null;
  const message = (responses?.primary || '').slice(0, 100);
  const changelogResponse = responses?.changelog || null;

  // Not yet staged — received but not reviewed
  if (!feedback.stage) {
    return NextResponse.json({
      message,
      ticketName: feedback.ticketName || null,
      position: 0,
      total: 0,
      stage: 'received',
      stageLabel: "We've received this and will review it soon",
      changelogResponse: null,
    });
  }

  const stage = feedback.stage;
  const stageLabel = STAGE_LABELS[stage] || STAGE_LABELS.pondering;

  // If completed, not in queue
  if (stage === 'completed') {
    return NextResponse.json({
      message,
      ticketName: feedback.ticketName || null,
      position: 0,
      total: 0,
      stage,
      stageLabel,
      changelogResponse,
    });
  }

  // Count non-completed items for this project, ordered by createdAt
  const queueItems = await db.feedback.findMany({
    where: {
      projectId: feedback.projectId,
      stage: { notIn: ['completed'] },
      NOT: { stage: null },
    },
    select: { id: true },
    orderBy: { createdAt: 'asc' },
  });

  const total = queueItems.length;
  const position = queueItems.findIndex((item) => item.id === feedback.id) + 1;

  return NextResponse.json({
    message,
    ticketName: feedback.ticketName || null,
    position,
    total,
    stage,
    stageLabel,
    changelogResponse,
  });
}
