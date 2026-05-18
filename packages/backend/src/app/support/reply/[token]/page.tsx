import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { ReplyForm } from './reply-form';

const categoryEmojis: Record<string, string> = {
  who: '🤷',
  what: '🧐',
  where: '🔍',
  when: '⏰',
  why: '🤔',
  how: '🛠️',
};

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default async function SupportReplyPage({
  params,
}: {
  params: { token: string };
}) {
  const { token } = params;

  const feedback = await db.feedback.findUnique({
    where: { replyToken: token },
    include: {
      comments: {
        where: { visibleToSubmitter: true },
        orderBy: { createdAt: 'asc' },
      },
      subscriptions: {
        orderBy: { createdAt: 'asc' },
        take: 1,
      },
    },
  });

  if (!feedback) {
    notFound();
  }

  const originalMessage = (feedback.responses as { primary?: string })?.primary || '';
  const category = feedback.supportCategory || null;
  const emoji = category ? (categoryEmojis[category] ?? '💬') : '💬';
  const subscriber = feedback.subscriptions[0] ?? null;

  // Determine which comments are team vs user based on subscriber name/email
  const thread = feedback.comments.map((c) => {
    const isTeam = !subscriber || (c.author !== subscriber.name && c.author !== subscriber.email);
    return { ...c, isTeam };
  });

  return (
    <div
      className="min-h-screen py-10 px-4"
      style={{ background: 'var(--bg)' }}
    >
      <div className="mx-auto w-full" style={{ maxWidth: 640 }}>

        {/* Header */}
        <div className="mb-8 flex items-center gap-3">
          <span
            className="text-2xl w-10 h-10 flex items-center justify-center rounded-xl flex-shrink-0"
            style={{ background: 'var(--accent-light)' }}
          >
            {emoji}
          </span>
          <div>
            <h1
              className="text-xl font-semibold"
              style={{ fontFamily: 'var(--font-heading)', color: 'var(--text)' }}
            >
              Support Request
            </h1>
            {category && (
              <p className="text-sm capitalize" style={{ color: 'var(--text-muted)' }}>
                {category} question
              </p>
            )}
          </div>
          <div className="ml-auto">
            <span
              className="text-xs font-medium px-2.5 py-1 rounded-full"
              style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
            >
              Too Cents
            </span>
          </div>
        </div>

        {/* Original message card */}
        <div className="card p-5 mb-6">
          <div className="flex items-center gap-2 mb-3">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0"
              style={{ background: '#E8E8E8', color: '#666' }}
            >
              {subscriber ? subscriber.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div>
              <span className="text-sm font-medium" style={{ color: 'var(--text)' }}>
                {subscriber?.name || 'You'}
              </span>
              <span className="text-xs ml-2" style={{ color: 'var(--text-muted)' }}>
                {formatDate(feedback.createdAt)}
              </span>
            </div>
          </div>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text)' }}>
            {originalMessage}
          </p>
        </div>

        {/* Conversation thread */}
        {thread.length > 0 && (
          <div className="card mb-6 overflow-hidden">
            <div
              className="px-5 py-3"
              style={{ borderBottom: '1px solid var(--border)' }}
            >
              <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
                Conversation
              </span>
            </div>
            <div className="px-5 py-4 flex flex-col gap-4">
              {thread.map((c) => (
                <div
                  key={c.id}
                  className="flex gap-3"
                  style={{ paddingLeft: c.isTeam ? 0 : 20 }}
                >
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0"
                    style={{
                      background: c.isTeam ? 'var(--accent-light)' : '#E8E8E8',
                      color: c.isTeam ? 'var(--accent)' : '#666',
                    }}
                  >
                    {c.author.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 mb-1">
                      <span className="text-sm font-medium" style={{ color: 'var(--text)' }}>
                        {c.author}
                      </span>
                      {c.isTeam && (
                        <span
                          className="text-xs px-1.5 py-0.5 rounded-full"
                          style={{
                            background: 'var(--accent-light)',
                            color: 'var(--accent)',
                            fontSize: 10,
                            fontWeight: 500,
                          }}
                        >
                          Team
                        </span>
                      )}
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {formatDate(c.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--text)' }}>
                      {c.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reply form */}
        <div className="card p-5">
          <h2
            className="text-base font-semibold mb-1"
            style={{ fontFamily: 'var(--font-heading)', color: 'var(--text)' }}
          >
            Send a reply
          </h2>
          <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
            The support team will be notified and will respond as soon as possible.
          </p>
          <ReplyForm token={token} />
        </div>

        {/* Footer */}
        <p className="text-xs text-center mt-8" style={{ color: 'var(--text-muted)' }}>
          Powered by Too Cents &mdash; closed-loop feedback
        </p>
      </div>
    </div>
  );
}
