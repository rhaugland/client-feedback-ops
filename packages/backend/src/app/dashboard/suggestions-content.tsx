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

type FeedbackInput = { text: string; category: string | null; votes: number; status: string | null; sentiment: number; daysOld: number };
type SupportInput = { text: string; supportCategory: string | null; hasReply: boolean; daysOld: number; status: string | null };

function buildFeedbackFallback(items: FeedbackInput[]): Suggestion[] {
  const suggestions: Suggestion[] = [];

  // High-vote items not in dev
  const hotUnworked = items.filter((fb) => fb.votes >= 3 && fb.status !== 'in_dev').sort((a, b) => b.votes - a.votes);
  if (hotUnworked.length > 0) {
    const top = hotUnworked[0];
    suggestions.push({
      priority: 'high',
      title: 'Prioritize highest-voted unworked items',
      detail: `"${top.text.slice(0, 60)}${top.text.length > 60 ? '...' : ''}" has ${top.votes} votes but isn't in dev. Start here for max user impact.`,
      evidence: `${hotUnworked.length} items with 3+ votes not yet in development`,
    });
  }

  // Bug cluster
  const bugs = items.filter((fb) => fb.category === 'bug');
  const openBugs = bugs.filter((fb) => fb.status !== 'in_dev' && fb.status !== 'delete');
  if (openBugs.length >= 2) {
    suggestions.push({
      priority: 'high',
      title: 'Address open bug backlog',
      detail: `${openBugs.length} bug reports are unaddressed. Bugs erode trust faster than missing features — fix before building new.`,
      evidence: `${openBugs.length} of ${bugs.length} total bugs have no dev status`,
    });
  }

  // Stale items
  const stale = items.filter((fb) => !fb.status && fb.daysOld >= 3);
  if (stale.length > 0) {
    suggestions.push({
      priority: 'medium',
      title: 'Triage untouched feedback items',
      detail: `${stale.length} items have been sitting with no status for ${Math.max(...stale.map((fb) => fb.daysOld))}+ days. Set a status or assign an owner.`,
      evidence: `${stale.length} items with no status, oldest ${Math.max(...stale.map((fb) => fb.daysOld))}d`,
    });
  }

  // Feature requests
  const features = items.filter((fb) => fb.category === 'feature_request');
  if (features.length >= 2) {
    const topFeature = features.sort((a, b) => b.votes - a.votes)[0];
    suggestions.push({
      priority: 'medium',
      title: 'Review top feature requests together',
      detail: `${features.length} feature requests — the top one has ${topFeature.votes} votes. Group related requests to find themes before building.`,
      evidence: `${features.length} feature requests, top: "${topFeature.text.slice(0, 40)}..."`,
    });
  }

  // Low sentiment
  const angry = items.filter((fb) => fb.sentiment <= 2);
  if (angry.length >= 2) {
    suggestions.push({
      priority: 'medium',
      title: 'Investigate low-sentiment feedback',
      detail: `${angry.length} items have sentiment 2 or below. These users are frustrated — resolving their issues prevents churn.`,
      evidence: `${angry.length} items with sentiment 1-2 out of ${items.length} total`,
    });
  }

  // Unowned items
  const noOwner = items.filter((fb) => fb.status && fb.status !== 'delete' && !('owner' in fb));
  if (items.filter((fb) => fb.status === 'waiting' || fb.status === 'in_dev').length > 0) {
    suggestions.push({
      priority: 'low',
      title: 'Ensure all active items have owners',
      detail: 'Items in "waiting" or "in dev" should have a named owner so nothing falls through the cracks.',
      evidence: `${items.filter((fb) => fb.status === 'waiting' || fb.status === 'in_dev').length} items with active statuses`,
    });
  }

  return suggestions.slice(0, 6);
}

function buildSupportFallback(items: SupportInput[]): Suggestion[] {
  const suggestions: Suggestion[] = [];

  // Unreplied requests
  const unreplied = items.filter((s) => !s.hasReply && s.status !== 'resolved');
  if (unreplied.length > 0) {
    const oldest = Math.max(...unreplied.map((s) => s.daysOld));
    suggestions.push({
      priority: 'high',
      title: 'Reply to unanswered support requests',
      detail: `${unreplied.length} requests have no team reply — the oldest has been waiting ${oldest}d. Every hour without a reply hurts trust.`,
      evidence: `${unreplied.length} unreplied requests, oldest ${oldest}d`,
    });
  }

  // Common question categories
  const categoryCounts: Record<string, number> = {};
  for (const s of items) {
    const cat = s.supportCategory || 'general';
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  }
  const topCategory = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])[0];
  if (topCategory && topCategory[1] >= 2) {
    suggestions.push({
      priority: 'medium',
      title: `Create FAQ for "${topCategory[0]}" questions`,
      detail: `${topCategory[1]} of ${items.length} requests are "${topCategory[0]}" questions. A help article or FAQ could deflect these before they become tickets.`,
      evidence: `${topCategory[1]} requests in the "${topCategory[0]}" category`,
    });
  }

  // Stale open conversations
  const staleOpen = items.filter((s) => s.hasReply && s.status !== 'resolved' && s.daysOld >= 3);
  if (staleOpen.length > 0) {
    suggestions.push({
      priority: 'medium',
      title: 'Close or follow up on stale conversations',
      detail: `${staleOpen.length} conversations have a reply but aren't resolved after ${Math.max(...staleOpen.map((s) => s.daysOld))}+ days. Follow up or mark resolved.`,
      evidence: `${staleOpen.length} open conversations older than 3 days`,
    });
  }

  // Resolution rate
  const resolved = items.filter((s) => s.status === 'resolved').length;
  const resolveRate = items.length > 0 ? Math.round((resolved / items.length) * 100) : 0;
  if (resolveRate < 50 && items.length >= 3) {
    suggestions.push({
      priority: 'medium',
      title: 'Improve support resolution rate',
      detail: `Only ${resolveRate}% of requests are resolved. Set a target to resolve or close all requests within 48 hours.`,
      evidence: `${resolved} of ${items.length} requests marked resolved (${resolveRate}%)`,
    });
  }

  // Volume trend
  const recentItems = items.filter((s) => s.daysOld <= 7).length;
  const olderItems = items.filter((s) => s.daysOld > 7).length;
  if (recentItems > olderItems && items.length >= 4) {
    suggestions.push({
      priority: 'low',
      title: 'Support volume is trending up',
      detail: `${recentItems} requests in the last 7 days vs ${olderItems} prior. Consider if a product issue is driving increased tickets.`,
      evidence: `${recentItems} recent vs ${olderItems} older requests`,
    });
  }

  if (suggestions.length === 0) {
    suggestions.push({
      priority: 'low',
      title: 'Support queue looks healthy',
      detail: 'No urgent issues detected. Keep monitoring response times and resolution rates.',
      evidence: `${items.length} total requests analyzed`,
    });
  }

  return suggestions.slice(0, 6);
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
  let [feedbackSuggestions, supportSuggestions] = await Promise.all([
    generateSuggestions('feedback', feedbackForAI),
    generateSuggestions('support', supportForAI),
  ]);

  // Fallback: generate suggestions from the data itself when AI is unavailable
  if (feedbackSuggestions.length === 0 && feedbackForAI.length >= 2) {
    feedbackSuggestions = buildFeedbackFallback(feedbackForAI);
  }
  if (supportSuggestions.length === 0 && supportForAI.length >= 2) {
    supportSuggestions = buildSupportFallback(supportForAI);
  }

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

        {feedbackForAI.length < 2 ? (
          <div className="card p-6 text-center">
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Need at least 2 feedback items to generate suggestions.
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

        {supportForAI.length < 2 ? (
          <div className="card p-6 text-center">
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Need at least 2 support requests to generate suggestions.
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
