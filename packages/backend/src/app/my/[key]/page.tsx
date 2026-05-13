import { db } from '@/lib/db';
import { notFound } from 'next/navigation';
import { UserDashboard } from './user-dashboard';
import { PortalTracker } from '@/app/portal-tracker';

export default async function MyDashboardPage({
  params,
  searchParams,
}: {
  params: { key: string };
  searchParams: { email?: string };
}) {
  const { key } = await params;
  const query = await searchParams;
  const email = query.email || '';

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
  const accent = brandColors.primary || '#1A7F6D';

  // Get user's submissions via their subscriptions
  let userItems: any[] = [];
  if (email) {
    const subscriptions = await db.subscription.findMany({
      where: {
        email,
        feedback: { projectId: project.id },
      },
      include: {
        feedback: {
          select: {
            id: true,
            category: true,
            responses: true,
            votes: true,
            status: true,
            type: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    userItems = subscriptions.map((sub) => ({
      id: sub.feedback.id,
      category: sub.feedback.category,
      text: (sub.feedback.responses as any)?.primary || '',
      changelogText: (sub.feedback.responses as any)?.changelog || null,
      votes: sub.feedback.votes,
      status: sub.feedback.status,
      type: sub.feedback.type,
      createdAt: sub.feedback.createdAt.toISOString(),
    }));
  }

  // Recent shipped items for the changelog section
  const recentShipped = await db.feedback.findMany({
    where: {
      projectId: project.id,
      type: 'feedback',
      status: 'shipped',
    },
    select: {
      id: true,
      category: true,
      responses: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });

  const changelog = recentShipped.map((item) => ({
    id: item.id,
    category: item.category,
    text: (item.responses as any)?.changelog || (item.responses as any)?.primary || '',
    createdAt: item.createdAt.toISOString(),
  }));

  return (
    <html lang="en">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>My Dashboard — {project.name}</title>
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <PortalTracker projectKey={key} page="dashboard" />
        <UserDashboard
          project={{ name: project.name, logoUrl: project.logoUrl }}
          accent={accent}
          apiKey={key}
          email={email}
          userItems={userItems}
          changelog={changelog}
        />
      </body>
    </html>
  );
}
