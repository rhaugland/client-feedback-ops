import { db } from '@/lib/db';
import { createAiClient } from '@/lib/ai/client';
import { ActionItemsClient } from './action-items-client';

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

interface ActionItem {
  priority: 'high' | 'medium' | 'low';
  title: string;
  action: string;
  impact: string;
  items: { id: string; text: string; votes: number; sentiment: number; type: 'feedback' | 'support'; hasReply: boolean; daysOld: number }[];
}

async function generateActionItems(
  projectName: string,
  feedbackItems: LinkedItem[],
  supportItems: LinkedItem[],
): Promise<ActionItem[]> {
  const allItems = [...feedbackItems, ...supportItems];
  if (!process.env.MORPHEUS_API_KEY || allItems.length < 2) return buildFallback(feedbackItems, supportItems, allItems);

  const indexed = allItems.map((item, i) => {
    if (item.type === 'feedback') {
      return `[#${i}] FEEDBACK [${item.category || 'uncategorized'}] ${item.votes} votes, sentiment: ${item.sentiment}/5, ${item.daysOld}d old — "${item.text}"`;
    }
    return `[#${i}] SUPPORT [${item.supportCategory || 'general'}] ${item.hasReply ? 'replied' : 'NO REPLY'}, ${item.daysOld}d old — "${item.text}"`;
  }).join('\n');

  const prompt = `You are a product advisor. Analyze this feedback and support data for "${projectName}".
Generate 3-6 specific, actionable improvements ranked by client impact.
Each should be something concrete the team can do THIS WEEK.
Reference specific items by #index numbers.

${indexed}

Reply in this exact JSON (no other text):
[{"priority":"high","title":"8 words max","action":"What to do — 25 words max, be specific","impact":"Why this matters — 15 words max","itemIndices":[0,3]}]

Priority guide:
- high = urgent, affects many users or causes churn risk
- medium = important improvement, meaningful impact
- low = quick win, easy to do, nice quality-of-life boost`;

  try {
    const ai = await createAiClient();
    if (!ai) return [];
    const response = await ai.client.messages.create({
      model: ai.model,
      max_tokens: 1200,
      messages: [{ role: 'user', content: prompt }],
    });

    const text = (response.content[0] as { text: string }).text;
    const parsed = JSON.parse(text);
    return parsed
      .filter((s: any) => s.priority && s.title && s.action && s.impact && Array.isArray(s.itemIndices))
      .map((s: any) => ({
        priority: s.priority,
        title: s.title,
        action: s.action,
        impact: s.impact,
        items: s.itemIndices
          .filter((i: number) => i >= 0 && i < allItems.length)
          .map((i: number) => ser(allItems[i])),
      }));
  } catch (err) {
    console.error('AI action items failed:', err);
    return buildFallback(feedbackItems, supportItems, allItems);
  }
}

function ser(item: LinkedItem) {
  return { id: item.id, text: item.text, votes: item.votes, sentiment: item.sentiment, type: item.type as 'feedback' | 'support', hasReply: item.hasReply, daysOld: item.daysOld };
}

function buildFallback(feedbackItems: LinkedItem[], supportItems: LinkedItem[], allItems: LinkedItem[]): ActionItem[] {
  const actions: ActionItem[] = [];
  const s = (items: LinkedItem[]) => items.map(ser);

  const unreplied = supportItems.filter((x) => !x.hasReply).sort((a, b) => b.daysOld - a.daysOld);
  if (unreplied.length > 0) actions.push({ priority: 'high', title: 'Reply to unanswered support requests', action: `${unreplied.length} support requests have no reply. Start with the oldest.`, impact: 'Customers waiting for help are most at risk of churning.', items: s(unreplied.slice(0, 3)) });

  const hot = feedbackItems.filter((f) => f.votes >= 3).sort((a, b) => b.votes - a.votes);
  if (hot.length > 0) actions.push({ priority: 'high', title: 'Act on most-requested features', action: `${hot.length} items have 3+ votes. Pick the top one and start building.`, impact: 'These represent what multiple users want most.', items: s(hot.slice(0, 3)) });

  const bugs = feedbackItems.filter((f) => f.category === 'bug').sort((a, b) => b.votes - a.votes);
  if (bugs.length >= 2) actions.push({ priority: 'high', title: 'Fix reported bugs before new features', action: `${bugs.length} open bugs. Fix them before adding new things.`, impact: 'Bug fixes rebuild trust faster than new features.', items: s(bugs.slice(0, 3)) });

  const angry = feedbackItems.filter((f) => f.sentiment <= 2).sort((a, b) => a.sentiment - b.sentiment);
  if (angry.length >= 2) actions.push({ priority: 'medium', title: 'Reach out to frustrated users', action: `${angry.length} users left negative feedback. A personal message can turn them around.`, impact: 'One save prevents bad word-of-mouth.', items: s(angry.slice(0, 3)) });

  const features = feedbackItems.filter((f) => f.category === 'feature_request').sort((a, b) => b.votes - a.votes);
  if (features.length >= 2) actions.push({ priority: 'medium', title: 'Look for themes in feature requests', action: `${features.length} feature requests. Group by theme — one build might address several.`, impact: 'Themed batching delivers more value per dev hour.', items: s(features.slice(0, 3)) });

  if (actions.length === 0) actions.push({ priority: 'low', title: 'Everything looks good', action: 'No urgent issues. Keep collecting feedback and check back.', impact: 'Consistent monitoring catches problems early.', items: s(allItems.slice(0, 2)) });

  return actions.slice(0, 6);
}

export async function ActionItemsContent({ userId }: { userId: string }) {
  const now = new Date();
  const memberships = await db.projectMember.findMany({ where: { userId }, include: { project: { select: { id: true, name: true } } } });

  const projects = await Promise.all(
    memberships.map(async (m) => {
      const [feedbackRaw, supportRaw] = await Promise.all([
        db.feedback.findMany({
          where: { projectId: m.projectId, type: 'feedback', OR: [{ status: null }, { status: { notIn: ['delete'] } }] },
          select: { id: true, responses: true, category: true, votes: true, status: true, sentiment: true, createdAt: true },
          orderBy: { votes: 'desc' }, take: 40,
        }),
        db.feedback.findMany({
          where: { projectId: m.projectId, type: 'support' },
          select: { id: true, responses: true, supportCategory: true, status: true, createdAt: true, comments: { where: { visibleToSubmitter: true }, select: { author: true } }, subscriptions: { take: 1, select: { name: true } } },
          orderBy: { createdAt: 'desc' }, take: 40,
        }),
      ]);

      const feedbackItems: LinkedItem[] = feedbackRaw.map((fb) => ({
        id: fb.id, text: (fb.responses as any)?.primary || '', votes: fb.votes, status: fb.status, category: fb.category, sentiment: fb.sentiment, supportCategory: null, hasReply: false,
        daysOld: Math.floor((now.getTime() - fb.createdAt.getTime()) / 86400000), type: 'feedback',
      }));

      const supportItems: LinkedItem[] = supportRaw.map((x) => {
        const subName = x.subscriptions[0]?.name || '';
        return { id: x.id, text: (x.responses as any)?.primary || '', votes: 0, status: x.status, category: null, sentiment: 0, supportCategory: x.supportCategory, hasReply: x.comments.some((c) => c.author !== subName), daysOld: Math.floor((now.getTime() - x.createdAt.getTime()) / 86400000), type: 'support' as const };
      });

      const actions = await generateActionItems(m.project.name, feedbackItems, supportItems);
      return { projectId: m.projectId, projectName: m.project.name, feedbackCount: feedbackItems.length, supportCount: supportItems.length, actions };
    }),
  );

  return <ActionItemsClient projects={projects} />;
}
