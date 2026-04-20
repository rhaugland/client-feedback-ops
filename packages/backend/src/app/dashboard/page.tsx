import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { getSelectedProject } from '@/lib/project';
import { FeedbackList } from './feedback-list';

export default async function FeedPage() {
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

  const feedback = await db.feedback.findMany({
    where: { projectId: membership.projectId },
    orderBy: { votes: 'desc' },
    take: 50,
    include: { cluster: true, comments: { orderBy: { createdAt: 'asc' } }, subscriptions: true },
  });

  const serialized = feedback.map((fb) => ({
    id: fb.id,
    sentiment: fb.sentiment,
    category: fb.category,
    responses: fb.responses as { primary: string },
    votes: fb.votes,
    status: fb.status,
    owner: fb.owner,
    cluster: fb.cluster ? { count: fb.cluster.count } : null,
    comments: fb.comments.map((c) => ({ id: c.id, author: c.author, body: c.body, createdAt: c.createdAt.toISOString() })),
    subscriptions: fb.subscriptions.map((s) => ({ email: s.email, name: s.name })),
    createdAt: fb.createdAt.toISOString(),
  }));

  return (
    <div>
      <div className="mb-8">
        <h1
          className="text-3xl font-bold mb-2"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          Feedback
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Recent responses from your users, sorted by votes.
        </p>
      </div>

      {feedback.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="text-4xl mb-4">💬</div>
          <h2
            className="text-xl font-semibold mb-2"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            No feedback yet
          </h2>
          <p className="text-sm max-w-sm mx-auto" style={{ color: 'var(--text-muted)' }}>
            Add the Two Cents widget to your app and feedback will start appearing here in real time.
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
        <FeedbackList initialFeedback={serialized} />
      )}
    </div>
  );
}
