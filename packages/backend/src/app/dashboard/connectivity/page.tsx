import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { ConnectivityPortal } from './connectivity-portal';
import { InstallAssistant } from '../install-assistant';
import { PortalBreadcrumbs } from '../portal-breadcrumbs';

export default async function ConnectivityPage() {
  const session = await getSession();
  if (!session) redirect('/');

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    include: {
      project: {
        select: { id: true, name: true, apiKeyPublic: true },
      },
    },
    orderBy: { project: { createdAt: 'asc' } },
  });

  // Respect master project filter
  const cookieStore = await cookies();
  const cookieProjectId = cookieStore.get('tc_project')?.value || 'all';
  const allProjectIds = memberships.map((m) => m.project.id);
  const filteredIds = cookieProjectId === 'all'
    ? allProjectIds
    : allProjectIds.filter((id) => id === cookieProjectId);
  const projectIds = filteredIds.length > 0 ? filteredIds : allProjectIds;

  const filteredMemberships = memberships.filter((m) => projectIds.includes(m.project.id));

  const projects = filteredMemberships.map((m) => ({
    id: m.project.id,
    name: m.project.name,
  }));

  // Build assistant projects data
  const feedbackCounts = projectIds.length > 0
    ? await db.feedback.groupBy({
        by: ['projectId'],
        where: { projectId: { in: projectIds } },
        _count: { id: true },
      })
    : [];
  const countMap: Record<string, number> = {};
  for (const fc of feedbackCounts) {
    countMap[fc.projectId] = fc._count.id;
  }

  const assistantProjects = filteredMemberships.map((m) => ({
    id: m.project.id,
    name: m.project.name,
    apiKeyPublic: m.project.apiKeyPublic,
    hasFeedback: (countMap[m.project.id] || 0) > 0,
  }));

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://isotropicbackend-production.up.railway.app';

  return (
    <div>
      <PortalBreadcrumbs />
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          <span style={{ color: '#f05324' }}>Connectivity</span>{' '}
          <span style={{ color: '#73778c' }}>Portal</span>
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Manage all your integrations in one place.
        </p>
      </div>
      <InstallAssistant projects={assistantProjects} />
      <ConnectivityPortal projects={projects} appUrl={appUrl} />
    </div>
  );
}
