import { cookies } from 'next/headers';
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

  const allProjects = memberships.map((m) => m.project);
  const allProjectIds = allProjects.map((p) => p.id);

  // Read project filter from cookie (same as main dashboard)
  const cookieStore = await cookies();
  const cookieProjectId = cookieStore.get('tc_project')?.value || 'all';
  const filtered = cookieProjectId === 'all'
    ? allProjectIds
    : allProjectIds.filter((id) => id === cookieProjectId);
  const projectIds = filtered.length > 0 ? filtered : allProjectIds;
  const projects = allProjects.filter((p) => projectIds.includes(p.id));

  const [costEntries, costAlerts] = await Promise.all([
    db.costEntry.findMany({
      where: { projectId: { in: projectIds } },
      include: { project: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 500,
    }),
    db.costAlert.findMany({
      where: { projectId: { in: projectIds } },
      include: { project: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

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

  return (
    <InsightsDashboard
      projects={projects}
      costEntries={serializedCosts}
      costAlerts={serializedAlerts}
    />
  );
}
