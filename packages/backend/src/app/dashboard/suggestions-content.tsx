import { db } from '@/lib/db';
import Anthropic from '@anthropic-ai/sdk';

interface Suggestion {
  priority: 'high' | 'medium' | 'low';
  title: string;
  detail: string;
  evidence: string;
}

const priorityStyles = {
  high: { bg: '#FEE2E2', color: '#DC2626', border: '#DC2626', label: 'High' },
  medium: { bg: '#FEF3E2', color: '#B8860B', border: '#B8860B', label: 'Medium' },
  low: { bg: '#E8F5F2', color: '#1A7F6D', border: '#1A7F6D', label: 'Low' },
};

async function generateSuggestions(
  type: 'feedback' | 'support',
  items: { text: string; category: string | null; votes: number; status: string | null; sentiment: number; supportCategory: string | null; hasReply: boolean; daysOld: number }[],
): Promise<Suggestion[]> {
  if (!process.env.ANTHROPIC_API_KEY || items.length < 2) return [];

  const context = type === 'feedback'
    ? items.map((fb) => `[${fb.category || 'uncategorized'}] (${fb.votes} votes, status: ${fb.status || 'none'}, sentiment: ${fb.sentiment}/5, ${fb.daysOld}d old) "${fb.text}"`).join('\n')
    : items.map((s) => `[${s.supportCategory || 'general'}] (${s.hasReply ? 'replied' : 'NO REPLY'}, ${s.daysOld}d old) "${s.text}"`).join('\n');

  const prompt = type === 'feedback'
    ? `You are analyzing real user feedback for a product team. Based on the data below, provide 4-6 specific, actionable suggestions to improve the product. Consider:
- High-vote items that aren't being worked on
- Patterns across bug reports
- Feature requests that would address multiple complaints
- UX issues that could be quick wins
- Items that have been sitting without status for too long

Each suggestion must reference specific feedback items as evidence.

User feedback data:
${context}

Reply in this exact JSON format (no other text):
[
  {"priority": "high", "title": "short title (8 words max)", "detail": "what to do and why (25 words max)", "evidence": "which feedback items support this (15 words max)"}
]`
    : `You are analyzing real support requests for a product team. Based on the data below, provide 4-6 specific, actionable suggestions to improve support operations and reduce incoming tickets. Consider:
- Common question patterns that could be addressed with documentation
- Unreplied requests that need immediate attention
- Recurring issues that indicate product problems
- Process improvements for faster resolution
- Self-service opportunities to reduce ticket volume

Each suggestion must reference specific support data as evidence.

Support request data:
${context}

Reply in this exact JSON format (no other text):
[
  {"priority": "high", "title": "short title (8 words max)", "detail": "what to do and why (25 words max)", "evidence": "which support items support this (15 words max)"}
]`;

  try {
    const client = new Anthropic();
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1000,
      messages: [{ role: 'user', content: prompt }],
    });

    const text = (response.content[0] as { text: string }).text;
    const parsed = JSON.parse(text);
    return parsed.filter((s: any) => s.priority && s.title && s.detail && s.evidence);
  } catch (err) {
    console.error(`AI suggestions (${type}) failed:`, err);
    return [];
  }
}

function SuggestionCard({ suggestion }: { suggestion: Suggestion }) {
  const style = priorityStyles[suggestion.priority];
  return (
    <div
      className="card p-5 flex gap-4"
      style={{ borderLeft: `3px solid ${style.border}` }}
    >
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-1.5">
          <span
            className="text-xs font-semibold px-2 py-0.5 rounded-full"
            style={{ background: style.bg, color: style.color }}
          >
            {style.label}
          </span>
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
            {suggestion.title}
          </h3>
        </div>
        <p className="text-sm mb-2" style={{ color: 'var(--text)' }}>
          {suggestion.detail}
        </p>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Evidence: {suggestion.evidence}
        </p>
      </div>
    </div>
  );
}

export async function SuggestionsContent({ projectId }: { projectId: string }) {
  const now = new Date();

  // Fetch real feedback data
  const feedbackItems = await db.feedback.findMany({
    where: { projectId, type: 'feedback', status: { not: 'delete' } },
    select: { responses: true, category: true, votes: true, status: true, sentiment: true, createdAt: true },
    orderBy: { votes: 'desc' },
    take: 50,
  });

  const feedbackForAI = feedbackItems.map((fb) => ({
    text: (fb.responses as any)?.primary || '',
    category: fb.category,
    votes: fb.votes,
    status: fb.status,
    sentiment: fb.sentiment,
    supportCategory: null,
    hasReply: false,
    daysOld: Math.floor((now.getTime() - fb.createdAt.getTime()) / (1000 * 60 * 60 * 24)),
  }));

  // Fetch real support data
  const supportItems = await db.feedback.findMany({
    where: { projectId, type: 'support' },
    select: {
      responses: true,
      supportCategory: true,
      status: true,
      createdAt: true,
      comments: { where: { visibleToSubmitter: true }, select: { author: true } },
      subscriptions: { take: 1, select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  const supportForAI = supportItems.map((s) => {
    const subscriberName = s.subscriptions[0]?.name || '';
    const hasTeamReply = s.comments.some((c) => c.author !== subscriberName);
    return {
      text: (s.responses as any)?.primary || '',
      category: null,
      votes: 0,
      status: s.status,
      sentiment: 0,
      supportCategory: s.supportCategory,
      hasReply: hasTeamReply,
      daysOld: Math.floor((now.getTime() - s.createdAt.getTime()) / (1000 * 60 * 60 * 24)),
    };
  });

  // Generate suggestions in parallel
  const [feedbackSuggestions, supportSuggestions] = await Promise.all([
    generateSuggestions('feedback', feedbackForAI),
    generateSuggestions('support', supportForAI),
  ]);

  const noApiKey = !process.env.ANTHROPIC_API_KEY;

  return (
    <div className="flex flex-col gap-10">
      {/* Feedback suggestions */}
      <section>
        <div className="flex items-center gap-3 mb-4">
          <span className="text-xl">{'\u{1F4AC}'}</span>
          <div>
            <h2 className="text-lg font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>
              Product Improvements
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Based on {feedbackForAI.length} feedback items
            </p>
          </div>
        </div>

        {noApiKey ? (
          <div className="card p-6 text-center">
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Add an ANTHROPIC_API_KEY environment variable to enable AI suggestions.
            </p>
          </div>
        ) : feedbackForAI.length < 2 ? (
          <div className="card p-6 text-center">
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Need at least 2 feedback items to generate suggestions.
            </p>
          </div>
        ) : feedbackSuggestions.length === 0 ? (
          <div className="card p-6 text-center">
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Could not generate suggestions. Try again later.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {feedbackSuggestions.map((s, i) => (
              <SuggestionCard key={i} suggestion={s} />
            ))}
          </div>
        )}
      </section>

      {/* Support suggestions */}
      <section>
        <div className="flex items-center gap-3 mb-4">
          <span className="text-xl">{'\u{1F3A7}'}</span>
          <div>
            <h2 className="text-lg font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>
              Support Operations
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Based on {supportForAI.length} support requests
            </p>
          </div>
        </div>

        {noApiKey ? (
          <div className="card p-6 text-center">
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Add an ANTHROPIC_API_KEY environment variable to enable AI suggestions.
            </p>
          </div>
        ) : supportForAI.length < 2 ? (
          <div className="card p-6 text-center">
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Need at least 2 support requests to generate suggestions.
            </p>
          </div>
        ) : supportSuggestions.length === 0 ? (
          <div className="card p-6 text-center">
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Could not generate suggestions. Try again later.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {supportSuggestions.map((s, i) => (
              <SuggestionCard key={i} suggestion={s} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
