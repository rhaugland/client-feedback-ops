import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

// GET — list alerts for user's projects
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    select: { projectId: true },
  });
  const projectIds = memberships.map((m) => m.projectId);

  const alerts = await db.costAlert.findMany({
    where: { projectId: { in: projectIds } },
    include: { project: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(alerts.map((a) => ({
    id: a.id,
    projectId: a.projectId,
    projectName: a.project.name,
    name: a.name,
    scope: a.scope,
    provider: a.provider,
    threshold: a.threshold,
    enabled: a.enabled,
    lastTriggeredAt: a.lastTriggeredAt?.toISOString() || null,
    createdAt: a.createdAt.toISOString(),
  })));
}

// POST — create a new alert
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { projectId, name, scope, provider, threshold } = await req.json();

  if (!projectId || !name?.trim() || !scope || typeof threshold !== 'number' || threshold <= 0) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  const validScopes = ['provider', 'project', 'entry'];
  if (!validScopes.includes(scope)) {
    return NextResponse.json({ error: 'Invalid scope' }, { status: 400 });
  }

  if (scope === 'provider' && !provider?.trim()) {
    return NextResponse.json({ error: 'Provider required for provider scope' }, { status: 400 });
  }

  // Verify membership
  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: session.userId } },
  });
  if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

  const alert = await db.costAlert.create({
    data: {
      projectId,
      name: name.trim(),
      scope,
      provider: scope === 'provider' ? provider.trim() : null,
      threshold,
    },
  });

  return NextResponse.json(alert);
}

// PATCH — update alert (toggle enabled, edit threshold)
export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id, enabled, threshold, name } = await req.json();
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const alert = await db.costAlert.findUnique({ where: { id }, select: { projectId: true } });
  if (!alert) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId: alert.projectId, userId: session.userId } },
  });
  if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

  const data: any = {};
  if (typeof enabled === 'boolean') data.enabled = enabled;
  if (typeof threshold === 'number' && threshold > 0) data.threshold = threshold;
  if (name?.trim()) data.name = name.trim();

  const updated = await db.costAlert.update({ where: { id }, data });
  return NextResponse.json(updated);
}

// DELETE — remove an alert
export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await req.json();
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const alert = await db.costAlert.findUnique({ where: { id }, select: { projectId: true } });
  if (!alert) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId: alert.projectId, userId: session.userId } },
  });
  if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

  // Delete events first, then the alert
  await db.costAlertEvent.deleteMany({ where: { alertId: id } });
  await db.costAlert.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}
