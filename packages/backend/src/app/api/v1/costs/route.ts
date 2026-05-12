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
