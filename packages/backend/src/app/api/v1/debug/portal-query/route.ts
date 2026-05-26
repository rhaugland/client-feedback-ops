import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get('key');
  if (!key) return NextResponse.json({ error: 'provide ?key=...' });

  const project = await db.project.findUnique({
    where: { apiKeyPublic: key },
    select: { id: true, name: true, apiKeyPublic: true },
  });

  if (!project) return NextResponse.json({ error: 'project not found', key });

  const allFeedback = await db.feedback.findMany({
    where: { projectId: project.id },
    select: { id: true, stage: true, status: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });

  const ticketQuery = await db.feedback.findMany({
    where: {
      projectId: project.id,
      stage: { not: null },
      NOT: { status: 'delete' },
    },
    select: { id: true, stage: true, status: true, createdAt: true },
  });

  return NextResponse.json({
    project,
    allFeedbackCount: allFeedback.length,
    allFeedback,
    ticketQueryCount: ticketQuery.length,
    ticketQuery,
  });
}
