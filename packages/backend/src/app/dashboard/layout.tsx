import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import Script from 'next/script';
import { Suspense } from 'react';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { BrandLogoWrapper } from './brand-logo-wrapper';
import { LogoutButton } from './logout-button';
import { Sidebar } from './sidebar';
import { SentimentIndicator } from './sentiment-indicator';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/');

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    include: { project: true },
    orderBy: { project: { createdAt: 'asc' } },
  });

  const projects = memberships.map((m) => m.project);
  const cookieStore = await cookies();
  const selectedProjectId = cookieStore.get('tc_project')?.value || projects[0]?.id || '';
  const selectedProject = projects.find((p) => p.id === selectedProjectId) || projects[0];

  const logoUrl = selectedProject?.logoUrl || null;
  const brandColors = (selectedProject?.brandColors as { primary: string; secondary: string; bg?: string; text?: string } | null) || null;

  const brandStyle = brandColors ? {
    '--accent': brandColors.primary,
    '--accent-light': brandColors.primary + '12',
  } as React.CSSProperties : {};

  // Get widget modes for sidebar visibility
  const modes = (selectedProject?.widgetModes as { feedback?: boolean; support?: boolean; client?: boolean }) || {};

  // Get inbox counts for sidebar badge
  const projectIds = projects.map((p) => p.id);
  const notDeletedOrShipped = { OR: [{ status: null }, { status: { notIn: ['delete', 'shipped'] } }] };
  const [feedbackCount, supportCount, ponderingCount, askingCount, workingCount, completedCount, taskCount] = await Promise.all([
    db.feedback.count({ where: { projectId: { in: projectIds }, type: 'feedback', ...notDeletedOrShipped } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, type: 'support', ...notDeletedOrShipped } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, stage: 'pondering' } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, stage: 'asking' } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, stage: 'working' } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, stage: 'completed', completedStageAt: { gt: new Date(Date.now() - 72 * 60 * 60 * 1000) } } }),
    db.task.count({ where: { assigneeId: session.userId, stage: null } }),
  ]);
  const inboxCount = feedbackCount + supportCount;

  // Get average sentiment per project for header indicator
  const sentimentByProject = await db.feedback.groupBy({
    by: ['projectId'],
    where: { projectId: { in: projectIds }, type: 'feedback', sentiment: { gt: 0 } },
    _avg: { sentiment: true },
    _count: { sentiment: true },
  });
  const projectSentiments = projects.map((p) => {
    const entry = sentimentByProject.find((s) => s.projectId === p.id);
    return {
      id: p.id,
      name: p.name,
      avg: entry?._avg.sentiment ? Math.round(entry._avg.sentiment * 10) / 10 : 0,
      count: entry?._count.sentiment || 0,
    };
  });
  const totalCount = projectSentiments.reduce((s, p) => s + p.count, 0);
  const overallAvg = totalCount > 0
    ? Math.round(projectSentiments.reduce((s, p) => s + p.avg * p.count, 0) / totalCount * 10) / 10
    : 0;

  return (
    <div className="flex flex-col min-h-screen" style={{ background: 'var(--bg)', ...brandStyle }}>
      {/* Slim top bar */}
      <header
        className="sticky top-0 z-50 backdrop-blur-sm flex-shrink-0"
        style={{
          background: 'rgba(250, 248, 245, 0.85)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div className="px-5 py-3 flex items-center gap-4">
          <div className="flex items-center gap-3">
            {logoUrl && <BrandLogoWrapper logoUrl={logoUrl} />}
            <a
              href="/dashboard"
              className="text-lg font-bold tracking-tight no-underline"
              style={{ fontFamily: 'var(--font-heading)', color: 'var(--text)' }}
            >
              Two Cents
            </a>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
            <SentimentIndicator overallAvg={overallAvg} projects={projectSentiments} />
            <LogoutButton />
          </div>
        </div>
      </header>

      {/* Sidebar + Content */}
      <div className="flex flex-1 overflow-hidden">
        <Suspense fallback={null}>
          <Sidebar
            inboxCount={inboxCount}
            feedbackCount={feedbackCount}
            supportCount={supportCount}
            ponderingCount={ponderingCount}
            askingCount={askingCount}
            workingCount={workingCount}
            completedCount={completedCount}
            taskCount={taskCount}
            hasFeedback={modes.feedback !== false}
            hasSupport={modes.support !== false}
            hasClient={modes.client === true}
            projects={projects.map((p) => ({ id: p.id, name: p.name }))}
          />
        </Suspense>
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-5xl mx-auto">
            {children}
          </div>
        </main>
      </div>

      <Script
        src="/v1/widget.js"
        data-key="cmom1ksk30001kvsnhz6mq5m0"
        strategy="lazyOnload"
      />
    </div>
  );
}
