import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

// POST — log a cost entry (or batch of entries)
// Auth: session cookie OR Bearer token (project apiKeySecret)
export async function POST(req: NextRequest) {
  let allowedIds: Set<string>;

  const authHeader = req.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    // API key auth — look up project by secret key
    const apiKey = authHeader.slice(7).trim();
    const project = await db.project.findUnique({ where: { apiKeySecret: apiKey }, select: { id: true } });
    if (!project) return NextResponse.json({ error: 'Invalid API key' }, { status: 401 });
    allowedIds = new Set([project.id]);
  } else {
    // Session auth
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const memberships = await db.projectMember.findMany({
      where: { userId: session.userId },
      select: { projectId: true },
    });
    allowedIds = new Set(memberships.map((m) => m.projectId));
  }

  const body = await req.json();
  const entries = Array.isArray(body) ? body : [body];

  // For API key auth, auto-fill projectId if not provided
  const autoProjectId = allowedIds.size === 1 ? [...allowedIds][0] : null;

  const validEntries = entries.filter((e) => {
    const pid = e.projectId || autoProjectId;
    if (!pid || !allowedIds.has(pid)) return false;
    e.projectId = pid; // ensure it's set
    if (!e.type || !['ai_inference', 'api', 'hosting'].includes(e.type)) return false;
    if (!e.provider?.trim()) return false;
    if (typeof e.cost !== 'number' || e.cost < 0) return false;
    return true;
  });

  if (validEntries.length === 0) {
    return NextResponse.json({ error: 'No valid entries' }, { status: 400 });
  }

  const created = await db.costEntry.createMany({
    data: validEntries.map((e) => ({
      projectId: e.projectId,
      type: e.type,
      provider: e.provider.trim(),
      endpoint: e.endpoint?.trim() || null,
      cost: e.cost,
      units: e.units ?? null,
      unitLabel: e.unitLabel?.trim() || null,
      metadata: e.metadata || null,
      createdAt: e.createdAt ? new Date(e.createdAt) : new Date(),
    })),
  });

  // Evaluate cost alerts for affected projects
  const affectedProjectIds = [...new Set(validEntries.map((e) => e.projectId))];
  for (const pid of affectedProjectIds) {
    const lastEntry = validEntries.filter((e) => e.projectId === pid).pop()!;
    await evaluateAlerts(pid, { provider: lastEntry.provider, cost: lastEntry.cost });
  }

  return NextResponse.json({ created: created.count });
}

// GET — fetch cost entries with optional filters
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    select: { projectId: true },
  });
  const projectIds = memberships.map((m) => m.projectId);

  const { searchParams } = req.nextUrl;
  const filterProject = searchParams.get('project');
  const filterType = searchParams.get('type');
  const filterProvider = searchParams.get('provider');
  const from = searchParams.get('from');
  const to = searchParams.get('to');

  const where: any = {
    projectId: { in: filterProject ? [filterProject].filter((id) => projectIds.includes(id)) : projectIds },
  };
  if (filterType) where.type = filterType;
  if (filterProvider) where.provider = filterProvider;
  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(from);
    if (to) where.createdAt.lte = new Date(to);
  }

  const [entries, aggregates, byProvider, byType] = await Promise.all([
    db.costEntry.findMany({
      where,
      include: { project: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 500,
    }),
    db.costEntry.aggregate({
      where,
      _sum: { cost: true },
      _count: true,
    }),
    db.costEntry.groupBy({
      by: ['provider'],
      where,
      _sum: { cost: true },
      _count: true,
      orderBy: { _sum: { cost: 'desc' } },
    }),
    db.costEntry.groupBy({
      by: ['type'],
      where,
      _sum: { cost: true },
      _count: true,
    }),
  ]);

  return NextResponse.json({
    entries: entries.map((e) => ({
      id: e.id,
      projectId: e.projectId,
      projectName: e.project.name,
      type: e.type,
      provider: e.provider,
      endpoint: e.endpoint,
      cost: e.cost,
      units: e.units,
      unitLabel: e.unitLabel,
      createdAt: e.createdAt.toISOString(),
    })),
    summary: {
      totalCost: aggregates._sum.cost || 0,
      totalEntries: aggregates._count,
      byProvider: byProvider.map((g) => ({
        provider: g.provider,
        cost: g._sum.cost || 0,
        count: g._count,
      })),
      byType: byType.map((g) => ({
        type: g.type,
        cost: g._sum.cost || 0,
        count: g._count,
      })),
    },
  });
}

async function evaluateAlerts(projectId: string, newEntry: { provider: string; cost: number }) {
  const alerts = await db.costAlert.findMany({
    where: { projectId, enabled: true },
  });

  if (alerts.length === 0) return;

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  for (const alert of alerts) {
    // Skip if already triggered within the last 30 days
    if (alert.lastTriggeredAt && alert.lastTriggeredAt > thirtyDaysAgo) continue;

    let currentSpend = 0;
    let message = '';

    if (alert.scope === 'entry') {
      if (newEntry.cost <= alert.threshold) continue;
      currentSpend = newEntry.cost;
      message = `Single cost entry of $${newEntry.cost.toFixed(2)} from ${newEntry.provider} exceeded $${alert.threshold.toFixed(2)} limit`;
    } else if (alert.scope === 'provider') {
      if (!alert.provider) continue;
      const result = await db.costEntry.aggregate({
        where: { projectId, provider: alert.provider, createdAt: { gte: thirtyDaysAgo } },
        _sum: { cost: true },
      });
      currentSpend = result._sum.cost || 0;
      if (currentSpend <= alert.threshold) continue;
      message = `${alert.provider} spend reached $${currentSpend.toFixed(2)} in the last 30 days, exceeding $${alert.threshold.toFixed(2)} limit`;
    } else if (alert.scope === 'project') {
      const result = await db.costEntry.aggregate({
        where: { projectId, createdAt: { gte: thirtyDaysAgo } },
        _sum: { cost: true },
      });
      currentSpend = result._sum.cost || 0;
      if (currentSpend <= alert.threshold) continue;
      message = `Total project spend reached $${currentSpend.toFixed(2)} in the last 30 days, exceeding $${alert.threshold.toFixed(2)} limit`;
    }

    // Threshold exceeded — create event and update alert
    await db.$transaction([
      db.costAlertEvent.create({
        data: {
          alertId: alert.id,
          projectId,
          currentSpend,
          threshold: alert.threshold,
          message,
        },
      }),
      db.costAlert.update({
        where: { id: alert.id },
        data: { lastTriggeredAt: new Date() },
      }),
    ]);
  }
}
