import { db } from '@/lib/db';
import { notFound } from 'next/navigation';
import { PortalTabs } from './portal-tabs';
import { PortalTracker } from '@/app/portal-tracker';

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getUTCDay();
  const diff = day === 0 ? 6 : day - 1;
  d.setUTCDate(d.getUTCDate() - diff);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

function formatMonday(date: Date): string {
  return date.toISOString().split('T')[0];
}

function generateWeeks(projectCreatedAt: Date): string[] {
  const now = new Date();
  const currentMonday = getMonday(now);
  const firstMonday = getMonday(projectCreatedAt);

  const weeks: string[] = [];
  const cursor = new Date(currentMonday);
  while (cursor >= firstMonday) {
    weeks.push(formatMonday(cursor));
    cursor.setUTCDate(cursor.getUTCDate() - 7);
  }

  return weeks;
}

export default async function MyPortalPage({
  params,
  searchParams,
}: {
  params: { key: string };
  searchParams: { track?: string; tab?: string };
}) {
  const { key } = await params;
  const query = await searchParams;
  const trackToken = query.track || null;

  const project = await db.project.findUnique({
    where: { apiKeyPublic: key },
    select: {
      id: true,
      name: true,
      logoUrl: true,
      brandColors: true,
      createdAt: true,
    },
  });

  if (!project) notFound();

  const brandColors = (project.brandColors as { primary?: string } | null) || {};
  const accent = brandColors.primary || '#9B7ED8';

  const weeks = generateWeeks(project.createdAt);

  // Debug: check this project AND find where feedback actually lives
  const [totalFeedbackCount, stagedCount, allProjectFeedback] = await Promise.all([
    db.feedback.count({ where: { projectId: project.id, NOT: { status: 'delete' } } }),
    db.feedback.count({ where: { projectId: project.id, stage: { not: null }, NOT: { status: 'delete' } } }),
    db.feedback.groupBy({
      by: ['projectId'],
      _count: true,
      where: { NOT: { status: 'delete' } },
    }),
  ]);
  const otherProjects = allProjectFeedback
    .map((g) => `${g.projectId.slice(0, 8)}(${g._count})`)
    .join(', ');

  const ticketItems = await db.feedback.findMany({
    where: {
      projectId: project.id,
      stage: { not: null },
      NOT: { status: 'delete' },
    },
    select: {
      id: true,
      ticketName: true,
      responses: true,
      stage: true,
      replyToken: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  let position = 0;
  const tickets = ticketItems.map((item) => {
    const responses = item.responses as { primary?: string } | null;
    const preview = (responses?.primary || '').slice(0, 80);
    const isInQueue = item.stage !== 'completed';
    if (isInQueue) position++;

    return {
      id: item.id,
      ticketName: item.ticketName || (responses?.primary || '').slice(0, 50),
      preview,
      stage: item.stage!,
      position: isInQueue ? position : 0,
      replyToken: item.replyToken,
      createdAt: item.createdAt.toISOString(),
    };
  });

  const totalInQueue = tickets.filter((t) => t.stage !== 'completed').length;

  const internalKey = process.env.TC_INTERNAL_KEY;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://twocentsbackend-production.up.railway.app';

  return (
    <html lang="en">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>{project.name} — Updates</title>
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <style>{`
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: 'DM Sans', system-ui, sans-serif;
            background: #FAF8F5;
            color: #2D2A26;
            min-height: 100vh;
          }
          .portal-container {
            max-width: 640px; margin: 0 auto; padding: 32px 24px;
          }
        `}</style>
      </head>
      <body>
        <PortalTracker projectKey={key} page="book" />
        <div className="portal-container">
          <PortalTabs
            project={{ name: project.name, logoUrl: project.logoUrl }}
            accent={accent}
            apiKey={key}
            trackToken={trackToken}
            weeks={weeks}
            tickets={tickets}
            totalInQueue={totalInQueue}
          />
          {/* Temporary debug info — remove after verifying */}
          <div style={{ marginTop: 40, padding: 16, fontSize: 11, color: '#B0ACA7', textAlign: 'center' }}>
            debug: this_project={project.id.slice(0, 8)} feedback_here={totalFeedbackCount} staged_here={stagedCount} | all_projects: {otherProjects}
          </div>
        </div>
        {internalKey && (
          <script
            type="module"
            dangerouslySetInnerHTML={{
              __html: `import { init } from '${appUrl}/v1/widget.js'; init({ key: '${internalKey}', apiUrl: '${appUrl}', modes: { feedback: true, support: false, fanmail: false }, feedbackQuestion: 'How can we improve the client portal?', metadata: { source: 'client_portal', portalProject: '${project.name}' } });`,
            }}
          />
        )}
      </body>
    </html>
  );
}
