import { cookies } from 'next/headers';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { ActionItemsContent } from './action-items-content';
import { InboxContent } from './inbox-content';
import { CostsContent } from './costs-content';
import { ClientPortalContent } from './client-portal-content';
import { StageContent } from './stage-content';
import { ActivityContent } from './activity-content';
import { PortalBreadcrumbs } from './portal-breadcrumbs';

type Tab = 'feedback' | 'support' | 'client' | 'actions' | 'inbox' | 'builds' | 'builds-ai' | 'builds-team' | 'costs' | 'activity' | 'stage-pondering' | 'stage-working' | 'stage-completed' | 'stage-dismissed';

export default async function DashboardPage({ searchParams }: { searchParams: { tab?: string } }) {
  const params = await searchParams;

  const session = await getSession();
  if (!session) return null;

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    include: { project: true },
    orderBy: { project: { createdAt: 'asc' } },
  });

  if (memberships.length === 0) return <DemoInbox />;

  const allProjects = memberships.map((m) => m.project);
  const allProjectIds = allProjects.map((p) => p.id);

  // Read project filter from cookie
  const cookieStore = await cookies();
  const cookieProjectId = cookieStore.get('tc_project')?.value || 'all';
  const projectIds = cookieProjectId === 'all'
    ? allProjectIds
    : allProjectIds.filter((id) => id === cookieProjectId);

  // If filtered to a single project that doesn't exist in memberships, fall back to all
  const filteredProjectIds = projectIds.length > 0 ? projectIds : allProjectIds;

  const allTabs: Tab[] = ['inbox', 'feedback', 'support', 'client', 'actions', 'builds', 'builds-ai', 'builds-team', 'costs', 'activity', 'stage-pondering', 'stage-working', 'stage-completed', 'stage-dismissed'];
  const tab: Tab = allTabs.includes(params.tab as Tab) ? (params.tab as Tab) : 'inbox';

  return (
    <div>
      {(tab === 'feedback' || tab === 'support') && (
        <FeedbackSupportTab tab={tab} projectIds={filteredProjectIds} />
      )}
      {tab === 'client' && <ClientPortalTab projectIds={filteredProjectIds} appUrl={process.env.NEXT_PUBLIC_APP_URL || 'https://isotropicbackend-production.up.railway.app'} />}
      {tab === 'actions' && <ActionItemsTab userId={session.userId} projectIds={filteredProjectIds} />}
      {tab === 'inbox' && <InboxTab userId={session.userId} projectIds={filteredProjectIds} />}
      {tab === 'builds' && <BuildsTab projectIds={filteredProjectIds} source="all" />}
      {tab === 'builds-ai' && <BuildsTab projectIds={filteredProjectIds} source="ai" />}
      {tab === 'builds-team' && <BuildsTab projectIds={filteredProjectIds} source="team" />}
      {tab === 'costs' && <CostsTab projectIds={filteredProjectIds} />}
      {tab === 'activity' && <ActivityTab projectIds={filteredProjectIds} />}
      {tab === 'stage-pondering' && <StageTab projectIds={filteredProjectIds} stage="pondering" />}
      {tab === 'stage-working' && <StageTab projectIds={filteredProjectIds} stage="working" />}
      {tab === 'stage-completed' && <StageTab projectIds={filteredProjectIds} stage="completed" />}
      {tab === 'stage-dismissed' && <DismissedTab projectIds={filteredProjectIds} />}
    </div>
  );
}

async function FeedbackSupportTab({ tab, projectIds }: { tab: 'feedback' | 'support'; projectIds: string[] }) {
  // Clean up + fetch members in parallel (cleanup is fire-and-forget)
  const [, projectMembers] = await Promise.all([
    db.feedback.deleteMany({
      where: {
        projectId: { in: projectIds },
        status: 'delete',
        deletedAt: { lt: new Date(Date.now() - 72 * 60 * 60 * 1000) },
      },
    }),
    db.projectMember.findMany({
      where: { projectId: { in: projectIds } },
      include: { user: { select: { id: true, email: true, name: true } } },
    }),
  ]);
  const members = projectMembers.map((m) => ({
    id: m.user.id,
    email: m.user.email,
    name: m.user.name,
  }));

  // Support uses inbox-style split pane layout
  if (tab === 'support') {
    const feedback = await db.feedback.findMany({
      where: {
        projectId: { in: projectIds },
        type: 'support',
        OR: [{ status: null }, { status: { notIn: ['delete', 'shipped'] } }],
      },
      include: {
        project: { select: { id: true, name: true } },
        cluster: true,
        comments: { orderBy: { createdAt: 'asc' } },
        subscriptions: true,
        tags: { include: { tag: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    if (feedback.length === 0) {
      return (
        <div className="card p-12 text-center">
          <div className="text-5xl mb-4">{'\u{1F3A7}'}</div>
          <h2 className="text-xl font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            Your support inbox is empty
          </h2>
          <p className="text-sm max-w-md mx-auto mb-2" style={{ color: 'var(--text-muted)' }}>
            When users reach out for help through the widget, their questions show up here so you can reply directly.
          </p>
          <a
            href="/dashboard/widgets"
            className="inline-block mt-6 text-sm font-medium no-underline"
            style={{ color: 'var(--accent)' }}
          >
            Set up in 2 minutes &rarr;
          </a>
        </div>
      );
    }

    const serialized = feedback.map((fb) => ({
      id: fb.id,
      projectId: fb.project.id,
      projectName: fb.project.name,
      sentiment: fb.sentiment,
      category: fb.category,
      responses: fb.responses as { primary: string },
      votes: fb.votes,
      status: fb.status,
      owner: fb.owner,
      type: fb.type,
      supportCategory: fb.supportCategory,
      replyToken: fb.replyToken,
      cluster: fb.cluster ? { count: fb.cluster.count } : null,
      comments: fb.comments.map((c) => ({
        id: c.id,
        author: c.author,
        body: c.body,
        visibleToSubmitter: c.visibleToSubmitter,
        createdAt: c.createdAt.toISOString(),
      })),
      tags: fb.tags.map((t) => t.tag.name),
      subscriptions: fb.subscriptions.map((s) => ({ email: s.email, name: s.name })),
      readAt: fb.readAt?.toISOString() || null,
      aiDifficulty: fb.aiDifficulty || null,
      aiRisk: fb.aiRisk || null,
      aiAgentCodeable: fb.aiAgentCodeable ?? null,
      aiReasoning: fb.aiReasoning || null,
      screenshotUrl: fb.screenshotUrl || null,
      imageAnalysis: fb.imageAnalysis || null,
      metadata: fb.metadata || null,
      occurrences: fb.occurrences,
      lastSeenAt: fb.lastSeenAt?.toISOString() || null,
      createdAt: fb.createdAt.toISOString(),
    }));

    const supportProjects = [...new Map(feedback.map((fb) => [fb.project.id, fb.project])).values()];
    return (
      <InboxContent
        projects={supportProjects}
        items={serialized}
        members={members}
      />
    );
  }

  // Feedback tab — inbox-style split pane
  const feedbackItems = await db.feedback.findMany({
    where: {
      projectId: { in: projectIds },
      type: 'feedback',
      OR: [{ status: null }, { status: { notIn: ['delete', 'shipped'] } }],
    },
    include: {
      project: { select: { id: true, name: true } },
      cluster: true,
      comments: { orderBy: { createdAt: 'asc' } },
      subscriptions: true,
      tags: { include: { tag: true } },
    },
    orderBy: { votes: 'desc' },
    take: 200,
  });

  if (feedbackItems.length === 0) {
    return (
      <div className="card p-12 text-center">
        <div className="text-5xl mb-4">{'\u{1F4AC}'}</div>
        <h2 className="text-xl font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          No feedback yet — that&apos;s about to change
        </h2>
        <p className="text-sm max-w-md mx-auto mb-2" style={{ color: 'var(--text-muted)' }}>
          Once you add the widget to your app, users can share what they love, what&apos;s broken, and what they wish existed.
        </p>
        <a
          href="/dashboard/widgets"
          className="inline-block mt-6 text-sm font-medium no-underline"
          style={{ color: 'var(--accent)' }}
        >
          Set up in 2 minutes &rarr;
        </a>
      </div>
    );
  }

  const serialized = feedbackItems.map((fb) => ({
    id: fb.id,
    projectId: fb.project.id,
    projectName: fb.project.name,
    sentiment: fb.sentiment,
    category: fb.category,
    responses: fb.responses as { primary: string },
    votes: fb.votes,
    status: fb.status,
    owner: fb.owner,
    type: fb.type,
    supportCategory: fb.supportCategory,
    replyToken: fb.replyToken,
    cluster: fb.cluster ? { count: fb.cluster.count } : null,
    comments: fb.comments.map((c) => ({
      id: c.id,
      author: c.author,
      body: c.body,
      visibleToSubmitter: c.visibleToSubmitter,
      createdAt: c.createdAt.toISOString(),
    })),
    tags: fb.tags.map((t) => t.tag.name),
    subscriptions: fb.subscriptions.map((s) => ({ email: s.email, name: s.name })),
    readAt: fb.readAt?.toISOString() || null,
    aiDifficulty: fb.aiDifficulty || null,
    aiRisk: fb.aiRisk || null,
    aiAgentCodeable: fb.aiAgentCodeable ?? null,
    aiReasoning: fb.aiReasoning || null,
    metadata: fb.metadata || null,
    occurrences: fb.occurrences,
    lastSeenAt: fb.lastSeenAt?.toISOString() || null,
    createdAt: fb.createdAt.toISOString(),
  }));

  const feedbackProjects = [...new Map(feedbackItems.map((fb) => [fb.project.id, fb.project])).values()];
  return (
    <InboxContent
      projects={feedbackProjects}
      items={serialized}
      members={members}
    />
  );
}

async function ActionItemsTab({ userId, projectIds }: { userId: string; projectIds: string[] }) {
  return (
    <>
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          AI Action Items
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          High-impact improvements to make this week, generated from your real feedback and support data.
        </p>
      </div>
      <ActionItemsContent userId={userId} projectIds={projectIds} />
    </>
  );
}

async function ClientPortalTab({ projectIds, appUrl }: { projectIds: string[]; appUrl: string }) {
  const projects = await db.project.findMany({
    where: { id: { in: projectIds } },
    select: {
      id: true,
      name: true,
      apiKeyPublic: true,
      logoUrl: true,
      brandColors: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  const [allFeedback, stagedTickets, buildCounts] = await Promise.all([
    db.feedback.findMany({
      where: {
        projectId: { in: projectIds },
        OR: [{ status: null }, { status: { notIn: ['delete'] } }],
      },
      select: {
        id: true,
        projectId: true,
        sentiment: true,
        responses: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    }),
    db.feedback.findMany({
      where: {
        projectId: { in: projectIds },
        stage: { not: null },
        OR: [{ status: null }, { status: { notIn: ['delete'] } }],
      },
      select: {
        id: true,
        projectId: true,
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
    db.build.groupBy({
      by: ['projectId'],
      where: { projectId: { in: projectIds }, status: 'done' },
      _count: { id: true },
    }),
  ]);

  const buildCountMap: Record<string, number> = {};
  for (const row of buildCounts) buildCountMap[row.projectId] = row._count.id;

  const portalDataByProject: Record<string, any> = {};
  for (const projectId of projectIds) {
    const projectFeedback = allFeedback.filter((f) => f.projectId === projectId);
    const withSentiment = projectFeedback.filter((f) => f.sentiment > 0);
    const avgSentiment = withSentiment.length > 0
      ? withSentiment.reduce((s, f) => s + f.sentiment, 0) / withSentiment.length
      : 0;
    const sentimentItems = withSentiment.slice(0, 50).map((f) => ({
      id: f.id,
      text: ((f.responses as any)?.primary || '').slice(0, 120),
      sentiment: f.sentiment,
      createdAt: f.createdAt.toISOString(),
    }));

    const projectTickets = stagedTickets.filter((t) => t.projectId === projectId);
    const outstanding = projectTickets.filter((t) => t.stage !== 'completed');
    const past = projectTickets.filter((t) => t.stage === 'completed');

    const completedWithDates = past.filter((t) => t.completedStageAt);
    let avgResolutionDays = 0;
    if (completedWithDates.length > 0) {
      const totalMs = completedWithDates.reduce(
        (sum, t) => sum + (t.completedStageAt!.getTime() - t.createdAt.getTime()), 0,
      );
      avgResolutionDays = Math.round(totalMs / completedWithDates.length / (1000 * 60 * 60 * 24));
    }

    const mapTicket = (item: (typeof projectTickets)[number], pos: number) => {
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

    // Flat tickets list for Tickets tab
    let pos = 0;
    const flatTickets = projectTickets.map((item) => {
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

    portalDataByProject[projectId] = {
      avgSentiment,
      sentimentItems,
      activity: {
        totalSubmitted: projectFeedback.length,
        totalResolved: past.length,
        featuresBuilt: buildCountMap[projectId] || 0,
        avgResolutionDays,
      },
      outstandingTickets: outstanding.map((item, i) => mapTicket(item, i + 1)),
      pastTickets: past
        .map((item) => mapTicket(item, 0))
        .sort((a, b) => new Date(b.completedAt || b.createdAt).getTime() - new Date(a.completedAt || a.createdAt).getTime()),
      tickets: flatTickets,
      totalInQueue: flatTickets.filter((t) => t.stage !== 'completed').length,
    };
  }

  const projectCards = projects.map((p) => ({
    id: p.id,
    name: p.name,
    apiKeyPublic: p.apiKeyPublic,
    logoUrl: p.logoUrl,
    brandColors: p.brandColors as { primary?: string } | null,
    createdAt: p.createdAt.toISOString(),
  }));

  return (
    <>
      <PortalBreadcrumbs />
      <ClientPortalContent projects={projectCards} appUrl={appUrl} portalDataByProject={portalDataByProject} />
    </>
  );
}

async function InboxTab({ userId, projectIds }: { userId: string; projectIds: string[] }) {
  const [currentUser, projects] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { name: true, email: true } }),
    db.project.findMany({
      where: { id: { in: projectIds } },
      select: { id: true, name: true },
      orderBy: { createdAt: 'asc' },
    }),
  ]);
  const userName = currentUser?.name || currentUser?.email || '';

  // Run all queries in parallel (fan mail and alerts live in header dropdowns, not inbox)
  const [allMembers, feedback, myItems, emailAccount] = await Promise.all([
    db.projectMember.findMany({
      where: { projectId: { in: projectIds } },
      include: { user: { select: { id: true, email: true, name: true } } },
    }),
    db.feedback.findMany({
      where: {
        projectId: { in: projectIds },
        type: { not: 'fanmail' },
        OR: [{ status: null }, { status: { notIn: ['delete', 'shipped'] } }],
      },
      include: {
        project: { select: { id: true, name: true } },
        cluster: true,
        comments: { orderBy: { createdAt: 'asc' } },
        subscriptions: true,
        tags: { include: { tag: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    }),
    db.feedback.findMany({
      where: {
        projectId: { in: projectIds },
        owner: userId,
        stage: { not: null },
        OR: [{ status: null }, { status: { notIn: ['delete', 'shipped'] } }],
      },
      include: {
        project: { select: { id: true, name: true } },
        comments: { orderBy: { createdAt: 'asc' } },
        subscriptions: true,
        tags: { include: { tag: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    db.user.findUnique({
      where: { id: userId },
      select: { gmailAccount: { select: { id: true } }, outlookAccount: { select: { id: true } } },
    }),
  ]);

  const hasEmail = !!(emailAccount?.gmailAccount || emailAccount?.outlookAccount);

  const membersByProject: Record<string, { id: string; email: string; name: string | null }[]> = {};
  for (const m of allMembers) {
    if (!membersByProject[m.projectId]) membersByProject[m.projectId] = [];
    membersByProject[m.projectId].push({ id: m.user.id, email: m.user.email, name: m.user.name });
  }

  const serialized = feedback.map((fb) => ({
    id: fb.id,
    projectId: fb.project.id,
    projectName: fb.project.name,
    sentiment: fb.sentiment,
    category: fb.category,
    responses: fb.responses as { primary: string },
    votes: fb.votes,
    status: fb.status,
    owner: fb.owner,
    type: fb.type,
    stage: fb.stage,
    supportCategory: fb.supportCategory,
    replyToken: fb.replyToken,
    cluster: fb.cluster ? { count: fb.cluster.count } : null,
    comments: fb.comments.map((c) => ({
      id: c.id,
      author: c.author,
      body: c.body,
      visibleToSubmitter: c.visibleToSubmitter,
      createdAt: c.createdAt.toISOString(),
    })),
    tags: fb.tags.map((t) => t.tag.name),
    subscriptions: fb.subscriptions.map((s) => ({ email: s.email, name: s.name })),
    readAt: fb.readAt?.toISOString() || null,
    aiDifficulty: fb.aiDifficulty || null,
    aiRisk: fb.aiRisk || null,
    aiAgentCodeable: fb.aiAgentCodeable ?? null,
    aiReasoning: fb.aiReasoning || null,
    metadata: fb.metadata || null,
    occurrences: fb.occurrences,
    lastSeenAt: fb.lastSeenAt?.toISOString() || null,
    createdAt: fb.createdAt.toISOString(),
  }));

  // Fetch portal feedback from internal project
  let portalItems: typeof serialized = [];
  const internalKey = process.env.TC_INTERNAL_KEY;
  if (internalKey) {
    const internalProject = await db.project.findUnique({
      where: { apiKeyPublic: internalKey },
      select: { id: true, name: true },
    });
    if (internalProject) {
      const portalFeedback = await db.feedback.findMany({
        where: {
          projectId: internalProject.id,
          OR: [{ status: null }, { status: { notIn: ['delete', 'shipped'] } }],
        },
        include: {
          project: { select: { id: true, name: true } },
          cluster: true,
          comments: { orderBy: { createdAt: 'asc' } },
          subscriptions: true,
          tags: { include: { tag: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 200,
      });
      // Only include items with client_portal metadata source
      portalItems = portalFeedback
        .filter((fb) => (fb.metadata as any)?.source === 'client_portal')
        .map((fb) => ({
          id: fb.id,
          projectId: fb.project.id,
          projectName: String((fb.metadata as any)?.portalProject || fb.project.name),
          sentiment: fb.sentiment,
          category: fb.category,
          responses: fb.responses as { primary: string },
          votes: fb.votes,
          status: fb.status,
          owner: fb.owner,
          type: 'portal',
          stage: fb.stage,
          supportCategory: fb.supportCategory,
          replyToken: fb.replyToken,
          cluster: fb.cluster ? { count: fb.cluster.count } : null,
          comments: fb.comments.map((c) => ({
            id: c.id,
            author: c.author,
            body: c.body,
            visibleToSubmitter: c.visibleToSubmitter,
            createdAt: c.createdAt.toISOString(),
          })),
          tags: fb.tags.map((t) => t.tag.name),
          subscriptions: fb.subscriptions.map((s) => ({ email: s.email, name: s.name })),
          readAt: fb.readAt?.toISOString() || null,
          aiDifficulty: fb.aiDifficulty || null,
          aiRisk: fb.aiRisk || null,
          aiAgentCodeable: fb.aiAgentCodeable ?? null,
          aiReasoning: fb.aiReasoning || null,
          metadata: fb.metadata || null,
          occurrences: fb.occurrences,
          lastSeenAt: fb.lastSeenAt?.toISOString() || null,
          createdAt: fb.createdAt.toISOString(),
        }));
    }
  }

  const membersWithProject = Object.entries(membersByProject).flatMap(([projectId, ms]) =>
    ms.map((m) => ({ ...m, projectId }))
  );

  const myItemsSerialized = myItems.map((fb) => ({
    id: fb.id,
    projectId: fb.project.id,
    projectName: fb.project.name,
    sentiment: fb.sentiment,
    category: fb.category,
    responses: fb.responses as { primary: string },
    votes: fb.votes,
    status: fb.status,
    owner: fb.owner,
    type: fb.type,
    stage: fb.stage,
    supportCategory: fb.supportCategory,
    replyToken: fb.replyToken,
    comments: fb.comments.map((c) => ({
      id: c.id,
      author: c.author,
      body: c.body,
      visibleToSubmitter: c.visibleToSubmitter,
      createdAt: c.createdAt.toISOString(),
    })),
    tags: fb.tags.map((t) => t.tag.name),
    subscriptions: fb.subscriptions.map((s) => ({ email: s.email, name: s.name })),
    createdAt: fb.createdAt.toISOString(),
  }));

  return (
    <InboxContent
      projects={projects}
      items={[...serialized, ...portalItems]}
      members={membersWithProject}
      myItems={myItemsSerialized}
      userId={userId}
      userName={userName}
      hasEmail={hasEmail}
      hasPortal={portalItems.length > 0}
    />
  );
}

async function BuildsTab({ projectIds, source }: { projectIds: string[]; source: 'all' | 'ai' | 'team' }) {
  const where: any = { projectId: { in: projectIds } };
  if (source !== 'all') where.source = source;

  const builds = await db.build.findMany({
    where,
    include: {
      project: { select: { name: true } },
      feedback: { select: { responses: true, votes: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  const statusStyles: Record<string, { label: string; bg: string; color: string }> = {
    draft: { label: 'Draft', bg: 'var(--pill-gray-bg)', color: 'var(--pill-gray-text)' },
    in_progress: { label: 'In Progress', bg: '#DBEAFE', color: '#1E40AF' },
    done: { label: 'Done', bg: '#DCFCE7', color: '#166534' },
  };

  const sourceLabel = source === 'ai' ? 'AI Builds' : source === 'team' ? 'Team Builds' : 'All Builds';
  const sourceDesc = source === 'ai'
    ? 'Build plans generated by AI from action items and feedback.'
    : source === 'team'
      ? 'Builds assigned to team members. Create them from AI Action Items or manually.'
      : 'All build plans across AI and team.';

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          {sourceLabel}
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          {sourceDesc}
        </p>
      </div>

      {builds.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="text-4xl mb-3">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style={{ margin: '0 auto', opacity: 0.3 }}>
              <path d="M12 8h24v32H12z" stroke="var(--text-muted)" strokeWidth="2" strokeLinejoin="round" />
              <path d="M20 18h8M20 24h8M20 30h4" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            No {source === 'all' ? '' : source === 'ai' ? 'AI ' : 'team '}builds yet
          </h2>
          <p className="text-sm max-w-sm mx-auto" style={{ color: 'var(--text-muted)' }}>
            {source === 'team'
              ? 'Assign a build from AI Action Items to a team member, or create one from a feedback item.'
              : 'Use \u{2728} AI Build It on an action item, or open a feedback item and use \u201CBuild with AI\u201D.'}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {builds.map((build) => {
            const feedbackText = (build.feedback?.responses as any)?.primary || '';
            const style = statusStyles[build.status] || statusStyles.draft;
            const titleMatch = build.plan.match(/^#+ (.+)/m);
            const title = titleMatch ? titleMatch[1] : build.prompt.slice(0, 60);
            const buildSource = (build as any).source || 'ai';

            return (
              <div key={build.id} className="card p-5">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                    {build.project.name}
                  </span>
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: style.bg, color: style.color }}>
                    {style.label}
                  </span>
                  {source === 'all' && (
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: buildSource === 'ai' ? '#EDE9FE' : '#DBEAFE', color: buildSource === 'ai' ? 'var(--tag-text)' : '#1E40AF' }}>
                      {buildSource === 'ai' ? 'AI' : 'Team'}
                    </span>
                  )}
                  {(build as any).assignee && (
                    <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                      {'\u{1F464}'} {(build as any).assignee}
                    </span>
                  )}
                  <span className="text-[11px] ml-auto" style={{ color: 'var(--text-muted)' }}>
                    {new Date(build.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                </div>
                <h3 className="text-sm font-semibold mb-1">{title}</h3>
                {feedbackText && (
                  <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>
                    From feedback: &ldquo;{feedbackText.slice(0, 100)}{feedbackText.length > 100 ? '...' : ''}&rdquo;
                    {build.feedback?.votes ? ` (${build.feedback.votes} votes)` : ''}
                  </p>
                )}
                <details>
                  <summary className="text-xs font-medium cursor-pointer" style={{ color: 'var(--accent)' }}>
                    View build plan
                  </summary>
                  <pre
                    className="text-xs leading-relaxed mt-2 p-3 rounded-lg overflow-x-auto whitespace-pre-wrap"
                    style={{ background: 'var(--bg)', border: '1px solid var(--border)', fontFamily: 'inherit' }}
                  >
                    {build.plan}
                  </pre>
                </details>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

async function CostsTab({ projectIds }: { projectIds: string[] }) {
  const projects = await db.project.findMany({
    where: { id: { in: projectIds } },
    select: { id: true, name: true },
  });

  const [entries, byProvider, byType, byProject] = await Promise.all([
    db.costEntry.findMany({
      where: { projectId: { in: projectIds } },
      include: { project: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 500,
    }),
    db.costEntry.groupBy({
      by: ['provider'],
      where: { projectId: { in: projectIds } },
      _sum: { cost: true },
      _count: true,
      orderBy: { _sum: { cost: 'desc' } },
    }),
    db.costEntry.groupBy({
      by: ['type'],
      where: { projectId: { in: projectIds } },
      _sum: { cost: true },
      _count: true,
    }),
    db.costEntry.groupBy({
      by: ['projectId'],
      where: { projectId: { in: projectIds } },
      _sum: { cost: true },
      _count: true,
    }),
  ]);

  const totalCost = entries.reduce((s, e) => s + e.cost, 0);

  const serialized = entries.map((e) => ({
    id: e.id,
    projectId: e.projectId,
    projectName: e.project.name,
    type: e.type,
    provider: e.provider,
    endpoint: e.endpoint,
    cost: e.cost,
    units: e.units,
    unitLabel: e.unitLabel,
    createdAt: e.createdAt.toISOString(),
  }));

  const summary = {
    totalCost,
    totalEntries: entries.length,
    byProvider: byProvider.map((g) => ({ provider: g.provider, cost: g._sum.cost || 0, count: g._count })),
    byType: byType.map((g) => ({ type: g.type, cost: g._sum.cost || 0, count: g._count })),
    byProject: byProject.map((g) => ({
      projectId: g.projectId,
      projectName: projects.find((p) => p.id === g.projectId)?.name || '',
      cost: g._sum.cost || 0,
      count: g._count,
    })),
  };

  const alerts = await db.costAlert.findMany({
    where: { projectId: { in: projectIds } },
    include: { project: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  });

  const serializedAlerts = alerts.map((a) => ({
    id: a.id,
    projectId: a.projectId,
    projectName: a.project.name,
    name: a.name,
    scope: a.scope,
    provider: a.provider,
    threshold: a.threshold,
    enabled: a.enabled,
    lastTriggeredAt: a.lastTriggeredAt?.toISOString() || null,
  }));

  return (
    <>
      <PortalBreadcrumbs />
      <CostsContent
        entries={serialized}
        summary={summary}
        projects={projects}
        alerts={serializedAlerts}
      />
    </>
  );
}

async function ActivityTab({ projectIds }: { projectIds: string[] }) {

  const [logs, allMembers] = await Promise.all([
    db.activityLog.findMany({
      where: { projectId: { in: projectIds } },
      orderBy: { createdAt: 'desc' },
      take: 500,
      include: { project: { select: { name: true } } },
    }),
    db.projectMember.findMany({
      where: { projectId: { in: projectIds } },
      include: { user: { select: { id: true, email: true, name: true } } },
    }),
  ]);

  const serialized = logs.map((l) => ({
    id: l.id,
    projectId: l.projectId,
    projectName: l.project.name,
    feedbackId: l.feedbackId,
    userId: l.userId,
    userName: l.userName,
    action: l.action,
    details: l.details as any,
    createdAt: l.createdAt.toISOString(),
  }));

  const seenIds = new Set<string>();
  const users = allMembers
    .filter((m) => { if (seenIds.has(m.userId)) return false; seenIds.add(m.userId); return true; })
    .map((m) => ({ id: m.user.id, name: m.user.name || m.user.email }));

  return (
    <>
      <PortalBreadcrumbs />
      <ActivityContent items={serialized} users={users} />
    </>
  );
}

async function StageTab({ projectIds, stage }: { projectIds: string[]; stage: 'pondering' | 'working' | 'completed' }) {

  const where: any = { projectId: { in: projectIds }, stage };
  if (stage === 'completed') {
    where.completedStageAt = { gt: new Date(Date.now() - 72 * 60 * 60 * 1000) };
  }

  const items = await db.feedback.findMany({
    where,
    include: {
      project: { select: { id: true, name: true } },
      tags: { include: { tag: true } },
      comments: { orderBy: { createdAt: 'asc' } },
      subscriptions: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  const labels: Record<string, string> = { pondering: 'Pondering', working: 'Working', completed: 'Completed' };
  const descriptions: Record<string, string> = {
    pondering: 'Items you\'re thinking about. Take your time deciding what to do.',
    working: 'Items you\'re actively working on.',
    completed: 'Done items. They\'ll be automatically removed after 72 hours.',
  };

  const serialized = items.map((item) => ({
    id: item.id,
    projectName: item.project.name,
    type: item.type,
    category: item.category,
    supportCategory: item.supportCategory,
    responses: item.responses as { primary: string },
    votes: item.votes,
    tags: item.tags.map((t) => t.tag.name),
    comments: item.comments.map((c) => ({
      id: c.id,
      author: c.author,
      body: c.body,
      imageUrl: c.imageUrl,
      visibleToSubmitter: c.visibleToSubmitter,
      createdAt: c.createdAt.toISOString(),
    })),
    subscriptions: item.subscriptions.map((s) => ({ email: s.email, name: s.name })),
    replyToken: item.replyToken,
    completedStageAt: item.completedStageAt?.toISOString() || null,
    createdAt: item.createdAt.toISOString(),
  }));

  return (
    <StageContent
      items={serialized}
      stage={stage}
      label={labels[stage]}
      description={descriptions[stage]}
    />
  );
}

function DemoInbox() {
  const now = new Date();
  const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();
  const demoProjectId = 'demo';
  const demoProjectName = 'My First Project';

  const demoItems = [
    {
      id: 'demo-1',
      projectId: demoProjectId,
      projectName: demoProjectName,
      sentiment: 5,
      category: 'feature_request',
      responses: { primary: 'Welcome to Isotropic! This is what feedback looks like when it lands in your inbox. Try clicking on me to see the detail view, leave a comment, or move me to a stage.' },
      votes: 12,
      status: null,
      owner: null,
      type: 'feedback',
      cluster: null,
      comments: [
        { id: 'c1', author: 'Isotropic Bot', body: 'You can leave internal notes here that your team sees, or reply publicly to the person who submitted.', visibleToSubmitter: false, createdAt: ago(30) },
      ],
      tags: ['welcome', 'getting-started'],
      subscriptions: [{ email: 'hello@isotropic.app', name: 'Isotropic' }],
      readAt: null,
      aiDifficulty: 'easy',
      aiRisk: 'low',
      aiAgentCodeable: true,
      aiReasoning: 'This is a simple onboarding card. No risk involved!',
      metadata: null,
      createdAt: ago(5),
    },
    {
      id: 'demo-2',
      projectId: demoProjectId,
      projectName: demoProjectName,
      sentiment: 4,
      category: 'ux_issue',
      responses: { primary: 'The dark mode toggle in the top right is pretty slick. But have you tried clicking the sentiment face in the header? It shows how your users are feeling across all projects.' },
      votes: 7,
      status: null,
      owner: null,
      type: 'feedback',
      cluster: null,
      comments: [],
      tags: ['tips', 'ui'],
      subscriptions: [{ email: 'tips@isotropic.app', name: 'Tips Bot' }],
      readAt: null,
      aiDifficulty: 'easy',
      aiRisk: 'low',
      aiAgentCodeable: false,
      aiReasoning: 'A friendly tip about existing features.',
      metadata: null,
      createdAt: ago(15),
    },
    {
      id: 'demo-3',
      projectId: demoProjectId,
      projectName: demoProjectName,
      sentiment: 3,
      category: null,
      responses: { primary: 'Hey! I need help setting up the widget on my site. Where do I find the embed code?' },
      votes: 0,
      status: null,
      owner: null,
      type: 'support',
      supportCategory: 'how',
      replyToken: null,
      cluster: null,
      comments: [],
      tags: ['widget', 'setup'],
      subscriptions: [{ email: 'new-user@example.com', name: 'New User' }],
      readAt: null,
      aiDifficulty: 'easy',
      aiRisk: 'low',
      aiAgentCodeable: false,
      aiReasoning: 'Support question about widget setup.',
      metadata: null,
      createdAt: ago(45),
    },
    {
      id: 'demo-4',
      projectId: demoProjectId,
      projectName: demoProjectName,
      sentiment: 5,
      category: 'question',
      responses: { primary: 'Pro tip: Use the "+ Project" button above to create your first project. Then go to Settings > Widgets to get your embed code. Drop it into your site and feedback starts flowing in!' },
      votes: 24,
      status: null,
      owner: null,
      type: 'feedback',
      cluster: { count: 3 },
      comments: [],
      tags: ['pro-tip', 'onboarding'],
      subscriptions: [],
      readAt: null,
      aiDifficulty: 'medium',
      aiRisk: 'low',
      aiAgentCodeable: false,
      aiReasoning: 'Helpful onboarding guidance.',
      metadata: null,
      createdAt: ago(120),
    },
    {
      id: 'demo-5',
      projectId: demoProjectId,
      projectName: demoProjectName,
      sentiment: 5,
      category: 'feature_request',
      responses: { primary: 'These demo cards disappear as soon as you get your first real piece of feedback. Until then, explore the sidebar — check out Stages, Polls, Forms, and the Client Portal. It\'s all yours to play with!' },
      votes: 18,
      status: null,
      owner: null,
      type: 'feedback',
      cluster: null,
      comments: [],
      tags: ['explore', 'features'],
      subscriptions: [{ email: 'guide@isotropic.app', name: 'Guide' }],
      readAt: ago(60),
      aiDifficulty: 'easy',
      aiRisk: 'low',
      aiAgentCodeable: false,
      aiReasoning: 'Encouragement to explore the platform.',
      metadata: null,
      createdAt: ago(180),
    },
  ];

  return (
    <InboxContent
      projects={[{ id: demoProjectId, name: demoProjectName }]}
      items={demoItems}
      members={[]}
      myItems={[]}
      hasEmail={false}
      hasPortal={false}
    />
  );
}

async function DismissedTab({ projectIds }: { projectIds: string[] }) {

  const items = await db.feedback.findMany({
    where: { projectId: { in: projectIds }, status: 'delete' },
    include: {
      project: { select: { id: true, name: true } },
      tags: { include: { tag: true } },
      comments: { orderBy: { createdAt: 'asc' } },
      subscriptions: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  const serialized = items.map((item) => ({
    id: item.id,
    projectName: item.project.name,
    type: item.type,
    category: item.category,
    supportCategory: item.supportCategory,
    responses: item.responses as { primary: string },
    votes: item.votes,
    tags: item.tags.map((t) => t.tag.name),
    comments: item.comments.map((c) => ({
      id: c.id,
      author: c.author,
      body: c.body,
      imageUrl: c.imageUrl,
      visibleToSubmitter: c.visibleToSubmitter,
      createdAt: c.createdAt.toISOString(),
    })),
    subscriptions: item.subscriptions.map((s) => ({ email: s.email, name: s.name })),
    replyToken: item.replyToken,
    completedStageAt: item.completedStageAt?.toISOString() || null,
    createdAt: item.createdAt.toISOString(),
  }));

  return (
    <StageContent
      items={serialized}
      stage="dismissed"
      label="Dismissed"
      description="Items you've dismissed. You can restore them to another stage anytime."
    />
  );
}
