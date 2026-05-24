import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { InsightsDashboard } from './insights-dashboard';

export default async function InsightsPage() {
  const session = await getSession();
  if (!session) redirect('/');

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    include: { project: { select: { id: true, name: true } } },
    orderBy: { project: { createdAt: 'asc' } },
  });

  const isAdmin = memberships.some((m) => m.role === 'owner' || m.role === 'admin');
  const projects = memberships.map((m) => m.project);
  const projectIds = projects.map((p) => p.id);

  // Load costs + activity data in parallel
  const [
    costEntries, byProvider, byType, byProject,
    costAlerts,
    activityLogs, allMembers, boardItems,
  ] = await Promise.all([
    db.costEntry.findMany({
      where: { projectId: { in: projectIds } },
      include: { project: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 500,
    }),
    db.costEntry.groupBy({
      by: ['provider'],
      where: { projectId: { in: projectIds } },
      _sum: { cost: true },
      _count: true,
      orderBy: { _sum: { cost: 'desc' } },
    }),
    db.costEntry.groupBy({
      by: ['type'],
      where: { projectId: { in: projectIds } },
      _sum: { cost: true },
      _count: true,
    }),
    db.costEntry.groupBy({
      by: ['projectId'],
      where: { projectId: { in: projectIds } },
      _sum: { cost: true },
      _count: true,
    }),
    db.costAlert.findMany({
      where: { projectId: { in: projectIds } },
      include: { project: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    db.activityLog.findMany({
      where: { projectId: { in: projectIds } },
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { project: { select: { name: true } } },
    }),
    db.projectMember.findMany({
      where: { projectId: { in: projectIds } },
      include: { user: { select: { id: true, email: true, name: true } } },
    }),
    db.feedback.findMany({
      where: {
        projectId: { in: projectIds },
        stage: { in: ['pondering', 'working', 'completed'] },
      },
      include: { project: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 500,
    }),
  ]);

  // Serialize costs
  const totalCost = costEntries.reduce((s, e) => s + e.cost, 0);
  const serializedCosts = costEntries.map((e) => ({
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
  }));

  const costSummary = {
    totalCost,
    totalEntries: costEntries.length,
    byProvider: byProvider.map((g) => ({ provider: g.provider, cost: g._sum.cost || 0, count: g._count })),
    byType: byType.map((g) => ({ type: g.type, cost: g._sum.cost || 0, count: g._count })),
    byProject: byProject.map((g) => ({
      projectId: g.projectId,
      projectName: projects.find((p) => p.id === g.projectId)?.name || '',
      cost: g._sum.cost || 0,
      count: g._count,
    })),
  };

  const serializedAlerts = costAlerts.map((a) => ({
    id: a.id,
    projectId: a.projectId,
    projectName: a.project.name,
    name: a.name,
    scope: a.scope,
    provider: a.provider,
    threshold: a.threshold,
    enabled: a.enabled,
    lastTriggeredAt: a.lastTriggeredAt?.toISOString() || null,
  }));

  // Serialize activity
  const serializedActivity = activityLogs.map((l) => ({
    id: l.id,
    projectId: l.projectId,
    projectName: l.project.name,
    feedbackId: l.feedbackId,
    userId: l.userId,
    userName: l.userName,
    action: l.action,
    details: l.details as any,
    createdAt: l.createdAt.toISOString(),
  }));

  const seenIds = new Set<string>();
  const users = allMembers
    .filter((m) => { if (seenIds.has(m.userId)) return false; seenIds.add(m.userId); return true; })
    .map((m) => ({ id: m.user.id, name: m.user.name || m.user.email }));

  const serializedBoard = boardItems.map((item) => ({
    id: item.id,
    projectId: item.project.id,
    projectName: item.project.name,
    type: item.type,
    category: item.category,
    supportCategory: item.supportCategory,
    responses: item.responses as { primary: string },
    votes: item.votes,
    owner: item.owner,
    stage: item.stage!,
    createdAt: item.createdAt.toISOString(),
  }));

  return (
    <InsightsDashboard
      projects={projects}
      costEntries={serializedCosts}
      costSummary={costSummary}
      costAlerts={serializedAlerts}
      activityItems={serializedActivity}
      activityUsers={users}
      boardItems={serializedBoard}
      isAdmin={isAdmin}
    />
  );
}
