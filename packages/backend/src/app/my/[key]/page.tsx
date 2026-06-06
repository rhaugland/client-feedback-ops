import { db } from '@/lib/db';
import { notFound } from 'next/navigation';
import { PortalTabs } from './portal-tabs';
import { PortalTracker } from '@/app/portal-tracker';

export const dynamic = 'force-dynamic';

export default async function MyPortalPage({
  params,
  searchParams,
}: {
  params: { key: string };
  searchParams: { track?: string };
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
    },
  });

  if (!project) notFound();

  const brandColors = (project.brandColors as { primary?: string } | null) || {};
  const accent = brandColors.primary || '#f05324';

  // Fetch all data in parallel
  const [allFeedback, stagedTickets, buildsCount] = await Promise.all([
    // All feedback for sentiment
    db.feedback.findMany({
      where: {
        projectId: project.id,
        OR: [{ status: null }, { status: { notIn: ['delete'] } }],
      },
      select: {
        id: true,
        sentiment: true,
        responses: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    }),
    // Staged tickets for outstanding + past
    db.feedback.findMany({
      where: {
        projectId: project.id,
        stage: { not: null },
        OR: [{ status: null }, { status: { notIn: ['delete'] } }],
      },
      select: {
        id: true,
        ticketName: true,
        responses: true,
        stage: true,
        replyToken: true,
        createdAt: true,
        completedStageAt: true,
        subscriptions: {
          where: { watching: true },
          select: { email: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    }),
    // Features built count
    db.build.count({
      where: {
        projectId: project.id,
        status: 'done',
      },
    }),
  ]);

  // Sentiment
  const sentimentItems = allFeedback
    .filter((f) => f.sentiment > 0)
    .slice(0, 50)
    .map((f) => ({
      id: f.id,
      text: ((f.responses as { primary?: string } | null)?.primary || '').slice(0, 120),
      sentiment: f.sentiment,
      createdAt: f.createdAt.toISOString(),
    }));

  const avgSentiment =
    sentimentItems.length > 0
      ? sentimentItems.reduce((sum, s) => sum + s.sentiment, 0) / sentimentItems.length
      : 0;

  // Tickets: outstanding vs past
  const outstanding: typeof stagedTickets = [];
  const past: typeof stagedTickets = [];

  for (const item of stagedTickets) {
    if (item.stage === 'completed') {
      past.push(item);
    } else {
      outstanding.push(item);
    }
  }

  // Avg resolution days from completed tickets
  const completedWithDates = past.filter((t) => t.completedStageAt);
  let avgResolutionDays = 0;
  if (completedWithDates.length > 0) {
    const totalMs = completedWithDates.reduce(
      (sum, t) => sum + (t.completedStageAt!.getTime() - t.createdAt.getTime()),
      0,
    );
    avgResolutionDays = Math.round(totalMs / completedWithDates.length / (1000 * 60 * 60 * 24));
  }

  const mapTicket = (item: (typeof stagedTickets)[number], pos: number) => {
    const responses = item.responses as { primary?: string } | null;
    return {
      id: item.id,
      ticketName: item.ticketName || (responses?.primary || '').slice(0, 50),
      preview: (responses?.primary || '').slice(0, 80),
      stage: item.stage!,
      position: pos,
      replyToken: item.replyToken,
      createdAt: item.createdAt.toISOString(),
      completedAt: item.completedStageAt?.toISOString() || null,
      watchers: item.subscriptions.map((s) => s.email),
    };
  };

  const outstandingTickets = outstanding.map((item, i) => mapTicket(item, i + 1));
  const pastTickets = past
    .map((item) => mapTicket(item, 0))
    .sort((a, b) => new Date(b.completedAt || b.createdAt).getTime() - new Date(a.completedAt || a.createdAt).getTime());

  // Flat tickets list for Tickets tab (position only for non-completed)
  let pos = 0;
  const tickets = stagedTickets.map((item) => {
    const responses = item.responses as { primary?: string } | null;
    const isInQueue = item.stage !== 'completed';
    if (isInQueue) pos++;
    return {
      id: item.id,
      ticketName: item.ticketName || (responses?.primary || '').slice(0, 50),
      preview: (responses?.primary || '').slice(0, 80),
      stage: item.stage!,
      position: isInQueue ? pos : 0,
      replyToken: item.replyToken,
      createdAt: item.createdAt.toISOString(),
      watchers: item.subscriptions.map((s) => s.email),
    };
  });
  const totalInQueue = tickets.filter((t) => t.stage !== 'completed').length;

  const activity = {
    totalSubmitted: allFeedback.length,
    totalResolved: past.length,
    featuresBuilt: buildsCount,
    avgResolutionDays,
  };

  const internalKey = process.env.TC_INTERNAL_KEY;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://isotropicbackend-production.up.railway.app';

  return (
    <html lang="en">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>{project.name} — Portal</title>
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <style>{`
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: 'DM Sans', system-ui, sans-serif;
            background: #f2f3f8;
            color: #131520;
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
            avgSentiment={avgSentiment}
            sentimentItems={sentimentItems}
            activity={activity}
            outstandingTickets={outstandingTickets}
            pastTickets={pastTickets}
            tickets={tickets}
            totalInQueue={totalInQueue}
          />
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
