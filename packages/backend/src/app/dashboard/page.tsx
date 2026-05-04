import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { getSelectedProject } from '@/lib/project';
import { FeedbackList } from './feedback-list';
import { TrendsContent } from './trends-content';
import { SuggestionsContent } from './suggestions-content';
import { WidgetContent } from './widget-content';
import { OnboardingContent } from './onboarding-content';
import { CommonalitiesContent } from './commonalities-content';

type Tab = 'widget' | 'feedback' | 'support' | 'onboarding' | 'client' | 'trends' | 'insights' | 'commonalities';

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

  const modes = (membership.project.widgetModes as { feedback?: boolean; support?: boolean; onboarding?: boolean; client?: boolean }) || {};

  // Build feature tabs dynamically based on toggled modes
  const featureTabs: { key: Tab; label: string }[] = [];
  if (modes.feedback !== false) featureTabs.push({ key: 'feedback', label: 'Feedback' });
  if (modes.support !== false) featureTabs.push({ key: 'support', label: 'Support' });
  if (modes.onboarding) featureTabs.push({ key: 'onboarding', label: 'Onboarding' });
  if (modes.client) featureTabs.push({ key: 'client', label: 'Client Portal' });

  const intelligenceTabs: { key: Tab; label: string }[] = [
    { key: 'trends', label: 'Trends' },
    { key: 'insights', label: 'Insights' },
    { key: 'commonalities', label: 'Commonalities' },
  ];

  const allTabs: Tab[] = ['widget', ...featureTabs.map((t) => t.key), ...intelligenceTabs.map((t) => t.key)];
  const tab: Tab = allTabs.includes(params.tab as Tab) ? (params.tab as Tab) : 'widget';

  const featureActive = featureTabs.some((t) => t.key === tab);
  const intelligenceActive = intelligenceTabs.some((t) => t.key === tab);

  return (
    <div>
      {/* Tab navigation */}
      <style>{`
        .tc-dropdown { position: relative; }
        .tc-dropdown-menu {
          display: none;
          position: absolute;
          top: 100%;
          left: 0;
          z-index: 20;
          min-width: 160px;
          background: var(--card-bg, #fff);
          border: 1px solid var(--border);
          border-radius: 8px;
          box-shadow: 0 4px 16px rgba(0,0,0,0.08);
          padding: 4px 0;
          margin-top: 4px;
        }
        .tc-dropdown:hover .tc-dropdown-menu { display: block; }
        .tc-dropdown-menu a {
          display: block;
          padding: 8px 16px;
          font-size: 13px;
          font-weight: 500;
          text-decoration: none;
          color: var(--text-muted);
          transition: background 0.15s, color 0.15s;
        }
        .tc-dropdown-menu a:hover { background: var(--bg, #f8f8f6); color: var(--text); }
        .tc-dropdown-menu a[data-active="true"] { color: var(--accent); }
      `}</style>
      <div className="flex items-center gap-0 mb-6" style={{ borderBottom: '1px solid var(--border)' }}>
        {/* Widget tab */}
        <a
          href="/dashboard?tab=widget"
          className="px-4 py-2.5 text-sm font-medium no-underline transition-colors"
          style={{
            color: tab === 'widget' ? 'var(--accent)' : 'var(--text-muted)',
            borderBottom: tab === 'widget' ? '2px solid var(--accent)' : '2px solid transparent',
            marginBottom: -1,
          }}
        >
          Widget
        </a>

        {/* Features dropdown */}
        {featureTabs.length > 0 && (
          <div className="tc-dropdown">
            <span
              className="px-4 py-2.5 text-sm font-medium cursor-default inline-block"
              style={{
                color: featureActive ? 'var(--accent)' : 'var(--text-muted)',
                borderBottom: featureActive ? '2px solid var(--accent)' : '2px solid transparent',
                marginBottom: -1,
              }}
            >
              Features <span style={{ fontSize: 10, marginLeft: 2 }}>{'\u25BE'}</span>
            </span>
            <div className="tc-dropdown-menu">
              {featureTabs.map((t) => (
                <a key={t.key} href={`/dashboard?tab=${t.key}`} data-active={tab === t.key}>
                  {t.label}
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Intelligence dropdown */}
        <div className="tc-dropdown">
          <span
            className="px-4 py-2.5 text-sm font-medium cursor-default inline-block"
            style={{
              color: intelligenceActive ? 'var(--accent)' : 'var(--text-muted)',
              borderBottom: intelligenceActive ? '2px solid var(--accent)' : '2px solid transparent',
              marginBottom: -1,
            }}
          >
            Intelligence <span style={{ fontSize: 10, marginLeft: 2 }}>{'\u25BE'}</span>
          </span>
          <div className="tc-dropdown-menu">
            {intelligenceTabs.map((t) => (
              <a key={t.key} href={`/dashboard?tab=${t.key}`} data-active={tab === t.key}>
                {t.label}
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Tab content */}
      {(tab === 'feedback' || tab === 'support') && (
        <FeedbackSupportTab tab={tab} membership={membership} />
      )}
      {tab === 'onboarding' && <OnboardingTab projectId={membership.projectId} />}
      {tab === 'client' && <ClientPortalTab project={membership.project} appUrl={process.env.NEXT_PUBLIC_APP_URL || 'https://two-cents-xi.vercel.app'} />}
      {tab === 'trends' && <TrendsTab projectId={membership.projectId} />}
      {tab === 'insights' && <InsightsTab projectId={membership.projectId} />}
      {tab === 'commonalities' && <CommonalitiesTab userId={session.userId} />}
      {tab === 'widget' && <WidgetTab project={membership.project} appUrl={process.env.NEXT_PUBLIC_APP_URL || 'https://two-cents-xi.vercel.app'} />}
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

  const typeFilter = tab === 'support' ? { type: 'support' } : { type: 'feedback' };

  const feedback = await db.feedback.findMany({
    where: { projectId: membership.projectId, ...typeFilter },
    orderBy: tab === 'support' ? { createdAt: 'desc' } : { votes: 'desc' },
    take: 50,
    include: { cluster: true, comments: { orderBy: { createdAt: 'asc' } }, subscriptions: true, tags: { include: { tag: true } } },
  });

  const serialized = feedback.map((fb) => ({
    id: fb.id,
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

  const isSupport = tab === 'support';
  const title = isSupport ? 'Support' : 'Feedback';
  const subtitle = isSupport
    ? 'Support requests from your users, oldest open first.'
    : 'Recent responses from your users, sorted by votes.';

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          {title}
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{subtitle}</p>
      </div>

      {feedback.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="text-5xl mb-4">{isSupport ? '\u{1F3A7}' : '\u{1F4AC}'}</div>
          <h2 className="text-xl font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            {isSupport ? 'Your support inbox is empty' : 'No feedback yet — that\'s about to change'}
          </h2>
          <p className="text-sm max-w-md mx-auto mb-2" style={{ color: 'var(--text-muted)' }}>
            {isSupport
              ? 'When users reach out for help through the widget, their questions show up here so you can reply directly.'
              : 'Once you add the widget to your app, users can share what they love, what\'s broken, and what they wish existed.'}
          </p>
          <p className="text-xs max-w-md mx-auto" style={{ color: 'var(--text-muted)', opacity: 0.7 }}>
            {isSupport
              ? 'Typical first request arrives within 24 hours of installing the widget.'
              : 'Most teams get their first feedback within minutes of going live.'}
          </p>
          <a
            href="/dashboard?tab=widget"
            className="inline-block mt-6 text-sm font-medium no-underline"
            style={{ color: 'var(--accent)' }}
          >
            Set up in 2 minutes &rarr;
          </a>
        </div>
      ) : (
        <>
          <div className="flex justify-end mb-4">
            <a
              href={`/api/v1/export?type=${tab}`}
              download
              className="text-xs font-medium px-3 py-1.5 rounded-lg no-underline"
              style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
            >
              Export CSV
            </a>
          </div>
          <FeedbackList initialFeedback={serialized} type={tab} members={members} />
        </>
      )}
    </>
  );
}

async function TrendsTab({ projectId }: { projectId: string }) {
  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Trends
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Real-time metrics across feedback and support.
        </p>
      </div>
      <TrendsContent projectId={projectId} />
    </>
  );
}

async function InsightsTab({ projectId }: { projectId: string }) {
  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Insights
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          AI-generated recommendations based on your real feedback and support data.
        </p>
      </div>
      <SuggestionsContent projectId={projectId} />
    </>
  );
}

async function CommonalitiesTab({ userId }: { userId: string }) {
  const memberships = await db.projectMember.findMany({
    where: { userId },
    include: { project: true },
  });

  if (memberships.length < 2) {
    return (
      <>
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            Commonalities
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Cross-project patterns your team can learn from.
          </p>
        </div>
        <div className="card p-12 text-center">
          <div className="text-5xl mb-4">{'\u{1F50D}'}</div>
          <h2 className="text-xl font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            Cross-project insights unlock with 2+ projects
          </h2>
          <p className="text-sm max-w-md mx-auto mb-2" style={{ color: 'var(--text-muted)' }}>
            When you manage multiple projects, we compare feedback patterns to find what your users have in common — shared pain points, popular requests, and trends that span products.
          </p>
          <p className="text-xs" style={{ color: 'var(--text-muted)', opacity: 0.7 }}>
            Create a second project from the project selector in the top bar.
          </p>
        </div>
      </>
    );
  }

  const projectIds = memberships.map((m) => m.projectId);

  const allFeedback = await db.feedback.findMany({
    where: { projectId: { in: projectIds }, status: { not: 'delete' } },
    select: {
      id: true,
      projectId: true,
      type: true,
      sentiment: true,
      category: true,
      supportCategory: true,
      responses: true,
      votes: true,
      status: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  const projectMap = Object.fromEntries(memberships.map((m) => [m.projectId, m.project.name]));

  const perProject = projectIds.map((pid) => {
    const items = allFeedback.filter((f) => f.projectId === pid);
    const feedback = items.filter((f) => f.type === 'feedback');
    const support = items.filter((f) => f.type === 'support');
    const avgSentiment = feedback.length > 0
      ? Math.round((feedback.reduce((s, f) => s + f.sentiment, 0) / feedback.length) * 10) / 10
      : 0;
    const categories: Record<string, number> = {};
    for (const f of items) {
      const cat = f.category || f.supportCategory || 'uncategorized';
      categories[cat] = (categories[cat] || 0) + 1;
    }
    const topCategory = Object.entries(categories).sort((a, b) => b[1] - a[1])[0];
    return {
      id: pid,
      name: projectMap[pid],
      feedbackCount: feedback.length,
      supportCount: support.length,
      avgSentiment,
      topCategory: topCategory ? topCategory[0] : null,
      topCategoryCount: topCategory ? topCategory[1] : 0,
    };
  });

  const serializedItems = allFeedback.map((f) => ({
    projectName: projectMap[f.projectId],
    type: f.type,
    text: (f.responses as any)?.primary || '',
    sentiment: f.sentiment,
    category: f.category,
    supportCategory: f.supportCategory,
    votes: f.votes,
  }));

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Commonalities
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Cross-project patterns your team can learn from.
        </p>
      </div>
      <CommonalitiesContent perProject={perProject} items={serializedItems} />
    </>
  );
}

async function WidgetTab({ project, appUrl }: { project: { name: string; apiKeyPublic: string; apiKeySecret: string; widgetShape: string; widgetColors: any; widgetModes: any }; appUrl: string }) {
  const colors = (project.widgetColors as { accent: string; bg: string; text: string }) || { accent: '#1A7F6D', bg: '#ffffff', text: '#1a1a1a' };
  const rawModes = (project.widgetModes as { feedback?: boolean; support?: boolean; onboarding?: boolean; client?: boolean }) || {};
  const modes = { feedback: rawModes.feedback !== false, support: rawModes.support !== false, onboarding: rawModes.onboarding === true, client: rawModes.client === true };
  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Widget
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Add the Two Cents feedback widget to your app in under 2 minutes.
        </p>
      </div>
      <WidgetContent
        project={{
          name: project.name,
          apiKeyPublic: project.apiKeyPublic,
          apiKeySecret: project.apiKeySecret,
          widgetShape: project.widgetShape || 'pill',
          widgetColors: colors,
          widgetModes: modes,
        }}
        appUrl={appUrl}
      />
    </>
  );
}

async function OnboardingTab({ projectId }: { projectId: string }) {
  const stages = await db.onboardingStage.findMany({
    where: { projectId },
    orderBy: { order: 'asc' },
  });

  const responses = await db.onboardingResponse.findMany({
    where: { projectId },
    include: { stage: { select: { question: true, type: true, order: true } } },
    orderBy: { createdAt: 'desc' },
  });

  // Analytics
  const uniqueSessions = new Set(responses.map((r) => r.sessionId)).size;
  const stageCompletionMap: Record<string, number> = {};
  for (const r of responses) {
    stageCompletionMap[r.stageId] = (stageCompletionMap[r.stageId] || 0) + 1;
  }

  // Rating responses
  const ratingResponses = responses.filter((r) => r.stage.type === 'rating');
  const avgRating = ratingResponses.length > 0
    ? ratingResponses.reduce((sum, r) => sum + ((r.answer as any)?.rating || 0), 0) / ratingResponses.length
    : 0;

  const serializedStages = stages.map((s) => ({
    id: s.id,
    order: s.order,
    type: s.type,
    question: s.question,
    options: s.options as string[],
    triggerDay: s.triggerDay,
  }));

  const serializedResponses = responses.slice(0, 50).map((r) => ({
    id: r.id,
    sessionId: r.sessionId.slice(0, 8),
    stageQuestion: r.stage.question,
    stageType: r.stage.type,
    answer: r.answer,
    createdAt: r.createdAt.toISOString(),
  }));

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Onboarding
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Survey new users during setup. Configure stages and track completion.
        </p>
      </div>
      <OnboardingContent
        stages={serializedStages}
        responses={serializedResponses}
        stats={{
          uniqueSessions,
          stageCompletionMap,
          avgRating: Math.round(avgRating * 10) / 10,
          totalResponses: responses.length,
          totalCompleted: responses.filter((r) => r.stage.order === stages.length - 1).length,
        }}
      />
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
