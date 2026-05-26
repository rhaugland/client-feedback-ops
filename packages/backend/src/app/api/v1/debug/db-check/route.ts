import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const [projectCount, feedbackCount, projects, recentFeedback] = await Promise.all([
    db.project.count(),
    db.feedback.count(),
    db.project.findMany({
      select: {
        id: true,
        name: true,
        apiKeyPublic: true,
        _count: { select: { feedback: true } },
      },
      orderBy: { createdAt: 'asc' },
    }),
    db.feedback.findMany({
      select: {
        id: true,
        projectId: true,
        stage: true,
        status: true,
        type: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
  ]);

  return NextResponse.json({
    projectCount,
    feedbackCount,
    projects: projects.map((p) => ({
      id: p.id,
      name: p.name,
      apiKeyPublic: p.apiKeyPublic,
      feedbackCount: p._count.feedback,
    })),
    recentFeedback,
    dbUrl: process.env.DATABASE_URL?.replace(/\/\/.*@/, '//***@').slice(0, 60) + '...',
  });
}
