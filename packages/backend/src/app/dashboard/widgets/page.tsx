import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { WidgetContent } from '../widget-content';

export default async function WidgetsPage({ searchParams }: { searchParams: { project?: string } }) {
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
            Widgets
          </h1>
        </div>
        <div className="card p-12 text-center">
          <div className="text-5xl mb-4">{'\u{1F4E6}'}</div>
          <h2 className="text-xl font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            No projects yet
          </h2>
          <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
            Create a project to start adding the Two Cents widget to your apps.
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

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://two-cents-xi.vercel.app';

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Widgets
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Add the Two Cents widget to any of your projects. Click a project to set up or customize its widget.
        </p>
      </div>

      {/* Project cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        {memberships.map((m) => {
          const project = m.project;
          const count = countMap[project.id] || 0;
          const isActive = count > 0;
          const isSelected = selectedProjectId === project.id;
          const colors = (project.widgetColors as { accent: string; bg: string; text: string }) || { accent: '#1A7F6D', bg: '#ffffff', text: '#1a1a1a' };

          return (
            <a
              key={project.id}
              href={isSelected ? '/dashboard/widgets' : `/dashboard/widgets?project=${project.id}`}
              className="card p-5 no-underline transition-all hover:shadow-md"
              style={{
                border: isSelected ? '2px solid var(--accent)' : '2px solid transparent',
                background: isSelected ? 'var(--accent-light)' : undefined,
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>
                  {project.name}
                </h3>
                <span
                  className="text-xs font-medium px-2.5 py-1 rounded-full"
                  style={{
                    background: isActive ? '#DCFCE7' : '#FEF3C7',
                    color: isActive ? '#166534' : '#92400E',
                  }}
                >
                  {isActive ? 'Active' : 'Not installed'}
                </span>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ background: colors.accent }}
                  />
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {(project.widgetShape as string) || 'pill'}
                  </span>
                </div>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {count} {count === 1 ? 'response' : 'responses'}
                </span>
              </div>
            </a>
          );
        })}
      </div>

      {/* Selected project widget setup */}
      {selectedProject && (
        <>
          <div style={{ height: 1, background: 'var(--border)', margin: '0 0 32px 0' }} />
          <WidgetContent
            project={{
              name: selectedProject.name,
              apiKeyPublic: selectedProject.apiKeyPublic,
              apiKeySecret: selectedProject.apiKeySecret,
              widgetShape: (selectedProject.widgetShape as string) || 'pill',
              widgetColors: (selectedProject.widgetColors as { accent: string; bg: string; text: string }) || { accent: '#1A7F6D', bg: '#ffffff', text: '#1a1a1a' },
              widgetModes: (() => {
                const raw = (selectedProject.widgetModes as { feedback?: boolean; support?: boolean; client?: boolean }) || {};
                return { feedback: raw.feedback !== false, support: raw.support !== false, client: raw.client === true };
              })(),
            }}
            appUrl={appUrl}
          />
        </>
      )}
    </div>
  );
}
