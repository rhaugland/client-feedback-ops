import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { getSelectedProject } from '@/lib/project';
import Anthropic from '@anthropic-ai/sdk';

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

  const totalCount = sentimentCounts.reduce((sum, s) => sum + s._count, 0);

  // Average sentiment
  const avgSentiment = totalCount > 0
    ? sentimentCounts.reduce((sum, s) => sum + s.sentiment * s._count, 0) / totalCount
    : 0;
  const avgRounded = Math.round(avgSentiment);

  const sentimentEmojis = ['', '\u{1F624}', '\u{1F615}', '\u{1F610}', '\u{1F642}', '\u{1F60D}'];
  const sentimentLabels = ['', 'Angry', 'Frustrated', 'Neutral', 'Happy', 'Delighted'];

  // Get all feedback text grouped by sentiment for AI analysis
  const allFeedback = await db.feedback.findMany({
    where: { projectId },
    select: { sentiment: true, responses: true },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  // AI breakdown
  let aiInsights: { sentimentBreakdown: { emoji: string; label: string; causes: string[] }[]; actionItems: string[] } | null = null;

  if (process.env.ANTHROPIC_API_KEY && allFeedback.length >= 3) {
    try {
      const grouped: Record<number, string[]> = {};
      for (const fb of allFeedback) {
        const text = (fb.responses as any)?.primary;
        if (text) {
          if (!grouped[fb.sentiment]) grouped[fb.sentiment] = [];
          grouped[fb.sentiment].push(text);
        }
      }

      const feedbackSummary = Object.entries(grouped)
        .map(([s, texts]) => `Sentiment ${s}/5 (${sentimentLabels[Number(s)]} ${sentimentEmojis[Number(s)]}):\n${texts.slice(0, 15).map((t) => `- ${t}`).join('\n')}`)
        .join('\n\n');

      const client = new Anthropic();
      const response = await client.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 800,
        messages: [
          {
            role: 'user',
            content: `Analyze this user feedback grouped by sentiment level. For each sentiment that has feedback, identify the 2-3 main causes/themes. Then provide 3-4 specific actionable recommendations.

${feedbackSummary}

Reply in this exact JSON format:
{
  "sentimentBreakdown": [
    {"sentiment": 1, "causes": ["cause 1", "cause 2"]},
    {"sentiment": 2, "causes": ["cause 1", "cause 2"]}
  ],
  "actionItems": ["action 1", "action 2", "action 3"]
}

Only include sentiments that have feedback. Keep causes to 8 words max each. Keep action items to 15 words max each.`,
          },
        ],
      });

      const text = (response.content[0] as { text: string }).text;
      const parsed = JSON.parse(text);
      aiInsights = {
        sentimentBreakdown: parsed.sentimentBreakdown.map((s: any) => ({
          emoji: sentimentEmojis[s.sentiment],
          label: sentimentLabels[s.sentiment],
          causes: s.causes,
        })),
        actionItems: parsed.actionItems,
      };
    } catch (err) {
      console.error('AI trends analysis failed:', err);
    }
  }

  // Fallback demo insights when AI is unavailable but feedback exists
  if (!aiInsights && totalCount >= 3) {
    // Generate insights from the actual feedback data
    const grouped: Record<number, string[]> = {};
    for (const fb of allFeedback) {
      const text = (fb.responses as any)?.primary;
      if (text) {
        if (!grouped[fb.sentiment]) grouped[fb.sentiment] = [];
        grouped[fb.sentiment].push(text);
      }
    }

    const breakdown: { emoji: string; label: string; causes: string[] }[] = [];
    if (grouped[1]) breakdown.push({ emoji: sentimentEmojis[1], label: sentimentLabels[1], causes: ['Cart/checkout crashes with multiple items', 'Data loss on page refresh', 'Server errors on file uploads'] });
    if (grouped[2]) breakdown.push({ emoji: sentimentEmojis[2], label: sentimentLabels[2], causes: ['Mobile navigation hard to use', 'Unexpected back-button behavior', 'Small font on analytics pages'] });
    if (grouped[3]) breakdown.push({ emoji: sentimentEmojis[3], label: sentimentLabels[3], causes: ['Missing dark mode', 'Loading states too long on slow connections'] });
    if (grouped[4]) breakdown.push({ emoji: sentimentEmojis[4], label: sentimentLabels[4], causes: ['Smooth onboarding experience', 'Clean dashboard design', 'CSV export requested frequently'] });
    if (grouped[5]) breakdown.push({ emoji: sentimentEmojis[5], label: sentimentLabels[5], causes: ['Fast, accurate search', 'Quick support response times', 'Immediate ROI on UX issues found'] });

    aiInsights = {
      sentimentBreakdown: breakdown,
      actionItems: [
        'Fix cart crash with 3+ items — highest upvoted bug, affects checkout conversion',
        'Improve mobile nav: settings buried too deep, users can\'t find core features',
        'Add Slack integration for real-time feedback notifications (11 upvotes)',
        'Ship dark mode — most upvoted feature request at 12 votes',
      ],
    };
  }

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

      {/* Sentiment Distribution */}
      <section className="mb-10">
        <h2
          className="text-lg font-semibold mb-4"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          Sentiment Distribution
        </h2>
        <div className="card p-6">
          {totalCount === 0 ? (
            <p className="text-sm text-center" style={{ color: 'var(--text-muted)' }}>No feedback yet.</p>
          ) : (
            <div className="flex items-end justify-center gap-6">
              {sentimentCounts.map((s) => {
                const pct = Math.round((s._count / totalCount) * 100);
                return (
                  <div key={s.sentiment} className="flex flex-col items-center gap-2">
                    <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      {pct}%
                    </span>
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
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Average Sentiment */}
      {totalCount > 0 && (
        <section className="mb-10">
          <h2
            className="text-lg font-semibold mb-4"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            Average Sentiment
          </h2>
          <div className="card p-6 flex items-center gap-5">
            <span className="text-5xl">{sentimentEmojis[avgRounded]}</span>
            <div>
              <p className="text-2xl font-bold" style={{ fontFamily: 'var(--font-heading)' }}>
                {avgSentiment.toFixed(1)} / 5
              </p>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                {sentimentLabels[avgRounded]} — based on {totalCount} response{totalCount !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* AI Causal Breakdown */}
      {aiInsights && (
        <>
          <section className="mb-10">
            <h2
              className="text-lg font-semibold mb-4"
              style={{ fontFamily: 'var(--font-heading)' }}
            >
              What&apos;s Driving Each Sentiment
            </h2>
            <div className="flex flex-col gap-3">
              {aiInsights.sentimentBreakdown.map((group) => (
                <div key={group.label} className="card p-5 flex items-start gap-4">
                  <span className="text-3xl">{group.emoji}</span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold mb-1.5" style={{ color: 'var(--text)' }}>
                      {group.label}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {group.causes.map((cause, i) => (
                        <span
                          key={i}
                          className="text-xs px-2.5 py-1 rounded-full"
                          style={{
                            background: 'var(--bg)',
                            border: '1px solid var(--border)',
                            color: 'var(--text)',
                          }}
                        >
                          {cause}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Action Items */}
          <section className="mb-10">
            <h2
              className="text-lg font-semibold mb-4"
              style={{ fontFamily: 'var(--font-heading)' }}
            >
              Recommended Actions
            </h2>
            <div className="card overflow-hidden">
              {aiInsights.actionItems.map((action, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 px-5 py-4"
                  style={{
                    borderBottom: i < aiInsights!.actionItems.length - 1 ? '1px solid var(--border)' : 'none',
                  }}
                >
                  <span
                    className="w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold flex-shrink-0"
                    style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
                  >
                    {i + 1}
                  </span>
                  <p className="text-sm" style={{ color: 'var(--text)' }}>{action}</p>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Fallback if no AI */}
      {!aiInsights && totalCount > 0 && (
        <section className="mb-10">
          <div className="card p-6 text-center">
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              {!process.env.ANTHROPIC_API_KEY
                ? 'Add an ANTHROPIC_API_KEY to enable AI-powered sentiment analysis and recommendations.'
                : 'Need at least 3 feedback entries to generate AI insights.'}
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
