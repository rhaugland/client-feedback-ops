import { db } from '@/lib/db';
import { notFound } from 'next/navigation';
import { PortalBook } from './portal-book';
import { PortalTracker } from '@/app/portal-tracker';

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getUTCDay();
  const diff = day === 0 ? 6 : day - 1; // Monday = 0 offset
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

  return weeks; // newest first
}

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
      createdAt: true,
    },
  });

  if (!project) notFound();

  const brandColors = (project.brandColors as { primary?: string } | null) || {};
  const accent = brandColors.primary || '#1A7F6D';

  const weeks = generateWeeks(project.createdAt);

  const internalKey = process.env.TC_INTERNAL_KEY;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://two-cents-xi.vercel.app';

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
      </head>
      <body>
        <PortalTracker projectKey={key} page="book" />
        <PortalBook
          project={{ name: project.name, logoUrl: project.logoUrl }}
          accent={accent}
          apiKey={key}
          trackToken={trackToken}
          weeks={weeks}
        />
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
