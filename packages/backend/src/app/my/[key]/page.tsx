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
            stage: true,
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
      stage: sub.feedback.stage,
      type: sub.feedback.type,
      createdAt: sub.feedback.createdAt.toISOString(),
    }));
  }

  // Get watched feedback IDs for this user
  let watchedIds: string[] = [];
  if (email) {
    const watched = await db.subscription.findMany({
      where: { email, watching: true, feedback: { projectId: project.id } },
      select: { feedbackId: true },
    });
    watchedIds = watched.map((w) => w.feedbackId);
  }

  // Fetch all staged items for this project (public board)
  const completedCutoff = new Date(Date.now() - 72 * 60 * 60 * 1000);
  const stagedItems = await db.feedback.findMany({
    where: {
      projectId: project.id,
      stage: { in: ['pondering', 'working', 'completed'] },
      OR: [
        { stage: { not: 'completed' } },
        { stage: 'completed', completedStageAt: { gt: completedCutoff } },
      ],
    },
    select: {
      id: true,
      category: true,
      responses: true,
      votes: true,
      stage: true,
      type: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  const boardItems = stagedItems.map((item) => ({
    id: item.id,
    category: item.category,
    text: (item.responses as any)?.primary || '',
    votes: item.votes,
    stage: item.stage!,
    type: item.type,
    createdAt: item.createdAt.toISOString(),
  }));

  // Fetch polls for this project
  const polls = await db.poll.findMany({
    where: { projectId: project.id },
    include: {
      options: {
        orderBy: { order: 'asc' },
        include: { _count: { select: { votes: true } } },
      },
      _count: { select: { votes: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const pollItems = polls.map((poll) => {
    const isExpired = poll.expiresAt && new Date(poll.expiresAt) < new Date();
    return {
      id: poll.id,
      question: poll.question,
      slug: poll.slug,
      status: (poll.status === 'closed' || isExpired) ? 'closed' as const : 'active' as const,
      allowMultiple: poll.allowMultiple,
      expiresAt: poll.expiresAt?.toISOString() || null,
      totalVotes: poll._count.votes,
      options: poll.options.map((o) => ({
        id: o.id,
        text: o.text,
        order: o.order,
        voteCount: o._count.votes,
      })),
      createdAt: poll.createdAt.toISOString(),
    };
  });

  // Fetch forms and their submissions for this project
  const forms = await db.form.findMany({
    where: { projectId: project.id },
    select: { id: true, name: true, slug: true, status: true, type: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });

  const formIds = forms.map((f) => f.id);
  let formSubmissions: any[] = [];
  if (formIds.length > 0) {
    const submissions = await db.feedback.findMany({
      where: {
        projectId: project.id,
        OR: formIds.map((fid) => ({
          metadata: { path: ['formId'], equals: fid },
        })),
      },
      select: {
        id: true,
        responses: true,
        metadata: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 500,
    });

    formSubmissions = submissions.map((s) => {
      const meta = s.metadata as any;
      const responses = s.responses as any;
      return {
        id: s.id,
        formId: meta?.formId || '',
        formName: meta?.formName || '',
        submitterName: meta?.submitterName || null,
        submitterEmail: meta?.submitterEmail || null,
        text: responses?.primary || '',
        fields: responses?.fields || {},
        createdAt: s.createdAt.toISOString(),
      };
    });
  }

  const formItems = forms.map((f) => ({
    id: f.id,
    name: f.name,
    slug: f.slug,
    status: f.status,
    type: f.type,
    createdAt: f.createdAt.toISOString(),
  }));

  const internalKey = process.env.TC_INTERNAL_KEY;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://two-cents-xi.vercel.app';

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
          boardItems={boardItems}
          watchedIds={watchedIds}
          polls={pollItems}
          forms={formItems}
          formSubmissions={formSubmissions}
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
