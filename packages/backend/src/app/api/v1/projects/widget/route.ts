import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { getSelectedProject } from '@/lib/project';

const VALID_SHAPES = ['pill', 'coin', 'square'] as const;

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();

  // Use explicit projectId if provided, otherwise fall back to cookie-based selection
  let membership;
  if (body.projectId) {
    membership = await db.projectMember.findUnique({
      where: { projectId_userId: { projectId: body.projectId, userId: session.userId } },
    });
  } else {
    membership = await getSelectedProject(session.userId);
  }
  if (!membership) return NextResponse.json({ error: 'No project' }, { status: 404 });
  const data: Record<string, any> = {};

  if (body.widgetShape !== undefined) {
    if (!VALID_SHAPES.includes(body.widgetShape)) {
      return NextResponse.json({ error: 'Invalid shape' }, { status: 400 });
    }
    data.widgetShape = body.widgetShape;
  }

  if (body.widgetColors !== undefined) {
    const { accent, bg, text } = body.widgetColors;
    if (typeof accent !== 'string' || typeof bg !== 'string' || typeof text !== 'string') {
      return NextResponse.json({ error: 'Invalid colors' }, { status: 400 });
    }
    data.widgetColors = { accent, bg, text };
  }

  if (body.widgetModes !== undefined) {
    const { feedback, support, onboarding, client } = body.widgetModes;
    if (typeof feedback !== 'boolean' || typeof support !== 'boolean') {
      return NextResponse.json({ error: 'Invalid modes' }, { status: 400 });
    }
    if (!feedback && !support && !onboarding) {
      return NextResponse.json({ error: 'At least one mode must be enabled' }, { status: 400 });
    }
    data.widgetModes = { feedback, support, onboarding: onboarding ?? false, client: client ?? false };
  }

  if (body.monitorEnabled !== undefined) {
    if (typeof body.monitorEnabled !== 'boolean') {
      return NextResponse.json({ error: 'Invalid monitorEnabled' }, { status: 400 });
    }
    data.monitorEnabled = body.monitorEnabled;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  }

  const updated = await db.project.update({
    where: { id: membership.projectId },
    data,
    select: { widgetShape: true, widgetColors: true, widgetModes: true, monitorEnabled: true },
  });

  return NextResponse.json(updated);
}
