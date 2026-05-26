import { db } from '@/lib/db';
import { createAiClient } from '@/lib/ai/client';

interface LinkedItem {
  id: string;
  text: string;
  votes: number;
  status: string | null;
  category: string | null;
  sentiment: number;
  supportCategory: string | null;
  hasReply: boolean;
  daysOld: number;
  type: 'feedback' | 'support';
}

interface Suggestion {
  priority: 'high' | 'medium' | 'low';
  title: string;
  action: string;
  items: LinkedItem[];
}

const priorityStyles = {
  high: { bg: 'var(--pill-red-bg)', color: 'var(--pill-red-text)', border: 'var(--pill-red-text)', label: 'High' },
  medium: { bg: 'var(--badge-bg)', color: 'var(--badge-text)', border: '#B8860B', label: 'Medium' },
  low: { bg: '#E8F5F2', color: '#1A7F6D', border: '#1A7F6D', label: 'Low' },
};

const categoryLabels: Record<string, { label: string; bg: string; color: string }> = {
  bug: { label: 'Bug', bg: 'var(--pill-red-bg)', color: 'var(--pill-red-text)' },
  ux_issue: { label: 'UX Issue', bg: 'var(--badge-bg)', color: 'var(--badge-text)' },
  feature_request: { label: 'Feature Request', bg: '#E0E7FF', color: '#4338CA' },
  question: { label: 'Question', bg: 'var(--tag-bg)', color: 'var(--tag-text)' },
};

const statusLabels: Record<string, { label: string; bg: string; color: string }> = {
  waiting: { label: 'Waiting', bg: 'var(--badge-bg)', color: 'var(--badge-text)' },
  in_dev: { label: 'In Dev', bg: '#E8F5F2', color: '#1A7F6D' },
  in_progress: { label: 'In Progress', bg: '#E0E7FF', color: '#4338CA' },
  resolved: { label: 'Resolved', bg: '#E8F5F2', color: '#1A7F6D' },
};

const sentimentEmojis = ['', '\u{1F624}', '\u{1F615}', '\u{1F610}', '\u{1F642}', '\u{1F60D}'];

// --- AI generation ---

async function generateAISuggestions(
  type: 'feedback' | 'support',
  items: LinkedItem[],
): Promise<Suggestion[]> {
  if (!process.env.MORPHEUS_API_KEY || items.length < 2) return [];

  const indexed = items.map((fb, i) => {
    if (type === 'feedback') {
      return `[#${i}] [${fb.category || 'uncategorized'}] ${fb.votes} votes, status: ${fb.status || 'none'}, sentiment: ${fb.sentiment}/5, ${fb.daysOld}d old — "${fb.text}"`;
    }
    return `[#${i}] [${fb.supportCategory || 'general'}] ${fb.hasReply ? 'replied' : 'NO REPLY'}, status: ${fb.status || 'open'}, ${fb.daysOld}d old — "${fb.text}"`;
  }).join('\n');

  const prompt = type === 'feedback'
    ? `Analyze this user feedback. Provide 4-6 actionable suggestions. Each must reference specific items by their #index numbers.

${indexed}

Reply in this exact JSON (no other text):
[{"priority":"high","title":"8 words max","action":"specific next step, 20 words max","itemIndices":[0,3,5]}]`
    : `Analyze these support requests. Provide 4-6 actionable suggestions. Each must reference specific items by their #index numbers.

${indexed}

Reply in this exact JSON (no other text):
[{"priority":"high","title":"8 words max","action":"specific next step, 20 words max","itemIndices":[0,2]}]`;

  try {
    const ai = await createAiClient();
    if (!ai) return [];
    const response = await ai.client.messages.create({
      model: ai.model,
      max_tokens: 1000,
      messages: [{ role: 'user', content: prompt }],
    });

    const text = (response.content[0] as { text: string }).text;
    const parsed = JSON.parse(text);
    return parsed
      .filter((s: any) => s.priority && s.title && s.action && Array.isArray(s.itemIndices))
      .map((s: any) => ({
        priority: s.priority,
        title: s.title,
        action: s.action,
        items: s.itemIndices
          .filter((i: number) => i >= 0 && i < items.length)
          .map((i: number) => items[i]),
      }));
  } catch (err) {
    console.error(`AI suggestions (${type}) failed:`, err);
    return [];
  }
}

// --- Fallback builders ---

function buildFeedbackFallback(items: LinkedItem[]): Suggestion[] {
  const suggestions: Suggestion[] = [];

  const hotUnworked = items
    .filter((fb) => fb.votes >= 3 && fb.status !== 'in_dev' && fb.status !== 'delete')
    .sort((a, b) => b.votes - a.votes);
  if (hotUnworked.length > 0) {
    suggestions.push({
      priority: 'high',
      title: 'Start working on highest-voted items',
      action: `${hotUnworked.length} items have 3+ votes but aren't in dev. Pick the top one and move it to "In Dev" now.`,
      items: hotUnworked.slice(0, 4),
    });
  }

  const openBugs = items.filter((fb) => fb.category === 'bug' && fb.status !== 'in_dev' && fb.status !== 'delete');
  if (openBugs.length >= 2) {
    suggestions.push({
      priority: 'high',
      title: 'Fix open bugs before building features',
      action: `${openBugs.length} bugs have no dev status. Bugs erode trust — assign an owner and move to "In Dev".`,
      items: openBugs.slice(0, 4),
    });
  }

  const stale = items.filter((fb) => !fb.status && fb.daysOld >= 3).sort((a, b) => b.daysOld - a.daysOld);
  if (stale.length > 0) {
    suggestions.push({
      priority: 'medium',
      title: 'Triage items sitting without a status',
      action: `${stale.length} items have no status. Review each one — set to Waiting, In Dev, or Delete.`,
      items: stale.slice(0, 4),
    });
  }

  const features = items.filter((fb) => fb.category === 'feature_request').sort((a, b) => b.votes - a.votes);
  if (features.length >= 2) {
    suggestions.push({
      priority: 'medium',
      title: 'Group and prioritize feature requests',
      action: `${features.length} feature requests. Look for themes — can one change address multiple requests?`,
      items: features.slice(0, 4),
    });
  }

  const angry = items.filter((fb) => fb.sentiment <= 2).sort((a, b) => a.sentiment - b.sentiment);
  if (angry.length >= 2) {
    suggestions.push({
      priority: 'medium',
      title: 'Address frustrated users to prevent churn',
      action: `${angry.length} items have sentiment 1-2. These users may leave — resolving their issues is urgent.`,
      items: angry.slice(0, 4),
    });
  }

  const uxIssues = items.filter((fb) => fb.category === 'ux_issue' && fb.status !== 'in_dev');
  if (uxIssues.length >= 2) {
    suggestions.push({
      priority: 'low',
      title: 'Ship quick UX wins for easy impact',
      action: `${uxIssues.length} UX issues are often cheaper to fix than feature builds. Review for quick wins.`,
      items: uxIssues.slice(0, 4),
    });
  }

  return suggestions.slice(0, 6);
}

function buildSupportFallback(items: LinkedItem[]): Suggestion[] {
  const suggestions: Suggestion[] = [];

  const unreplied = items.filter((s) => !s.hasReply && s.status !== 'resolved').sort((a, b) => b.daysOld - a.daysOld);
  if (unreplied.length > 0) {
    suggestions.push({
      priority: 'high',
      title: 'Reply to unanswered support requests',
      action: `${unreplied.length} requests have no team reply. Reply to the oldest ones first — every hour matters.`,
      items: unreplied.slice(0, 4),
    });
  }

  const categoryCounts: Record<string, LinkedItem[]> = {};
  for (const s of items) {
    const cat = s.supportCategory || 'general';
    if (!categoryCounts[cat]) categoryCounts[cat] = [];
    categoryCounts[cat].push(s);
  }
  const topCat = Object.entries(categoryCounts).sort((a, b) => b[1].length - a[1].length)[0];
  if (topCat && topCat[1].length >= 2) {
    suggestions.push({
      priority: 'medium',
      title: `Write a help doc for "${topCat[0]}" questions`,
      action: `${topCat[1].length} of ${items.length} requests are "${topCat[0]}" questions. An FAQ could deflect these.`,
      items: topCat[1].slice(0, 4),
    });
  }

  const staleOpen = items.filter((s) => s.hasReply && s.status !== 'resolved' && s.daysOld >= 3).sort((a, b) => b.daysOld - a.daysOld);
  if (staleOpen.length > 0) {
    suggestions.push({
      priority: 'medium',
      title: 'Close or follow up on stale threads',
      action: `${staleOpen.length} conversations are open ${Math.max(...staleOpen.map((s) => s.daysOld))}+ days. Follow up or resolve.`,
      items: staleOpen.slice(0, 4),
    });
  }

  const resolved = items.filter((s) => s.status === 'resolved').length;
  const resolveRate = items.length > 0 ? Math.round((resolved / items.length) * 100) : 0;
  const unresolved = items.filter((s) => s.status !== 'resolved').sort((a, b) => b.daysOld - a.daysOld);
  if (resolveRate < 50 && unresolved.length >= 3) {
    suggestions.push({
      priority: 'medium',
      title: 'Improve resolution rate from ' + resolveRate + '%',
      action: `Only ${resolved} of ${items.length} resolved. Set a 48h resolution target. Start with the oldest.`,
      items: unresolved.slice(0, 4),
    });
  }

  if (suggestions.length === 0) {
    suggestions.push({
      priority: 'low',
      title: 'Support queue looks healthy',
      action: 'No urgent issues detected. Keep monitoring response times and resolution rates.',
      items: items.slice(0, 2),
    });
  }

  return suggestions.slice(0, 6);
}

// --- Components ---

function ItemCard({ item }: { item: LinkedItem }) {
  const cat = item.type === 'feedback' && item.category ? categoryLabels[item.category] : null;
  const stat = item.status ? statusLabels[item.status] : null;

  return (
    <div
      className="flex items-start gap-3 px-3 py-2.5 rounded-lg"
      style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}
    >
      {/* Left indicator */}
      {item.type === 'feedback' ? (
        <div className="flex flex-col items-center" style={{ minWidth: 28 }}>
          <span className="text-base leading-none">{sentimentEmojis[item.sentiment] || ''}</span>
          {item.votes > 0 && (
            <span className="text-xs font-semibold mt-0.5" style={{ color: 'var(--accent)' }}>{item.votes}</span>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center" style={{ minWidth: 28 }}>
          <span
            className="w-5 h-5 rounded-full flex items-center justify-center"
            style={{
              background: item.hasReply ? '#E8F5F2' : 'var(--pill-red-bg)',
              fontSize: 10,
            }}
          >
            {item.hasReply ? '\u2713' : '!'}
          </span>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="text-xs leading-relaxed" style={{ color: 'var(--text)' }}>
          {item.text.length > 80 ? item.text.slice(0, 80) + '...' : item.text}
        </p>
        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
          {cat && (
            <span className="text-xs px-1.5 py-0.5 rounded-full" style={{ background: cat.bg, color: cat.color, fontSize: 10 }}>
              {cat.label}
            </span>
          )}
          {stat && (
            <span className="text-xs px-1.5 py-0.5 rounded-full" style={{ background: stat.bg, color: stat.color, fontSize: 10 }}>
              {stat.label}
            </span>
          )}
          <span className="text-xs" style={{ color: 'var(--text-muted)', fontSize: 10 }}>
            {item.daysOld}d ago
          </span>
        </div>
      </div>
    </div>
  );
}

function SuggestionCard({ suggestion }: { suggestion: Suggestion }) {
  const style = priorityStyles[suggestion.priority];
  return (
    <div
      className="card overflow-hidden"
      style={{ borderLeft: `3px solid ${style.border}` }}
    >
      <div className="p-5">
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
        <p className="text-sm" style={{ color: 'var(--text)' }}>
          {suggestion.action}
        </p>
      </div>

      {suggestion.items.length > 0 && (
        <div className="px-5 pb-4 flex flex-col gap-2">
          <span className="text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
            Related items ({suggestion.items.length})
          </span>
          {suggestion.items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}

// --- Main ---

export async function SuggestionsContent({ projectId }: { projectId: string }) {
  const now = new Date();

  const feedbackItems = await db.feedback.findMany({
    where: { projectId, type: 'feedback', OR: [{ status: null }, { status: { notIn: ['delete'] } }] },
    select: { id: true, responses: true, category: true, votes: true, status: true, sentiment: true, createdAt: true },
    orderBy: { votes: 'desc' },
    take: 50,
  });

  const feedbackLinked: LinkedItem[] = feedbackItems.map((fb) => ({
    id: fb.id,
    text: (fb.responses as any)?.primary || '',
    votes: fb.votes,
    status: fb.status,
    category: fb.category,
    sentiment: fb.sentiment,
    supportCategory: null,
    hasReply: false,
    daysOld: Math.floor((now.getTime() - fb.createdAt.getTime()) / (1000 * 60 * 60 * 24)),
    type: 'feedback',
  }));

  const supportItems = await db.feedback.findMany({
    where: { projectId, type: 'support' },
    select: {
      id: true,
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

  const supportLinked: LinkedItem[] = supportItems.map((s) => {
    const subscriberName = s.subscriptions[0]?.name || '';
    return {
      id: s.id,
      text: (s.responses as any)?.primary || '',
      votes: 0,
      status: s.status,
      category: null,
      sentiment: 0,
      supportCategory: s.supportCategory,
      hasReply: s.comments.some((c) => c.author !== subscriberName),
      daysOld: Math.floor((now.getTime() - s.createdAt.getTime()) / (1000 * 60 * 60 * 24)),
      type: 'support',
    };
  });

  let [feedbackSuggestions, supportSuggestions] = await Promise.all([
    generateAISuggestions('feedback', feedbackLinked),
    generateAISuggestions('support', supportLinked),
  ]);

  if (feedbackSuggestions.length === 0 && feedbackLinked.length >= 2) {
    feedbackSuggestions = buildFeedbackFallback(feedbackLinked);
  }
  if (supportSuggestions.length === 0 && supportLinked.length >= 2) {
    supportSuggestions = buildSupportFallback(supportLinked);
  }

  return (
    <div className="flex flex-col gap-10">
      <section>
        <div className="flex items-center gap-3 mb-4">
          <span className="text-xl">{'\u{1F4AC}'}</span>
          <div>
            <h2 className="text-lg font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>
              Product Improvements
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Based on {feedbackLinked.length} feedback items
            </p>
          </div>
        </div>

        {feedbackLinked.length < 2 ? (
          <div className="card p-8 text-center">
            <div className="text-4xl mb-3">{'\u{1F4A1}'}</div>
            <h3 className="text-base font-semibold mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
              Not enough data yet
            </h3>
            <p className="text-sm max-w-sm mx-auto" style={{ color: 'var(--text-muted)' }}>
              Once you have at least 2 feedback items, we&apos;ll analyze patterns and suggest what to work on next.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {feedbackSuggestions.map((s, i) => (
              <SuggestionCard key={i} suggestion={s} />
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center gap-3 mb-4">
          <span className="text-xl">{'\u{1F3A7}'}</span>
          <div>
            <h2 className="text-lg font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>
              Support Operations
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Based on {supportLinked.length} support requests
            </p>
          </div>
        </div>

        {supportLinked.length < 2 ? (
          <div className="card p-8 text-center">
            <div className="text-4xl mb-3">{'\u{1F3AF}'}</div>
            <h3 className="text-base font-semibold mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
              Waiting for support data
            </h3>
            <p className="text-sm max-w-sm mx-auto" style={{ color: 'var(--text-muted)' }}>
              After 2+ support requests come in, we&apos;ll spot trends and recommend how to improve response times.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {supportSuggestions.map((s, i) => (
              <SuggestionCard key={i} suggestion={s} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
