import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { getSelectedProject } from '@/lib/project';

// GET — fetch stages for the widget (public, by API key)
export async function GET(req: Request) {
  const url = new URL(req.url);
  const apiKey = url.searchParams.get('key');
  const sessionId = url.searchParams.get('session');

  if (!apiKey) {
    return NextResponse.json({ error: 'Missing key' }, { status: 400 });
  }

  const project = await db.project.findUnique({
    where: { apiKeyPublic: apiKey },
    select: { id: true, widgetModes: true },
  });
  if (!project) {
    return NextResponse.json({ error: 'Invalid key' }, { status: 401 });
  }

  const modes = project.widgetModes as any;
  if (!modes?.onboarding) {
    return NextResponse.json({ stages: [], completed: [] });
  }

  const stages = await db.onboardingStage.findMany({
    where: { projectId: project.id },
    orderBy: { order: 'asc' },
    select: { id: true, order: true, type: true, question: true, options: true, triggerDay: true },
  });

  // If sessionId provided, return which stages are completed
  let completed: string[] = [];
  if (sessionId) {
    const responses = await db.onboardingResponse.findMany({
      where: { projectId: project.id, sessionId },
      select: { stageId: true },
    });
    completed = responses.map((r) => r.stageId);
  }

  return NextResponse.json({ stages, completed });
}

// POST — submit a response (public, by API key)
export async function POST(req: Request) {
  const body = await req.json();
  const { key, sessionId, stageId, answer } = body;

  if (!key || !sessionId || !stageId || answer === undefined) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  }

  const project = await db.project.findUnique({
    where: { apiKeyPublic: key },
    select: { id: true },
  });
  if (!project) {
    return NextResponse.json({ error: 'Invalid key' }, { status: 401 });
  }

  // Upsert — idempotent per session+stage
  await db.onboardingResponse.upsert({
    where: { sessionId_stageId: { sessionId, stageId } },
    create: { projectId: project.id, sessionId, stageId, answer },
    update: { answer },
  });

  return NextResponse.json({ ok: true });
}

// PUT — manage stages (authenticated, dashboard)
export async function PUT(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const membership = await getSelectedProject(session.userId);
  if (!membership) return NextResponse.json({ error: 'No project' }, { status: 404 });

  const body = await req.json();
  const { stages } = body as { stages: { type: string; question: string; options: string[]; triggerDay: number }[] };

  if (!Array.isArray(stages)) {
    return NextResponse.json({ error: 'stages must be an array' }, { status: 400 });
  }

  // Delete existing stages and recreate (simple approach for small lists)
  await db.onboardingStage.deleteMany({ where: { projectId: membership.projectId } });

  const created = await Promise.all(
    stages.map((s, i) =>
      db.onboardingStage.create({
        data: {
          projectId: membership.projectId,
          order: i,
          type: s.type,
          question: s.question,
          options: s.options || [],
          triggerDay: s.triggerDay || 0,
        },
      }),
    ),
  );

  return NextResponse.json({ stages: created });
}
