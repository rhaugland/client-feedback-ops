import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { getSelectedProject } from '@/lib/project';
import { ActionItemsContent } from './action-items-content';
import { InboxContent } from './inbox-content';
import { CostsContent } from './costs-content';
import { TasksContent } from './tasks-content';

type Tab = 'feedback' | 'support' | 'client' | 'actions' | 'inbox' | 'builds' | 'builds-ai' | 'builds-team' | 'costs' | 'stage-keep' | 'stage-float' | 'stage-kill' | 'tasks';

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

  const allTabs: Tab[] = ['inbox', 'feedback', 'support', 'client', 'actions', 'builds', 'builds-ai', 'builds-team', 'costs', 'stage-keep', 'stage-float', 'stage-kill', 'tasks'];
  const tab: Tab = allTabs.includes(params.tab as Tab) ? (params.tab as Tab) : 'inbox';

  return (
    <div>
      {(tab === 'feedback' || tab === 'support') && (
        <FeedbackSupportTab tab={tab} membership={membership} />
      )}
      {tab === 'client' && <ClientPortalTab project={membership.project} appUrl={process.env.NEXT_PUBLIC_APP_URL || 'https://two-cents-xi.vercel.app'} />}
      {tab === 'actions' && <ActionItemsTab userId={session.userId} />}
      {tab === 'inbox' && <InboxTab userId={session.userId} />}
      {tab === 'builds' && <BuildsTab userId={session.userId} source="all" />}
      {tab === 'builds-ai' && <BuildsTab userId={session.userId} source="ai" />}
      {tab === 'builds-team' && <BuildsTab userId={session.userId} source="team" />}
      {tab === 'costs' && <CostsTab userId={session.userId} />}
      {tab === 'stage-keep' && <StageTab userId={session.userId} stage="keep" />}
      {tab === 'stage-float' && <StageTab userId={session.userId} stage="float" />}
      {tab === 'stage-kill' && <StageTab userId={session.userId} stage="kill" />}
      {tab === 'tasks' && <TasksTab userId={session.userId} />}
    </div>
  );
}

async function FeedbackSupportTab({ tab, membership }: { tab: 'feedback' | 'support'; membership: any }) {
  // Clean up items marked "delete" older than 24h
  await db.feedback.deleteMany({
    where: {
      projectId: membership.projectId,
      status: 'delete',
      deletedAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    },
  });

  // Fetch project members for the assign dropdown
  const projectMembers = await db.projectMember.findMany({
    where: { projectId: membership.projectId },
    include: { user: { select: { id: true, email: true, name: true } } },
  });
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

async function ClientPortalTab({ project, appUrl }: { project: { name: string; apiKeyPublic: string; widgetColors: any }; appUrl: string }) {
  const portalUrl = `${appUrl}/my/${project.apiKeyPublic}`;
  const roadmapUrl = `${appUrl}/roadmap/${project.apiKeyPublic}`;
  const changelogUrl = `${appUrl}/changelog/${project.apiKeyPublic}`;

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Client Portal
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Your users can track their submissions, see what&apos;s shipped, and vote on the roadmap — no login needed.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <a
          href={portalUrl}
          target="_blank"
          rel="noopener"
          className="card p-6 text-center no-underline transition-all hover:shadow-md"
        >
          <div className="text-3xl mb-3">{'\u{1F4CB}'}</div>
          <h3 className="text-sm font-semibold mb-1">My Dashboard</h3>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Users look up their submissions and see status updates
          </p>
        </a>
        <a
          href={roadmapUrl}
          target="_blank"
          rel="noopener"
          className="card p-6 text-center no-underline transition-all hover:shadow-md"
        >
          <div className="text-3xl mb-3">{'\u{1F5FA}\uFE0F'}</div>
          <h3 className="text-sm font-semibold mb-1">Public Roadmap</h3>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Users see what&apos;s planned, in progress, and shipped — and vote
          </p>
        </a>
        <a
          href={changelogUrl}
          target="_blank"
          rel="noopener"
          className="card p-6 text-center no-underline transition-all hover:shadow-md"
        >
          <div className="text-3xl mb-3">{'\u{1F680}'}</div>
          <h3 className="text-sm font-semibold mb-1">Changelog</h3>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Auto-generated changelog of everything you&apos;ve shipped
          </p>
        </a>
      </div>

      <div className="card p-5">
        <h3 className="text-sm font-semibold mb-3">Share with your users</h3>
        <div className="flex flex-col gap-3">
          <div>
            <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--text-muted)' }}>My Dashboard</label>
            <code className="text-xs block p-2 rounded" style={{ background: 'var(--bg)', border: '1px solid var(--border)', wordBreak: 'break-all' }}>
              {portalUrl}
            </code>
          </div>
          <div>
            <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--text-muted)' }}>Public Roadmap</label>
            <code className="text-xs block p-2 rounded" style={{ background: 'var(--bg)', border: '1px solid var(--border)', wordBreak: 'break-all' }}>
              {roadmapUrl}
            </code>
          </div>
          <div>
            <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--text-muted)' }}>Changelog</label>
            <code className="text-xs block p-2 rounded" style={{ background: 'var(--bg)', border: '1px solid var(--border)', wordBreak: 'break-all' }}>
              {changelogUrl}
            </code>
          </div>
        </div>
      </div>

      <p className="text-xs mt-4 text-center" style={{ color: 'var(--text-muted)' }}>
        When users click &ldquo;Your Dashboard&rdquo; in the widget, they&apos;re taken to the My Dashboard page.
      </p>
    </>
  );
}

async function InboxTab({ userId }: { userId: string }) {
  const memberships = await db.projectMember.findMany({
    where: { userId },
    include: { project: { select: { id: true, name: true } } },
    orderBy: { project: { createdAt: 'asc' } },
  });

  const projects = memberships.map((m) => m.project);
  const projectIds = projects.map((p) => p.id);

  // Fetch all project members for assign dropdowns
  const allMembers = await db.projectMember.findMany({
    where: { projectId: { in: projectIds } },
    include: { user: { select: { id: true, email: true, name: true } } },
  });
  const membersByProject: Record<string, { id: string; email: string; name: string | null }[]> = {};
  for (const m of allMembers) {
    if (!membersByProject[m.projectId]) membersByProject[m.projectId] = [];
    membersByProject[m.projectId].push({ id: m.user.id, email: m.user.email, name: m.user.name });
  }

  // Clean up completed tasks older than 24h
  await db.task.deleteMany({
    where: {
      status: 'done',
      completedAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    },
  });

  // Fetch tasks assigned to this user
  const tasks = await db.task.findMany({
    where: { assigneeId: userId, stage: null },
    include: {
      project: { select: { id: true, name: true } },
      createdBy: { select: { name: true, email: true } },
      assignee: { select: { name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  const serializedTasks = tasks.map((t) => ({
    id: t.id,
    projectId: t.project.id,
    projectName: t.project.name,
    title: t.title,
    description: t.description,
    status: t.status,
    createdByName: t.createdBy.name || t.createdBy.email,
    assigneeName: t.assignee.name || t.assignee.email,
    createdAt: t.createdAt.toISOString(),
  }));

  // Fetch open items across all projects (OR handles NULL status which notIn misses)
  const feedback = await db.feedback.findMany({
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
  });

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
    createdAt: fb.createdAt.toISOString(),
  }));

  const membersWithProject = Object.entries(membersByProject).flatMap(([projectId, ms]) =>
    ms.map((m) => ({ ...m, projectId }))
  );

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Inbox
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          All open feedback and support across your projects — work on everything from one place.
        </p>
      </div>
      <InboxContent
        projects={projects}
        items={serialized}
        members={membersWithProject}
        tasks={serializedTasks}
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
    include: { project: { select: { id: true, name: true, apiKeySecret: true } } },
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

  return (
    <CostsContent
      entries={serialized}
      summary={summary}
      projects={projects}
    />
  );
}

async function StageTab({ userId, stage }: { userId: string; stage: 'keep' | 'float' | 'kill' }) {
  const memberships = await db.projectMember.findMany({
    where: { userId },
    include: { project: { select: { id: true, name: true } } },
  });
  const projectIds = memberships.map((m) => m.projectId);

  const where: any = { projectId: { in: projectIds }, stage };
  if (stage === 'float') {
    where.floatUntil = { gt: new Date() };
  } else if (stage === 'kill') {
    where.deletedAt = { gt: new Date(Date.now() - 24 * 60 * 60 * 1000) };
  }

  const items = await db.feedback.findMany({
    where,
    include: {
      project: { select: { id: true, name: true } },
      tags: { include: { tag: true } },
      comments: { orderBy: { createdAt: 'asc' } },
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  const label = stage === 'keep' ? 'Keep' : stage === 'float' ? 'Float' : 'Kill';
  const desc = stage === 'keep'
    ? 'Items you\'re actively working on. Remove them when done or move to Float.'
    : stage === 'float'
      ? 'Items snoozed for later. They\'ll return to your inbox when the timer expires.'
      : 'Items marked for deletion. They\'ll be permanently removed after 24 hours.';

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          {label}
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{desc}</p>
      </div>

      {items.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="mb-3" style={{ opacity: 0.3 }}>
            {stage === 'keep' && <svg width="48" height="48" viewBox="0 0 16 16" fill="none" style={{ margin: '0 auto' }}><path d="M8 2v6l4 2" stroke="var(--text-muted)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /><circle cx="8" cy="8" r="6.5" stroke="var(--text-muted)" strokeWidth="1.3" /></svg>}
            {stage === 'float' && <svg width="48" height="48" viewBox="0 0 16 16" fill="none" style={{ margin: '0 auto' }}><path d="M2 10c1.5-1 3-1.5 6-1.5s4.5.5 6 1.5" stroke="var(--text-muted)" strokeWidth="1.3" strokeLinecap="round" /><path d="M5 7V4M8 6V2M11 7V4" stroke="var(--text-muted)" strokeWidth="1.3" strokeLinecap="round" /><path d="M2 13c1.5-1 3-1.5 6-1.5s4.5.5 6 1.5" stroke="var(--text-muted)" strokeWidth="1.3" strokeLinecap="round" opacity="0.4" /></svg>}
            {stage === 'kill' && <svg width="48" height="48" viewBox="0 0 16 16" fill="none" style={{ margin: '0 auto' }}><path d="M4 4l8 8M12 4l-8 8" stroke="var(--text-muted)" strokeWidth="1.3" strokeLinecap="round" /></svg>}
          </div>
          <h2 className="text-lg font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            No {label.toLowerCase()} items
          </h2>
          <p className="text-sm max-w-sm mx-auto" style={{ color: 'var(--text-muted)' }}>
            {stage === 'keep'
              ? 'Move items here from your inbox when you start working on them.'
              : stage === 'float'
                ? 'Snooze items from your inbox to bring them back after a set number of days.'
                : 'Items you mark as Kill will appear here until they\'re permanently deleted after 24 hours.'}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((item) => {
            const responses = item.responses as { primary?: string };
            return (
              <div key={item.id} className="card p-5">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                    {item.project.name}
                  </span>
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: item.type === 'support' ? '#DBEAFE' : '#F3F4F6', color: item.type === 'support' ? '#1E40AF' : '#6B7280' }}>
                    {item.type}
                  </span>
                  {stage === 'float' && item.floatUntil && (
                    <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                      Returns {new Date(item.floatUntil).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  )}
                  {stage === 'kill' && item.deletedAt && (
                    <span className="text-[10px] font-medium" style={{ color: '#DC2626' }}>
                      Deletes {new Date(new Date(item.deletedAt).getTime() + 24 * 60 * 60 * 1000).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                    </span>
                  )}
                  <span className="text-[11px] ml-auto" style={{ color: 'var(--text-muted)' }}>
                    {new Date(item.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                </div>
                <p className="text-sm mb-1">{responses.primary || 'No message'}</p>
                {item.tags.length > 0 && (
                  <div className="flex gap-1 mt-2">
                    {item.tags.map((t) => (
                      <span key={t.tagId} className="text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: 'var(--border)', color: 'var(--text-muted)' }}>
                        {t.tag.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

async function TasksTab({ userId }: { userId: string }) {
  const memberships = await db.projectMember.findMany({
    where: { userId },
    include: { project: { select: { id: true, name: true } } },
  });
  const projectIds = memberships.map((m) => m.projectId);

  // Get all members across user's projects for the assignee list
  const allMembers = await db.projectMember.findMany({
    where: { projectId: { in: projectIds } },
    include: { user: { select: { id: true, name: true, email: true } }, project: { select: { id: true, name: true } } },
  });

  const tasks = await db.task.findMany({
    where: {
      OR: [
        { assigneeId: userId },
        { createdById: userId },
      ],
    },
    include: {
      createdBy: { select: { name: true, email: true } },
      assignee: { select: { name: true, email: true } },
      project: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  const openTasks = tasks.filter((t) => t.status === 'open');
  const doneTasks = tasks.filter((t) => t.status === 'done');

  const projects = memberships.map((m) => m.project);
  const uniqueMembers = allMembers
    .filter((m, i, arr) => arr.findIndex((x) => x.user.id === m.user.id) === i)
    .map((m) => ({ id: m.user.id, name: m.user.name, email: m.user.email, projectId: m.projectId }));

  const serializedTasks = tasks.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    status: t.status,
    projectName: t.project.name,
    projectId: t.projectId,
    createdByName: t.createdBy.name || t.createdBy.email,
    assigneeName: t.assignee.name || t.assignee.email,
    assigneeId: t.assigneeId,
    createdAt: t.createdAt.toISOString(),
  }));

  return (
    <TasksContent
      tasks={serializedTasks}
      projects={projects}
      members={uniqueMembers}
      userId={userId}
    />
  );
}
