import { createAiClient } from '@/lib/ai/client';

interface ProjectSummary {
  id: string;
  name: string;
  feedbackCount: number;
  supportCount: number;
  avgSentiment: number;
  topCategory: string | null;
  topCategoryCount: number;
}

interface FeedbackItem {
  projectName: string;
  type: string;
  text: string;
  sentiment: number;
  category: string | null;
  supportCategory: string | null;
  votes: number;
}

interface CrossProjectInsight {
  type: 'strength' | 'weakness' | 'opportunity';
  title: string;
  action: string;
  items: FeedbackItem[];
}

const sentimentEmojis = ['', '\u{1F624}', '\u{1F615}', '\u{1F610}', '\u{1F642}', '\u{1F60D}'];

const insightStyles = {
  strength: { bg: '#E8F5F2', color: '#1A7F6D', border: '#1A7F6D', icon: '\u{1F4AA}', label: 'Strength' },
  weakness: { bg: 'var(--pill-red-bg)', color: 'var(--pill-red-text)', border: 'var(--pill-red-text)', icon: '\u26A0\uFE0F', label: 'Weakness' },
  opportunity: { bg: '#E0E7FF', color: '#4338CA', border: '#4338CA', icon: '\u{1F4A1}', label: 'Opportunity' },
};

const categoryLabels: Record<string, { label: string; bg: string; color: string }> = {
  bug: { label: 'Bug', bg: 'var(--pill-red-bg)', color: 'var(--pill-red-text)' },
  ux_issue: { label: 'UX Issue', bg: 'var(--badge-bg)', color: 'var(--badge-text)' },
  feature_request: { label: 'Feature', bg: '#E0E7FF', color: '#4338CA' },
  question: { label: 'Question', bg: 'var(--tag-bg)', color: 'var(--tag-text)' },
};

async function generateCrossProjectInsights(
  perProject: ProjectSummary[],
  items: FeedbackItem[],
): Promise<CrossProjectInsight[]> {
  if (!process.env.MORPHEUS_API_KEY || items.length < 4) return [];

  const projectSummaries = perProject.map((p) =>
    `- ${p.name}: ${p.feedbackCount} feedback (avg sentiment ${p.avgSentiment}/5), ${p.supportCount} support, top category: ${p.topCategory || 'none'} (${p.topCategoryCount})`
  ).join('\n');

  const indexed = items.slice(0, 80).map((f, i) =>
    `[#${i}] [${f.projectName}] [${f.type}] ${f.category || f.supportCategory || 'general'}, sentiment: ${f.sentiment}/5, ${f.votes} votes — "${f.text.slice(0, 120)}"`
  ).join('\n');

  const prompt = `You are analyzing feedback and support data across multiple projects owned by the same team. Find cross-project patterns.

Project summaries:
${projectSummaries}

Items:
${indexed}

Identify 4-8 cross-project patterns. Each MUST reference specific items by their #index numbers. For each, classify as:
- "strength": things working well across 2+ projects (high sentiment, positive feedback patterns)
- "weakness": recurring problems across 2+ projects (bugs, complaints, low sentiment themes)
- "opportunity": improvements that would benefit multiple projects (shared solutions, reusable fixes)

Each action must be a specific, concrete next step (not vague advice).

Reply in this exact JSON (no other text):
[{"type":"weakness","title":"8 words max","action":"specific next step the team should take, 20 words max","itemIndices":[0,3,5]}]`;

  try {
    const ai = await createAiClient();
    if (!ai) return [];
    const response = await ai.client.messages.create({
      model: ai.model,
      max_tokens: 1500,
      messages: [{ role: 'user', content: prompt }],
    });

    const text = (response.content[0] as { text: string }).text;
    const parsed = JSON.parse(text);
    const capped = items.slice(0, 80);
    return parsed
      .filter((s: any) => s.type && s.title && s.action && Array.isArray(s.itemIndices))
      .map((s: any) => ({
        type: s.type,
        title: s.title,
        action: s.action,
        items: s.itemIndices
          .filter((i: number) => i >= 0 && i < capped.length)
          .map((i: number) => capped[i]),
      }));
  } catch (err) {
    console.error('Cross-project insights failed:', err);
    return [];
  }
}

function buildFallbackInsights(
  perProject: ProjectSummary[],
  items: FeedbackItem[],
): CrossProjectInsight[] {
  const insights: CrossProjectInsight[] = [];

  // Weakness: bugs across multiple projects
  const bugItems = items.filter((f) => f.category === 'bug');
  const bugProjects = new Set(bugItems.map((f) => f.projectName));
  if (bugProjects.size >= 2) {
    insights.push({
      type: 'weakness',
      title: 'Bug reports hitting multiple projects',
      action: `${bugItems.length} bugs across ${bugProjects.size} projects. Review these together — shared infrastructure may be the root cause.`,
      items: bugItems.slice(0, 5),
    });
  }

  // Weakness: low sentiment items across projects
  const angryItems = items.filter((f) => f.sentiment > 0 && f.sentiment <= 2);
  const angryProjects = new Set(angryItems.map((f) => f.projectName));
  if (angryProjects.size >= 2) {
    insights.push({
      type: 'weakness',
      title: 'Frustrated users across multiple apps',
      action: `${angryItems.length} negative items across ${angryProjects.size} projects. Read each one — these users may churn if ignored.`,
      items: angryItems.slice(0, 5),
    });
  } else if (angryItems.length >= 2) {
    const proj = angryItems[0].projectName;
    insights.push({
      type: 'weakness',
      title: `Frustrated users concentrated in ${proj}`,
      action: `${angryItems.length} low-sentiment items. Prioritize replying to these — a direct response can recover trust.`,
      items: angryItems.slice(0, 5),
    });
  }

  // Weakness: unreplied support across projects
  const supportItems = items.filter((f) => f.type === 'support');
  const supportProjects = new Set(supportItems.map((f) => f.projectName));
  if (supportProjects.size >= 2 && supportItems.length >= 4) {
    insights.push({
      type: 'weakness',
      title: 'Support volume across multiple products',
      action: `${supportItems.length} requests across ${supportProjects.size} projects. Check which categories overlap — a shared FAQ could deflect repeat questions.`,
      items: supportItems.slice(0, 5),
    });
  }

  // Strength: high sentiment items
  const happyItems = items.filter((f) => f.sentiment >= 4);
  const happyProjects = new Set(happyItems.map((f) => f.projectName));
  if (happyProjects.size >= 2) {
    insights.push({
      type: 'strength',
      title: 'Positive feedback coming from multiple apps',
      action: `${happyItems.length} items with 4-5 sentiment across ${happyProjects.size} projects. Mine these for testimonials and feature validation.`,
      items: happyItems.slice(0, 5),
    });
  }

  // Strength: high-vote items (validated by community)
  const highVoteItems = items.filter((f) => f.votes >= 3).sort((a, b) => b.votes - a.votes);
  if (highVoteItems.length >= 2) {
    insights.push({
      type: 'strength',
      title: 'Community-validated priorities emerging',
      action: `${highVoteItems.length} items have 3+ votes. These are your clearest signals — build what users are voting for.`,
      items: highVoteItems.slice(0, 5),
    });
  }

  // Opportunity: shared category across projects
  const catByProject: Record<string, Map<string, FeedbackItem[]>> = {};
  for (const item of items) {
    const cat = item.category || item.supportCategory;
    if (!cat) continue;
    if (!catByProject[cat]) catByProject[cat] = new Map();
    const projItems = catByProject[cat].get(item.projectName) || [];
    projItems.push(item);
    catByProject[cat].set(item.projectName, projItems);
  }
  for (const [cat, projMap] of Object.entries(catByProject)) {
    if (projMap.size >= 2) {
      const allCatItems = [...projMap.values()].flat();
      insights.push({
        type: 'opportunity',
        title: `"${cat}" pattern spans ${projMap.size} projects`,
        action: `${allCatItems.length} "${cat}" items across projects. Build one shared solution instead of fixing each app separately.`,
        items: allCatItems.slice(0, 5),
      });
      break; // only show the top shared category
    }
  }

  // Opportunity: feature requests across projects
  const featureItems = items.filter((f) => f.category === 'feature_request');
  const featureProjects = new Set(featureItems.map((f) => f.projectName));
  if (featureProjects.size >= 2) {
    insights.push({
      type: 'opportunity',
      title: 'Feature requests overlap across apps',
      action: `${featureItems.length} feature asks across ${featureProjects.size} projects. Group by theme — one component library change might serve all.`,
      items: featureItems.slice(0, 5),
    });
  }

  // Opportunity: UX issues across projects
  const uxItems = items.filter((f) => f.category === 'ux_issue');
  const uxProjects = new Set(uxItems.map((f) => f.projectName));
  if (uxProjects.size >= 2) {
    insights.push({
      type: 'opportunity',
      title: 'UX friction reported in multiple apps',
      action: `${uxItems.length} UX issues across ${uxProjects.size} projects. Schedule a cross-project design review — quick wins likely overlap.`,
      items: uxItems.slice(0, 5),
    });
  }

  if (insights.length === 0) {
    insights.push({
      type: 'strength',
      title: 'No cross-project issues detected yet',
      action: 'Keep collecting feedback. Patterns will surface as your data grows across projects.',
      items: items.slice(0, 3),
    });
  }

  return insights.slice(0, 8);
}

export async function CommonalitiesContent({
  perProject,
  items,
}: {
  perProject: ProjectSummary[];
  items: FeedbackItem[];
}) {
  let insights = await generateCrossProjectInsights(perProject, items);
  if (insights.length === 0) {
    insights = buildFallbackInsights(perProject, items);
  }

  const strengths = insights.filter((i) => i.type === 'strength');
  const weaknesses = insights.filter((i) => i.type === 'weakness');
  const opportunities = insights.filter((i) => i.type === 'opportunity');

  return (
    <>
      {/* Project comparison cards */}
      <div className="grid gap-4 mb-8" style={{ gridTemplateColumns: `repeat(${Math.min(perProject.length, 4)}, 1fr)` }}>
        {perProject.map((p) => (
          <div key={p.id} className="card p-5">
            <h3 className="text-sm font-semibold mb-3" style={{ fontFamily: 'var(--font-heading)' }}>
              {p.name}
            </h3>
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Sentiment</span>
                <span className="text-sm font-semibold">
                  {p.avgSentiment > 0 ? (
                    <>
                      {sentimentEmojis[Math.round(p.avgSentiment)] || ''} {p.avgSentiment}/5
                    </>
                  ) : (
                    <span style={{ color: 'var(--text-muted)' }}>{'\u2014'}</span>
                  )}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Feedback</span>
                <span className="text-sm font-semibold">{p.feedbackCount}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Support</span>
                <span className="text-sm font-semibold">{p.supportCount}</span>
              </div>
              {p.topCategory && (
                <div className="flex justify-between items-center">
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Top Issue</span>
                  <span
                    className="text-xs px-2 py-0.5 rounded-full"
                    style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
                  >
                    {p.topCategory} ({p.topCategoryCount})
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Insights by type */}
      <div className="flex flex-col gap-10">
        {weaknesses.length > 0 && (
          <InsightSection
            icon={insightStyles.weakness.icon}
            title="Weaknesses"
            subtitle="Recurring problems across your projects. Fix these first."
            insights={weaknesses}
          />
        )}

        {opportunities.length > 0 && (
          <InsightSection
            icon={insightStyles.opportunity.icon}
            title="Opportunities"
            subtitle="Improvements that would benefit multiple projects at once."
            insights={opportunities}
          />
        )}

        {strengths.length > 0 && (
          <InsightSection
            icon={insightStyles.strength.icon}
            title="Strengths"
            subtitle="What's working well. Double down on these."
            insights={strengths}
          />
        )}
      </div>
    </>
  );
}

function InsightSection({
  icon,
  title,
  subtitle,
  insights,
}: {
  icon: string;
  title: string;
  subtitle: string;
  insights: CrossProjectInsight[];
}) {
  return (
    <section>
      <div className="flex items-center gap-3 mb-4">
        <span className="text-xl">{icon}</span>
        <div>
          <h2 className="text-lg font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>
            {title}
          </h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{subtitle}</p>
        </div>
      </div>
      <div className="flex flex-col gap-4">
        {insights.map((insight, i) => (
          <InsightCard key={i} insight={insight} />
        ))}
      </div>
    </section>
  );
}

function InsightCard({ insight }: { insight: CrossProjectInsight }) {
  const style = insightStyles[insight.type];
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
            {insight.title}
          </h3>
        </div>
        <p className="text-sm" style={{ color: 'var(--text)' }}>
          {insight.action}
        </p>
      </div>

      {insight.items.length > 0 && (
        <div className="px-5 pb-4 flex flex-col gap-2">
          <span className="text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
            Evidence ({insight.items.length} items)
          </span>
          {insight.items.map((item, i) => (
            <LinkedItemCard key={i} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}

function LinkedItemCard({ item }: { item: FeedbackItem }) {
  const cat = item.category ? categoryLabels[item.category] : null;
  return (
    <div
      className="flex items-start gap-3 px-3 py-2.5 rounded-lg"
      style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}
    >
      {/* Sentiment / type indicator */}
      <div className="flex flex-col items-center" style={{ minWidth: 28 }}>
        {item.type === 'feedback' && item.sentiment > 0 ? (
          <span className="text-base leading-none">{sentimentEmojis[item.sentiment] || ''}</span>
        ) : (
          <span
            className="w-5 h-5 rounded-full flex items-center justify-center text-xs"
            style={{ background: '#E0E7FF', color: '#4338CA' }}
          >
            {item.type === 'support' ? '?' : '\u2022'}
          </span>
        )}
        {item.votes > 0 && (
          <span className="text-xs font-semibold mt-0.5" style={{ color: 'var(--accent)' }}>{item.votes}</span>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="text-xs leading-relaxed" style={{ color: 'var(--text)' }}>
          {item.text.length > 100 ? item.text.slice(0, 100) + '...' : item.text}
        </p>
        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
          <span
            className="text-xs px-1.5 py-0.5 rounded-full"
            style={{ background: 'var(--accent-light)', color: 'var(--accent)', fontSize: 10 }}
          >
            {item.projectName}
          </span>
          {cat && (
            <span className="text-xs px-1.5 py-0.5 rounded-full" style={{ background: cat.bg, color: cat.color, fontSize: 10 }}>
              {cat.label}
            </span>
          )}
          {item.supportCategory && (
            <span className="text-xs px-1.5 py-0.5 rounded-full" style={{ background: 'var(--tag-bg)', color: 'var(--tag-text)', fontSize: 10 }}>
              {item.supportCategory}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
