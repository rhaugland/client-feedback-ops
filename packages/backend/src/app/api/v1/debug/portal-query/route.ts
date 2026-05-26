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

  // Alternative queries to isolate the problem
  const stageOnly = await db.feedback.findMany({
    where: { projectId: project.id, stage: { not: null } },
    select: { id: true, stage: true, status: true },
  });

  const statusOnly = await db.feedback.findMany({
    where: { projectId: project.id, NOT: { status: 'delete' } },
    select: { id: true, stage: true, status: true },
  });

  const altStatus = await db.feedback.findMany({
    where: {
      projectId: project.id,
      stage: { not: null },
      status: { not: 'delete' },
    },
    select: { id: true, stage: true, status: true },
  });

  return NextResponse.json({
    project,
    allFeedbackCount: allFeedback.length,
    allFeedback,
    ticketQueryCount: ticketQuery.length,
    ticketQuery,
    stageOnlyCount: stageOnly.length,
    stageOnly,
    statusOnlyCount: statusOnly.length,
    altStatusCount: altStatus.length,
    altStatus,
  });
}
