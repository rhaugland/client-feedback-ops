import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export default async function TrendsPage() {
  const session = await getSession();
  if (!session) return null;

  const membership = await db.projectMember.findFirst({
    where: { userId: session.userId },
  });
  if (!membership) return <p>No project found.</p>;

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
      <h1 style={{ fontSize: 24, marginBottom: 24 }}>Trends</h1>

      <div style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, marginBottom: 12 }}>Total Feedback: {totalCount}</h2>
      </div>

      <div style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, marginBottom: 12 }}>Sentiment Distribution</h2>
        <div style={{ display: 'flex', gap: 16 }}>
          {sentimentCounts.map((s) => (
            <div key={s.sentiment} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 24 }}>{sentimentEmojis[s.sentiment]}</div>
              <div style={{ fontSize: 14, fontWeight: 'bold' }}>{s._count}</div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 style={{ fontSize: 16, marginBottom: 12 }}>Top Tags</h2>
        {topTags.length === 0 ? (
          <p style={{ color: '#666' }}>No tags yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {topTags.map((tag) => (
              <div key={tag.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#f9f9f9', borderRadius: 6 }}>
                <span>{tag.name}</span>
                <span style={{ color: '#666' }}>{tag.feedbackCount}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
