import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { InstallAssistant } from '../install-assistant';
import { WidgetsTabContent } from '../widgets-tab-content';

export default async function WidgetsPage({ searchParams }: { searchParams: { project?: string; view?: string } }) {
  const params = await searchParams;
  const session = await getSession();
  if (!session) return null;

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    include: { project: true },
    orderBy: { project: { createdAt: 'asc' } },
  });

  if (memberships.length === 0) {
    return (
      <div>
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            Install Widgets
          </h1>
        </div>
        <div className="card p-12 text-center">
          <div className="text-5xl mb-4">{'\u{1F4E6}'}</div>
          <h2 className="text-xl font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            No projects yet
          </h2>
          <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
            Create a project to start adding the Isotropic widget to your apps.
          </p>
        </div>
      </div>
    );
  }

  // Check which projects have received at least one feedback (widget is "active")
  const projectIds = memberships.map((m) => m.projectId);
  const feedbackCounts = await db.feedback.groupBy({
    by: ['projectId'],
    where: { projectId: { in: projectIds } },
    _count: { id: true },
  });
  const countMap: Record<string, number> = {};
  for (const fc of feedbackCounts) {
    countMap[fc.projectId] = fc._count.id;
  }

  const selectedProjectId = params.project || null;
  const selectedProject = selectedProjectId
    ? memberships.find((m) => m.project.id === selectedProjectId)?.project
    : null;

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://isotropicbackend-production.up.railway.app';

  // Serialize project data for client component
  const serializedProjects = memberships.map((m) => ({
    id: m.project.id,
    name: m.project.name,
    apiKeyPublic: m.project.apiKeyPublic,
    apiKeySecret: m.project.apiKeySecret,
    widgetShape: (m.project.widgetShape as string) || 'pill',
    widgetColors: (m.project.widgetColors as { accent: string; bg: string; text: string }) || { accent: 'var(--accent)', bg: '#ffffff', text: '#1a1a1a' },
    widgetModes: (() => {
      const raw = (m.project.widgetModes as { feedback?: boolean; support?: boolean; fanmail?: boolean; client?: boolean }) || {};
      return { feedback: raw.feedback !== false, support: raw.support !== false, fanmail: raw.fanmail !== false, client: raw.client === true };
    })(),
    feedbackCount: countMap[m.project.id] || 0,
  }));

  const assistantProjects = serializedProjects.map((p) => ({
    id: p.id,
    name: p.name,
    apiKeyPublic: p.apiKeyPublic,
    hasFeedback: p.feedbackCount > 0,
  }));

  return (
    <div>
      <InstallAssistant projects={assistantProjects} />
      <WidgetsTabContent
        projects={serializedProjects}
        selectedProjectId={selectedProjectId}
        appUrl={appUrl}
        initialView={params.view === 'costs' ? 'costs' : 'widgets'}
      />
    </div>
  );
}
