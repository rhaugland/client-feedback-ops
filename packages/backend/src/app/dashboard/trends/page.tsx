import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { getSelectedProject } from '@/lib/project';

export default async function TrendsPage() {
  const session = await getSession();
  if (!session) return null;

  const membership = await getSelectedProject(session.userId);
  if (!membership) return (
    <p className="text-center py-12" style={{ color: 'var(--text-muted)' }}>
      No project found.
    </p>
  );

  const projectId = membership.projectId;

  // Sentiment distribution
  const sentimentCounts = await db.feedback.groupBy({
    by: ['sentiment'],
    where: { projectId },
    _count: true,
    orderBy: { sentiment: 'asc' },
  });

  // Top tags
  const topTags = await db.tag.findMany({
    where: { projectId },
    orderBy: { feedbackCount: 'desc' },
    take: 10,
  });

  // Total count
  const totalCount = await db.feedback.count({ where: { projectId } });

  const sentimentEmojis = ['', '\u{1F624}', '\u{1F615}', '\u{1F610}', '\u{1F642}', '\u{1F60D}'];

  return (
    <div>
      <div className="mb-10">
        <h1
          className="text-3xl font-bold mb-2"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          Trends
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Patterns and insights from your feedback.
        </p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        <div className="card p-6 text-center">
          <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
            Total Feedback
          </p>
          <p className="text-3xl font-bold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent)' }}>
            {totalCount}
          </p>
        </div>
        <div className="card p-6 text-center">
          <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
            Sentiments Tracked
          </p>
          <p className="text-3xl font-bold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent)' }}>
            {sentimentCounts.length}
          </p>
        </div>
        <div className="card p-6 text-center">
          <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
            Tags Identified
          </p>
          <p className="text-3xl font-bold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent)' }}>
            {topTags.length}
          </p>
        </div>
      </div>

      {/* Sentiment Distribution */}
      <section className="mb-10">
        <h2
          className="text-lg font-semibold mb-4"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          Sentiment Distribution
        </h2>
        <div className="card p-6">
          <div className="flex items-end justify-center gap-6">
            {sentimentCounts.map((s) => (
              <div key={s.sentiment} className="flex flex-col items-center gap-2">
                <span className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
                  {s._count}
                </span>
                <div
                  className="w-12 rounded-t-md transition-all"
                  style={{
                    height: `${Math.max(24, (s._count / totalCount) * 120)}px`,
                    background: 'var(--accent-light)',
                    border: '1px solid var(--accent)',
                    borderBottom: 'none',
                  }}
                />
                <span className="text-2xl">{sentimentEmojis[s.sentiment]}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Top Tags */}
      <section>
        <h2
          className="text-lg font-semibold mb-4"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          Top Tags
        </h2>
        {topTags.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No tags yet.</p>
        ) : (
          <div className="card overflow-hidden">
            {topTags.map((tag, i) => (
              <div
                key={tag.id}
                className="flex items-center justify-between px-5 py-3.5 transition-colors"
                style={{
                  borderBottom: i < topTags.length - 1 ? '1px solid var(--border)' : 'none',
                  background: i === 0 ? 'var(--accent-light)' : undefined,
                }}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="text-xs font-bold w-6 text-center"
                    style={{ color: i === 0 ? 'var(--accent)' : 'var(--text-muted)' }}
                  >
                    {i + 1}
                  </span>
                  <span className="text-sm font-medium">{tag.name}</span>
                </div>
                <span
                  className="text-sm font-semibold tabular-nums"
                  style={{ color: 'var(--accent)' }}
                >
                  {tag.feedbackCount}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
