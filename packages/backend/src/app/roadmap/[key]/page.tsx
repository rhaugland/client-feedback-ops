import { db } from '@/lib/db';
import { notFound } from 'next/navigation';
import { RoadmapBoard } from './board';
import { PortalTracker } from '@/app/portal-tracker';

export default async function RoadmapPage({ params }: { params: { key: string } }) {
  const { key } = await params;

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

  const items = await db.feedback.findMany({
    where: {
      projectId: project.id,
      type: 'feedback',
      status: { in: ['waiting', 'in_dev', 'shipped'] },
    },
    select: {
      id: true,
      category: true,
      responses: true,
      votes: true,
      status: true,
      createdAt: true,
    },
    orderBy: { votes: 'desc' },
    take: 100,
  });

  const brandColors = (project.brandColors as { primary?: string } | null) || {};
  const accent = brandColors.primary || '#1A7F6D';

  const serialized = items.map((item) => ({
    id: item.id,
    category: item.category,
    text: (item.responses as any)?.roadmap || (item.responses as any)?.changelog || (item.responses as any)?.primary || '',
    votes: item.votes,
    status: item.status!,
    createdAt: item.createdAt.toISOString(),
  }));

  return (
    <html lang="en">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Roadmap — {project.name}</title>
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <PortalTracker projectKey={key} page="roadmap" />
        <RoadmapBoard
          items={serialized}
          project={{ name: project.name, logoUrl: project.logoUrl }}
          accent={accent}
          apiKey={key}
        />
      </body>
    </html>
  );
}
