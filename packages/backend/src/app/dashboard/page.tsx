import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export default async function FeedPage() {
  const session = await getSession();
  if (!session) return null;

  const membership = await db.projectMember.findFirst({
    where: { userId: session.userId },
    include: { project: true },
  });

  if (!membership) return <p>No project found. Create one to get started.</p>;

  const feedback = await db.feedback.findMany({
    where: { projectId: membership.projectId },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { tags: { include: { tag: true } }, cluster: true },
  });

  const sentimentEmojis = ['', '😤', '😕', '😐', '🙂', '😍'];

  return (
    <div>
      <h1 style={{ fontSize: 24, marginBottom: 16 }}>Feedback Feed</h1>
      {feedback.length === 0 ? (
        <p style={{ color: '#666' }}>No feedback yet. Add the widget to your app to start collecting.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {feedback.map((fb) => (
            <div key={fb.id} style={{ border: '1px solid #eee', borderRadius: 8, padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 20 }}>{sentimentEmojis[fb.sentiment]}</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  {fb.category && <span style={{ fontSize: 12, background: '#f0f0f0', padding: '2px 8px', borderRadius: 4 }}>{fb.category}</span>}
                  {fb.cluster && fb.cluster.count > 1 && (
                    <span style={{ fontSize: 12, background: '#e8f4ff', padding: '2px 8px', borderRadius: 4 }}>{fb.cluster.count}x</span>
                  )}
                </div>
              </div>
              <p style={{ fontSize: 14 }}>{(fb.responses as any).primary}</p>
              {fb.tags.length > 0 && (
                <div style={{ marginTop: 8, display: 'flex', gap: 4 }}>
                  {fb.tags.map((ft) => (
                    <span key={ft.tagId} style={{ fontSize: 11, color: '#4F46E5', background: '#f0f0ff', padding: '1px 6px', borderRadius: 3 }}>
                      {ft.tag.name}
                    </span>
                  ))}
                </div>
              )}
              <p style={{ fontSize: 11, color: '#999', marginTop: 8 }}>{new Date(fb.createdAt).toLocaleString()}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
