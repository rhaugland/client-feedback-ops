import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import Script from 'next/script';
import { Suspense } from 'react';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { ProfileMenu } from './profile-menu';
import { Sidebar } from './sidebar';
import { SentimentIndicator } from './sentiment-indicator';
import { DarkModeToggle } from './dark-mode-toggle';
import { NotificationDropdown } from './notification-dropdown';
import { Motto } from './motto';
import { NewsTicker } from './news-ticker';
import { SpotifyPlayer } from './spotify-player';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/');

  // Check if user needs onboarding
  const user = await db.user.findUnique({ where: { id: session.userId }, select: { onboardedAt: true } });
  if (user && !user.onboardedAt) redirect('/onboarding');

  const [memberships, cookieStore] = await Promise.all([
    db.projectMember.findMany({
      where: { userId: session.userId },
      include: { project: true },
      orderBy: { project: { createdAt: 'asc' } },
    }),
    cookies(),
  ]);

  const projects = memberships.map((m) => m.project);
  const selectedProjectId = cookieStore.get('tc_project')?.value || projects[0]?.id || '';
  const selectedProject = projects.find((p) => p.id === selectedProjectId) || projects[0];

  const brandColors = (selectedProject?.brandColors as { primary: string; secondary: string; bg?: string; text?: string } | null) || null;

  const brandStyle = brandColors ? {
    '--accent': brandColors.primary,
    '--accent-light': brandColors.primary + '12',
  } as React.CSSProperties : {};

  const projectIds = projects.map((p) => p.id);

  // Run ALL data queries in a single parallel batch
  const notDeletedOrShipped = { OR: [{ status: null }, { status: { notIn: ['delete', 'shipped'] } }] };
  const unread = { readAt: null };
  const trendStart = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

  const [
    feedbackCount, supportCount, emailCount,
    ponderingCount, workingCount, completedCount,
    fanmailItems, alertItems,
    sentimentByProject,
    dailySentiments,
  ] = await Promise.all([
    db.feedback.count({ where: { projectId: { in: projectIds }, type: 'feedback', ...notDeletedOrShipped, ...unread } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, type: 'support', ...notDeletedOrShipped, ...unread } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, type: 'email', ...notDeletedOrShipped, ...unread } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, stage: 'pondering' } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, stage: 'working' } }),
    db.feedback.count({ where: { projectId: { in: projectIds }, stage: 'completed', completedStageAt: { gt: new Date(Date.now() - 72 * 60 * 60 * 1000) } } }),
    db.feedback.findMany({
      where: { projectId: { in: projectIds }, type: 'fanmail', ...notDeletedOrShipped, ...unread },
      include: { project: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    db.costAlertEvent.findMany({
      where: { projectId: { in: projectIds }, readAt: null },
      include: { project: { select: { name: true } }, alert: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    db.feedback.groupBy({
      by: ['projectId'],
      where: { projectId: { in: projectIds }, type: 'feedback', sentiment: { gt: 0 } },
      _avg: { sentiment: true },
      _count: { sentiment: true },
    }),
    db.$queryRaw<{ projectId: string; day: Date; avg: number }[]>`
      SELECT "projectId", DATE_TRUNC('day', "createdAt") as day, AVG("sentiment") as avg
      FROM "Feedback"
      WHERE "projectId" = ANY(${projectIds})
        AND "type" = 'feedback'
        AND "sentiment" > 0
        AND "createdAt" >= ${trendStart}
      GROUP BY "projectId", DATE_TRUNC('day', "createdAt")
      ORDER BY day ASC
    `,
  ]);

  const inboxCount = feedbackCount + supportCount + emailCount;

  const fanmailNotifications = fanmailItems.map((fb) => ({
    id: fb.id,
    message: (fb.responses as { primary: string }).primary.slice(0, 120),
    detail: fb.project.name,
    createdAt: fb.createdAt.toISOString(),
  }));

  const alertNotifications = alertItems.map((e) => ({
    id: `alert-${e.id}`,
    message: e.message,
    detail: `${e.alert.name} - ${e.project.name}`,
    createdAt: e.createdAt.toISOString(),
  }));

  // Compute sentiments (pure JS, no DB)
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

  const trendsByProject: Record<string, number[]> = {};
  for (const row of dailySentiments) {
    if (!trendsByProject[row.projectId]) trendsByProject[row.projectId] = [];
    trendsByProject[row.projectId].push(Math.round(Number(row.avg) * 10) / 10);
  }

  const dayMap: Record<string, { sum: number; count: number }> = {};
  for (const row of dailySentiments) {
    const key = new Date(row.day).toISOString().slice(0, 10);
    if (!dayMap[key]) dayMap[key] = { sum: 0, count: 0 };
    dayMap[key].sum += Number(row.avg);
    dayMap[key].count += 1;
  }
  const overallTrend = Object.keys(dayMap).sort().map((k) => Math.round((dayMap[k].sum / dayMap[k].count) * 10) / 10);

  const projectSentimentsWithTrend = projectSentiments.map((p) => ({
    ...p,
    trend: trendsByProject[p.id] || [],
  }));

  return (
    <div className="flex flex-col h-screen" style={{ background: 'var(--bg)', overflow: 'hidden', ...brandStyle }}>
      {/* Slim top bar */}
      <header
        className="sticky top-0 z-50 backdrop-blur-sm flex-shrink-0"
        style={{
          background: 'color-mix(in srgb, var(--bg) 85%, transparent)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div className="px-5 py-3 flex items-center gap-4">
          <div className="flex items-center gap-3">
            <a
              href="/dashboard"
              className="text-lg font-bold tracking-tight no-underline"
              style={{ fontFamily: 'var(--font-heading)' }}
            >
              <span style={{ color: '#9B7ED8' }}>Too</span>{' '}
              <span style={{ color: '#6B6560' }}>Cents</span>
            </a>
          </div>
          <Motto />
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
            <SentimentIndicator overallAvg={overallAvg} overallTrend={overallTrend} projects={projectSentimentsWithTrend} />
            <NotificationDropdown
              title="Fan Mail"
              items={fanmailNotifications}
              accentColor="#B07BAC"
              badgeColor="#B07BAC"
              emptyMessage="No fan mail right now."
              icon={
                <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
                  <path d="M8 14s-5.5-3.5-5.5-7A3 3 0 018 4.5 3 3 0 0113.5 7C13.5 10.5 8 14 8 14z" stroke="currentColor" strokeWidth="1.3" />
                </svg>
              }
            />
            <NotificationDropdown
              title="Alerts"
              items={alertNotifications}
              accentColor="#D97706"
              badgeColor="#D97706"
              emptyMessage="No alerts right now."
              dismissUrl="/api/v1/alerts/dismiss"
              icon={
                <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
                  <path d="M8 1.5a4.5 4.5 0 00-4.5 4.5c0 2.5-1.5 4-1.5 4h12s-1.5-1.5-1.5-4A4.5 4.5 0 008 1.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                  <path d="M6.5 13a1.5 1.5 0 003 0" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
              }
            />
            <SpotifyPlayer />
            <a
              href="/dashboard/members"
              title="Members"
              className="flex items-center justify-center rounded-lg transition-all no-underline"
              style={{ color: 'var(--text-muted)', padding: 6 }}
            >
              <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
                <circle cx="6" cy="5.5" r="2.5" stroke="currentColor" strokeWidth="1.3" />
                <path d="M1.5 14.5c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                <circle cx="11" cy="5.5" r="2" stroke="currentColor" strokeWidth="1.3" />
                <path d="M11 10c1.7 0 3.5 1.3 3.5 3.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
            </a>
            <ProfileMenu />
            <DarkModeToggle />
          </div>
        </div>
      </header>

      <NewsTicker />

      {/* Sidebar + Content */}
      <div className="flex flex-1 overflow-hidden">
        <Suspense fallback={null}>
          <Sidebar
            inboxCount={inboxCount}
            ponderingCount={ponderingCount}
            workingCount={workingCount}
            completedCount={completedCount}
            projects={projects.map((p) => ({ id: p.id, name: p.name }))}
          />
        </Suspense>
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-5xl mx-auto">
            <Suspense fallback={
              <div className="flex items-center justify-center py-20">
                <div style={{ width: 24, height: 24, border: '2.5px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
                <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
              </div>
            }>
              {children}
            </Suspense>
          </div>
        </main>
      </div>

      {process.env.TC_INTERNAL_KEY && (
        <Script
          id="tc-widget"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function(){
                var s = document.createElement('script');
                s.type = 'module';
                s.textContent = "import { init } from '/v1/widget.js'; init({ key: '${process.env.TC_INTERNAL_KEY}', apiUrl: window.location.origin });";
                document.body.appendChild(s);
              })();
            `,
          }}
        />
      )}
    </div>
  );
}
