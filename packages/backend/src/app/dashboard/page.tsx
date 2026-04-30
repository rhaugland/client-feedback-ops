import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { getSelectedProject } from '@/lib/project';
import { FeedbackList } from './feedback-list';

export default async function FeedPage({ searchParams }: { searchParams: { tab?: string } }) {
  const params = await searchParams;
  const tab = params.tab === 'support' ? 'support' : 'feedback';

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

  // Clean up items marked "delete" older than 24h
  await db.feedback.deleteMany({
    where: {
      projectId: membership.projectId,
      status: 'delete',
      deletedAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    },
  });

  // type field has @default("feedback") and is non-nullable, so old records will have "feedback"
  const typeFilter = tab === 'support'
    ? { type: 'support' }
    : { type: 'feedback' };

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
    ? 'Support requests from your users, newest first.'
    : 'Recent responses from your users, sorted by votes.';
  const emptyIcon = isSupport ? '🎧' : '💬';
  const emptyTitle = isSupport ? 'No support requests yet' : 'No feedback yet';
  const emptyDesc = isSupport
    ? 'When users submit support requests through the widget, they will appear here.'
    : 'Add the Two Cents widget to your app and feedback will start appearing here in real time.';

  return (
    <div>
      {/* Tab navigation */}
      <div className="flex gap-0 mb-6" style={{ borderBottom: '1px solid var(--border)' }}>
        <a
          href="/dashboard?tab=feedback"
          className="px-4 py-2.5 text-sm font-medium no-underline transition-colors"
          style={{
            color: !isSupport ? 'var(--accent)' : 'var(--text-muted)',
            borderBottom: !isSupport ? '2px solid var(--accent)' : '2px solid transparent',
            marginBottom: -1,
          }}
        >
          Feedback
        </a>
        <a
          href="/dashboard?tab=support"
          className="px-4 py-2.5 text-sm font-medium no-underline transition-colors"
          style={{
            color: isSupport ? 'var(--accent)' : 'var(--text-muted)',
            borderBottom: isSupport ? '2px solid var(--accent)' : '2px solid transparent',
            marginBottom: -1,
          }}
        >
          Support
        </a>
      </div>

      <div className="mb-8">
        <h1
          className="text-3xl font-bold mb-2"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          {title}
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          {subtitle}
        </p>
      </div>

      {feedback.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="text-4xl mb-4">{emptyIcon}</div>
          <h2
            className="text-xl font-semibold mb-2"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            {emptyTitle}
          </h2>
          <p className="text-sm max-w-sm mx-auto" style={{ color: 'var(--text-muted)' }}>
            {emptyDesc}
          </p>
          <a
            href="/dashboard/settings"
            className="inline-block mt-6 text-sm font-medium"
            style={{ color: 'var(--accent)' }}
          >
            View integration guide &rarr;
          </a>
        </div>
      ) : (
        <FeedbackList initialFeedback={serialized} type={tab} />
      )}
    </div>
  );
}
