import Anthropic from '@anthropic-ai/sdk';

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
  detail: string;
  projects: string[];
}

const sentimentEmojis = ['', '\u{1F624}', '\u{1F615}', '\u{1F610}', '\u{1F642}', '\u{1F60D}'];

const insightStyles = {
  strength: { bg: '#E8F5F2', color: '#1A7F6D', border: '#1A7F6D', icon: '\u{1F4AA}', label: 'Strength' },
  weakness: { bg: '#FEE2E2', color: '#DC2626', border: '#DC2626', icon: '\u26A0\uFE0F', label: 'Weakness' },
  opportunity: { bg: '#E0E7FF', color: '#4338CA', border: '#4338CA', icon: '\u{1F4A1}', label: 'Opportunity' },
};

async function generateCrossProjectInsights(
  perProject: ProjectSummary[],
  items: FeedbackItem[],
): Promise<CrossProjectInsight[]> {
  if (!process.env.ANTHROPIC_API_KEY || items.length < 4) return [];

  const projectSummaries = perProject.map((p) =>
    `- ${p.name}: ${p.feedbackCount} feedback (avg sentiment ${p.avgSentiment}/5), ${p.supportCount} support, top category: ${p.topCategory || 'none'} (${p.topCategoryCount})`
  ).join('\n');

  const sampleItems = items.slice(0, 60).map((f) =>
    `[${f.projectName}] [${f.type}] ${f.category || f.supportCategory || 'general'} — "${f.text.slice(0, 100)}"`
  ).join('\n');

  const prompt = `You are analyzing feedback and support data across multiple projects owned by the same team.

Project summaries:
${projectSummaries}

Sample items:
${sampleItems}

Identify 4-8 cross-project patterns. For each, classify as "strength" (things working well across projects), "weakness" (recurring problems), or "opportunity" (improvements that would benefit multiple projects).

Reply in this exact JSON (no other text):
[{"type":"strength","title":"8 words max","detail":"specific observation, 25 words max","projects":["Project A","Project B"]}]`;

  try {
    const client = new Anthropic();
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1200,
      messages: [{ role: 'user', content: prompt }],
    });

    const text = (response.content[0] as { text: string }).text;
    return JSON.parse(text).filter(
      (i: any) => i.type && i.title && i.detail && Array.isArray(i.projects),
    );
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
  const projectNames = perProject.map((p) => p.name);

  // Strength: high sentiment projects
  const highSentiment = perProject.filter((p) => p.avgSentiment >= 4);
  if (highSentiment.length >= 1) {
    insights.push({
      type: 'strength',
      title: 'Users are happy across your apps',
      detail: `${highSentiment.map((p) => p.name).join(' and ')} have avg sentiment ${highSentiment.map((p) => p.avgSentiment).join(' and ')}/5. Keep doing what works.`,
      projects: highSentiment.map((p) => p.name),
    });
  }

  // Weakness: common bug categories
  const bugsByProject: Record<string, number> = {};
  for (const item of items) {
    if (item.category === 'bug') {
      bugsByProject[item.projectName] = (bugsByProject[item.projectName] || 0) + 1;
    }
  }
  const projectsWithBugs = Object.entries(bugsByProject).filter(([, count]) => count >= 2);
  if (projectsWithBugs.length >= 2) {
    insights.push({
      type: 'weakness',
      title: 'Bug reports appearing in multiple projects',
      detail: `${projectsWithBugs.map(([n, c]) => `${n} (${c})`).join(', ')} have recurring bugs. Look for shared root causes.`,
      projects: projectsWithBugs.map(([n]) => n),
    });
  }

  // Weakness: low sentiment
  const lowSentiment = perProject.filter((p) => p.avgSentiment > 0 && p.avgSentiment < 3);
  if (lowSentiment.length >= 1) {
    insights.push({
      type: 'weakness',
      title: 'Some apps have frustrated users',
      detail: `${lowSentiment.map((p) => `${p.name} (${p.avgSentiment}/5)`).join(', ')}. Review negative feedback for common pain points.`,
      projects: lowSentiment.map((p) => p.name),
    });
  }

  // Opportunity: shared support categories
  const supportCatsByProject: Record<string, Set<string>> = {};
  for (const item of items) {
    if (item.type === 'support' && item.supportCategory) {
      if (!supportCatsByProject[item.supportCategory]) supportCatsByProject[item.supportCategory] = new Set();
      supportCatsByProject[item.supportCategory].add(item.projectName);
    }
  }
  const sharedSupportCats = Object.entries(supportCatsByProject).filter(([, projs]) => projs.size >= 2);
  if (sharedSupportCats.length > 0) {
    const top = sharedSupportCats[0];
    insights.push({
      type: 'opportunity',
      title: `Shared "${top[0]}" support pattern across apps`,
      detail: `${top[1].size} projects get "${top[0]}" questions. A shared help doc or template could reduce tickets for all.`,
      projects: [...top[1]],
    });
  }

  // Opportunity: feature requests in common
  const featureProjects = new Set<string>();
  for (const item of items) {
    if (item.category === 'feature_request') featureProjects.add(item.projectName);
  }
  if (featureProjects.size >= 2) {
    insights.push({
      type: 'opportunity',
      title: 'Feature requests span multiple projects',
      detail: `Users in ${featureProjects.size} projects want new features. Look for shared asks that could become reusable components.`,
      projects: [...featureProjects],
    });
  }

  // Opportunity: UX issues
  const uxProjects = new Set<string>();
  for (const item of items) {
    if (item.category === 'ux_issue') uxProjects.add(item.projectName);
  }
  if (uxProjects.size >= 2) {
    insights.push({
      type: 'opportunity',
      title: 'UX improvements needed in multiple apps',
      detail: `${uxProjects.size} projects have UX issues. A shared design review could improve all apps at once.`,
      projects: [...uxProjects],
    });
  }

  if (insights.length === 0) {
    insights.push({
      type: 'strength',
      title: 'Your projects are in good shape',
      detail: `No major recurring issues across ${projectNames.join(' and ')}. Keep collecting feedback to surface patterns.`,
      projects: projectNames,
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
      <div className={`grid gap-4 mb-8`} style={{ gridTemplateColumns: `repeat(${Math.min(perProject.length, 4)}, 1fr)` }}>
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
      <div className="flex flex-col gap-8">
        {strengths.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-lg">{insightStyles.strength.icon}</span>
              <h2 className="text-lg font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>
                Strengths
              </h2>
            </div>
            <div className="flex flex-col gap-3">
              {strengths.map((insight, i) => (
                <InsightCard key={i} insight={insight} />
              ))}
            </div>
          </section>
        )}

        {weaknesses.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-lg">{insightStyles.weakness.icon}</span>
              <h2 className="text-lg font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>
                Weaknesses
              </h2>
            </div>
            <div className="flex flex-col gap-3">
              {weaknesses.map((insight, i) => (
                <InsightCard key={i} insight={insight} />
              ))}
            </div>
          </section>
        )}

        {opportunities.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-lg">{insightStyles.opportunity.icon}</span>
              <h2 className="text-lg font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>
                Opportunities
              </h2>
            </div>
            <div className="flex flex-col gap-3">
              {opportunities.map((insight, i) => (
                <InsightCard key={i} insight={insight} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}

function InsightCard({ insight }: { insight: CrossProjectInsight }) {
  const style = insightStyles[insight.type];
  return (
    <div
      className="card p-5"
      style={{ borderLeft: `3px solid ${style.border}` }}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span
              className="text-xs font-semibold px-2 py-0.5 rounded-full"
              style={{ background: style.bg, color: style.color }}
            >
              {style.label}
            </span>
            <h3 className="text-sm font-semibold">{insight.title}</h3>
          </div>
          <p className="text-sm" style={{ color: 'var(--text)' }}>
            {insight.detail}
          </p>
        </div>
        <div className="flex flex-wrap gap-1 flex-shrink-0">
          {insight.projects.map((name) => (
            <span
              key={name}
              className="text-xs px-2 py-0.5 rounded-full"
              style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}
            >
              {name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
