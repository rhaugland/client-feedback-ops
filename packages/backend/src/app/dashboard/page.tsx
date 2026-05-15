import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { getSelectedProject } from '@/lib/project';
import { ActionItemsContent } from './action-items-content';
import { InboxContent } from './inbox-content';
import { CostsContent } from './costs-content';
import { ClientPortalContent } from './client-portal-content';
import { StageContent } from './stage-content';
import { ActivityContent } from './activity-content';

type Tab = 'feedback' | 'support' | 'client' | 'actions' | 'inbox' | 'builds' | 'builds-ai' | 'builds-team' | 'costs' | 'activity' | 'stage-pondering' | 'stage-working' | 'stage-completed' | 'portal-feedback';

export default async function DashboardPage({ searchParams }: { searchParams: { tab?: string } }) {
  const params = await searchParams;

  const session = await getSession();
  if (!session) return null;

  const membership = await getSelectedProject(session.userId);

  if (!membership) return (
    <div className="text-center py-20">
      <p className="text-lg" style={{ color: 'var(--text-muted)' }}>
        No project found. Create one to get started.
      </p>
    </div>
  );

  const allTabs: Tab[] = ['inbox', 'feedback', 'support', 'client', 'actions', 'builds', 'builds-ai', 'builds-team', 'costs', 'activity', 'stage-pondering', 'stage-working', 'stage-completed', 'portal-feedback'];
  const tab: Tab = allTabs.includes(params.tab as Tab) ? (params.tab as Tab) : 'inbox';

  return (
    <div>
      {(tab === 'feedback' || tab === 'support') && (
        <FeedbackSupportTab tab={tab} membership={membership} />
      )}
      {tab === 'client' && <ClientPortalTab userId={session.userId} appUrl={process.env.NEXT_PUBLIC_APP_URL || 'https://two-cents-xi.vercel.app'} />}
      {tab === 'actions' && <ActionItemsTab userId={session.userId} />}
      {tab === 'inbox' && <InboxTab userId={session.userId} />}
      {tab === 'builds' && <BuildsTab userId={session.userId} source="all" />}
      {tab === 'builds-ai' && <BuildsTab userId={session.userId} source="ai" />}
      {tab === 'builds-team' && <BuildsTab userId={session.userId} source="team" />}
      {tab === 'costs' && <CostsTab userId={session.userId} />}
      {tab === 'activity' && <ActivityTab userId={session.userId} />}
      {tab === 'stage-pondering' && <StageTab userId={session.userId} stage="pondering" />}
      {tab === 'stage-working' && <StageTab userId={session.userId} stage="working" />}
      {tab === 'stage-completed' && <StageTab userId={session.userId} stage="completed" />}
      {tab === 'portal-feedback' && <PortalFeedbackTab userId={session.userId} />}
    </div>
  );
}

async function FeedbackSupportTab({ tab, membership }: { tab: 'feedback' | 'support'; membership: any }) {
  // Clean up + fetch members in parallel (cleanup is fire-and-forget)
  const [, projectMembers] = await Promise.all([
    db.feedback.deleteMany({
      where: {
        projectId: membership.projectId,
        status: 'delete',
        deletedAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      },
    }),
    db.projectMember.findMany({
      where: { projectId: membership.projectId },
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
    const project = membership.project;
    const feedback = await db.feedback.findMany({
      where: {
        projectId: membership.projectId,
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
      createdAt: fb.createdAt.toISOString(),
    }));

    return (
      <InboxContent
        projects={[{ id: project.id, name: project.name }]}
        items={serialized}
        members={members}
      />
    );
  }

  // Feedback tab — inbox-style split pane
  const project = membership.project;
  const feedback = await db.feedback.findMany({
    where: {
      projectId: membership.projectId,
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

  if (feedback.length === 0) {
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
    createdAt: fb.createdAt.toISOString(),
  }));

  return (
    <InboxContent
      projects={[{ id: project.id, name: project.name }]}
      items={serialized}
      members={members}
    />
  );
}

async function ActionItemsTab({ userId }: { userId: string }) {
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
      <ActionItemsContent userId={userId} />
    </>
  );
}

async function ClientPortalTab({ userId, appUrl }: { userId: string; appUrl: string }) {
  const memberships = await db.projectMember.findMany({
    where: { userId },
    include: { project: { select: { id: true, name: true, apiKeyPublic: true } } },
    orderBy: { project: { createdAt: 'asc' } },
  });

  const projects = memberships.map((m) => ({
    id: m.project.id,
    name: m.project.name,
    apiKeyPublic: m.project.apiKeyPublic,
  }));

  const projectIds = projects.map((p) => p.id);

  // Fetch staged items for all projects
  const stages = ['pondering', 'working', 'completed'] as const;
  const completedCutoff = new Date(Date.now() - 72 * 60 * 60 * 1000);

  const allStagedItems = await db.feedback.findMany({
    where: {
      projectId: { in: projectIds },
      stage: { in: [...stages] },
      OR: [
        { stage: { not: 'completed' } },
        { stage: 'completed', completedStageAt: { gt: completedCutoff } },
      ],
    },
    include: {
      project: { select: { id: true, name: true } },
      tags: { include: { tag: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 500,
  });

  const serializedItems = allStagedItems.map((item) => ({
    id: item.id,
    projectId: item.project.id,
    projectName: item.project.name,
    type: item.type,
    category: item.category,
    supportCategory: item.supportCategory,
    responses: item.responses as { primary: string },
    votes: item.votes,
    stage: item.stage!,
    tags: item.tags.map((t) => t.tag.name),
    completedStageAt: item.completedStageAt?.toISOString() || null,
    createdAt: item.createdAt.toISOString(),
  }));

  return <ClientPortalContent projects={projects} appUrl={appUrl} items={serializedItems} />;
}

async function InboxTab({ userId }: { userId: string }) {
  const memberships = await db.projectMember.findMany({
    where: { userId },
    include: { project: { select: { id: true, name: true } } },
    orderBy: { project: { createdAt: 'asc' } },
  });

  const projects = memberships.map((m) => m.project);
  const projectIds = projects.map((p) => p.id);

  // Run all queries in parallel
  const [allMembers, feedback, alertEvents, myItems] = await Promise.all([
    db.projectMember.findMany({
      where: { projectId: { in: projectIds } },
      include: { user: { select: { id: true, email: true, name: true } } },
    }),
    db.feedback.findMany({
      where: {
        projectId: { in: projectIds },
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
    db.costAlertEvent.findMany({
      where: {
        projectId: { in: projectIds },
        readAt: null,
      },
      include: {
        project: { select: { id: true, name: true } },
        alert: { select: { name: true, scope: true, provider: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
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
  ]);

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
    createdAt: fb.createdAt.toISOString(),
  }));

  const serializedAlerts = alertEvents.map((e) => ({
    id: `alert-${e.id}`,
    projectId: e.project.id,
    projectName: e.project.name,
    sentiment: 0,
    category: e.alert.scope === 'provider' ? 'Provider Alert' : e.alert.scope === 'project' ? 'Project Alert' : 'Spike Alert',
    responses: { primary: e.message },
    votes: 0,
    status: null,
    owner: null,
    type: 'alert',
    supportCategory: null,
    replyToken: null,
    cluster: null,
    comments: [],
    tags: [],
    subscriptions: [],
    readAt: null,
    aiDifficulty: null,
    aiRisk: null,
    aiAgentCodeable: null,
    aiReasoning: null,
    createdAt: e.createdAt.toISOString(),
  }));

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
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          <span style={{ color: '#9B7ED8' }}>In</span><span style={{ color: '#6B6560' }}>box</span>
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          All open feedback and support across your projects — work on everything from one place.
        </p>
      </div>
      <InboxContent
        projects={projects}
        items={[...serialized, ...serializedAlerts]}
        members={membersWithProject}
        myItems={myItemsSerialized}
        userId={userId}
      />
    </>
  );
}

async function BuildsTab({ userId, source }: { userId: string; source: 'all' | 'ai' | 'team' }) {
  const memberships = await db.projectMember.findMany({
    where: { userId },
    select: { projectId: true, project: { select: { name: true } } },
  });

  const projectIds = memberships.map((m) => m.projectId);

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
    draft: { label: 'Draft', bg: '#F3F4F6', color: '#6B7280' },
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
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: buildSource === 'ai' ? '#EDE9FE' : '#DBEAFE', color: buildSource === 'ai' ? '#7C3AED' : '#1E40AF' }}>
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

async function CostsTab({ userId }: { userId: string }) {
  const memberships = await db.projectMember.findMany({
    where: { userId },
    include: { project: { select: { id: true, name: true } } },
  });

  const projects = memberships.map((m) => m.project);
  const projectIds = projects.map((p) => p.id);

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
    <CostsContent
      entries={serialized}
      summary={summary}
      projects={projects}
      alerts={serializedAlerts}
    />
  );
}

async function ActivityTab({ userId }: { userId: string }) {
  const memberships = await db.projectMember.findMany({
    where: { userId },
    select: { projectId: true },
  });
  const projectIds = memberships.map((m) => m.projectId);

  const [logs, allMembers, boardItems] = await Promise.all([
    db.activityLog.findMany({
      where: { projectId: { in: projectIds } },
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { project: { select: { name: true } } },
    }),
    db.projectMember.findMany({
      where: { projectId: { in: projectIds } },
      include: { user: { select: { id: true, email: true, name: true } } },
    }),
    db.feedback.findMany({
      where: {
        projectId: { in: projectIds },
        stage: { in: ['pondering', 'working', 'completed'] },
      },
      include: {
        project: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 500,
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

  const serializedBoard = boardItems.map((item) => ({
    id: item.id,
    projectName: item.project.name,
    type: item.type,
    category: item.category,
    supportCategory: item.supportCategory,
    responses: item.responses as { primary: string },
    votes: item.votes,
    owner: item.owner,
    stage: item.stage!,
    createdAt: item.createdAt.toISOString(),
  }));

  return <ActivityContent items={serialized} users={users} boardItems={serializedBoard} />;
}

async function StageTab({ userId, stage }: { userId: string; stage: 'pondering' | 'working' | 'completed' }) {
  const memberships = await db.projectMember.findMany({
    where: { userId },
    include: { project: { select: { id: true, name: true } } },
  });
  const projectIds = memberships.map((m) => m.projectId);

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

async function PortalFeedbackTab({ userId }: { userId: string }) {
  // Find the internal Two Cents project by TC_INTERNAL_KEY
  const internalKey = process.env.TC_INTERNAL_KEY;
  if (!internalKey) {
    return (
      <div className="card p-12 text-center">
        <h2 className="text-lg font-semibold mb-2">Portal Feedback not configured</h2>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Set <code>TC_INTERNAL_KEY</code> environment variable to enable portal feedback collection.
        </p>
      </div>
    );
  }

  const project = await db.project.findUnique({
    where: { apiKeyPublic: internalKey },
    select: { id: true },
  });
  if (!project) {
    return (
      <div className="card p-12 text-center">
        <h2 className="text-lg font-semibold mb-2">Internal project not found</h2>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Run <code>npx tsx prisma/seed.ts</code> to create the Two Cents internal project.
        </p>
      </div>
    );
  }

  // Verify user has access
  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId: project.id, userId } },
  });
  if (!membership) {
    return (
      <div className="card p-12 text-center">
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>You don&apos;t have access to the internal project.</p>
      </div>
    );
  }

  // Fetch portal feedback (metadata.source = 'client_portal')
  const feedback = await db.feedback.findMany({
    where: {
      projectId: project.id,
      OR: [{ status: null }, { status: { notIn: ['delete', 'shipped'] } }],
    },
    include: {
      project: { select: { id: true, name: true } },
      comments: { orderBy: { createdAt: 'asc' } },
      tags: { include: { tag: true } },
      subscriptions: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  // Filter to only portal feedback (source: 'client_portal' in metadata)
  const portalFeedback = feedback.filter((fb) => {
    const meta = fb.metadata as Record<string, any> | null;
    return meta?.source === 'client_portal';
  });

  const serialized = portalFeedback.map((fb) => ({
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
    cluster: null,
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
    createdAt: fb.createdAt.toISOString(),
    portalProject: (fb.metadata as any)?.portalProject || null,
  }));

  // Group by portal project for display
  const byPortal = new Map<string, number>();
  for (const item of serialized) {
    const name = item.portalProject || 'Unknown';
    byPortal.set(name, (byPortal.get(name) || 0) + 1);
  }

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          <span style={{ color: '#9B7ED8' }}>Portal</span>{' '}
          <span style={{ color: '#6B6560' }}>Feedback</span>
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Feedback from end users on your client portals — &ldquo;How can we improve the client portal?&rdquo;
        </p>
        {byPortal.size > 0 && (
          <div className="flex gap-2 mt-3 flex-wrap">
            {Array.from(byPortal.entries()).map(([name, count]) => (
              <span
                key={name}
                className="text-[11px] font-medium px-2.5 py-1 rounded-full"
                style={{ background: '#F3F0FA', color: '#9B7ED8' }}
              >
                {name}: {count}
              </span>
            ))}
          </div>
        )}
      </div>
      {serialized.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="text-4xl mb-3" style={{ opacity: 0.3 }}>
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style={{ margin: '0 auto' }}>
              <rect x="8" y="6" width="32" height="36" rx="4" stroke="var(--text-muted)" strokeWidth="2" />
              <path d="M16 16h16M16 24h12M16 32h8" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            No portal feedback yet
          </h2>
          <p className="text-sm max-w-sm mx-auto" style={{ color: 'var(--text-muted)' }}>
            When end users submit feedback via the widget on your client portals, it will appear here.
          </p>
        </div>
      ) : (
        <InboxContent
          projects={[{ id: serialized[0].projectId, name: serialized[0].projectName }]}
          items={serialized}
          members={[]}
        />
      )}
    </>
  );
}

