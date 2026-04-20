import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export default async function FeedPage() {
  const session = await getSession();
  if (!session) return null;

  const membership = await db.projectMember.findFirst({
    where: { userId: session.userId },
    include: { project: true },
  });

  if (!membership) return (
    <div className="text-center py-20">
      <p className="text-lg" style={{ color: 'var(--text-muted)' }}>
        No project found. Create one to get started.
      </p>
    </div>
  );

  const feedback = await db.feedback.findMany({
    where: { projectId: membership.projectId },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { tags: { include: { tag: true } }, cluster: true },
  });

  const sentimentEmojis = ['', '\u{1F624}', '\u{1F615}', '\u{1F610}', '\u{1F642}', '\u{1F60D}'];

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
          Recent responses from your users.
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
        <div className="flex flex-col gap-3">
          {feedback.map((fb) => (
            <div key={fb.id} className="card p-5 group">
              <div className="flex items-start justify-between mb-3">
                <span className="text-2xl leading-none">
                  {sentimentEmojis[fb.sentiment]}
                </span>
                <div className="flex items-center gap-2">
                  {fb.category && (
                    <span
                      className="text-xs font-medium px-2.5 py-0.5 rounded-full"
                      style={{
                        background: 'var(--accent-light)',
                        color: 'var(--accent)',
                      }}
                    >
                      {fb.category}
                    </span>
                  )}
                  {fb.cluster && fb.cluster.count > 1 && (
                    <span className="badge-cluster">
                      {fb.cluster.count}x
                    </span>
                  )}
                </div>
              </div>
              <p className="text-sm leading-relaxed mb-3" style={{ color: 'var(--text)' }}>
                {(fb.responses as any).primary}
              </p>
              {fb.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {fb.tags.map((ft) => (
                    <span key={ft.tagId} className="tag-pill">
                      {ft.tag.name}
                    </span>
                  ))}
                </div>
              )}
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {new Date(fb.createdAt).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
