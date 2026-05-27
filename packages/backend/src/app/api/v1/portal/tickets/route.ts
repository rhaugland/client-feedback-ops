import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get('key');
  if (!key) {
    return NextResponse.json({ error: 'Missing key' }, { status: 400 });
  }

  const project = await db.project.findUnique({
    where: { apiKeyPublic: key },
    select: { id: true },
  });

  if (!project) {
    return NextResponse.json({ error: 'Invalid key' }, { status: 404 });
  }

  const items = await db.feedback.findMany({
    where: {
      projectId: project.id,
      stage: { not: null },
      OR: [{ status: null }, { status: { notIn: ['delete'] } }],
    },
    select: {
      id: true,
      ticketName: true,
      responses: true,
      stage: true,
      replyToken: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  let position = 0;
  const tickets = items.map((item) => {
    const responses = item.responses as { primary?: string } | null;
    const preview = (responses?.primary || '').slice(0, 80);
    const isInQueue = item.stage !== 'completed';
    if (isInQueue) position++;

    return {
      id: item.id,
      ticketName: item.ticketName || (responses?.primary || '').slice(0, 50),
      preview,
      stage: item.stage!,
      position: isInQueue ? position : 0,
      replyToken: item.replyToken,
      createdAt: item.createdAt.toISOString(),
    };
  });

  return NextResponse.json({
    tickets,
    total: tickets.filter((t) => t.stage !== 'completed').length,
  });
}
