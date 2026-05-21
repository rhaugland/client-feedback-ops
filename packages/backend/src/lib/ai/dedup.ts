import Anthropic from '@anthropic-ai/sdk';
import { db } from '../db';

export async function findOrCreateCluster(
  projectId: string,
  feedbackId: string,
  text: string,
): Promise<string | null> {
  if (!process.env.MORPHEUS_API_KEY) return null;

  try {
    const recentClusters = await db.cluster.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { feedback: { take: 1, orderBy: { createdAt: 'asc' } } },
    });

    if (recentClusters.length === 0) return null;

    const representatives = recentClusters
      .filter((c) => c.feedback[0])
      .map((c) => ({
        clusterId: c.id,
        text: (c.feedback[0].responses as Record<string, unknown>)?.primary as string || '',
      }));

    if (representatives.length === 0) return null;

    const client = new Anthropic({ apiKey: process.env.MORPHEUS_API_KEY });
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 50,
      messages: [
        {
          role: 'user',
          content: `Does this new feedback describe the same issue/topic as any below? Reply with ONLY the number (1-indexed) or "none".\n\nNew: "${text}"\n\nExisting:\n${representatives.map((r, i) => `${i + 1}. "${r.text}"`).join('\n')}`,
        },
      ],
    });

    const answer = (response.content[0] as { text: string }).text.trim().toLowerCase();
    if (answer === 'none') return null;

    const idx = parseInt(answer) - 1;
    if (isNaN(idx) || idx < 0 || idx >= representatives.length) return null;

    const cluster = representatives[idx];
    await db.cluster.update({
      where: { id: cluster.clusterId },
      data: { count: { increment: 1 } },
    });
    await db.feedback.update({
      where: { id: feedbackId },
      data: { clusterId: cluster.clusterId },
    });

    return cluster.clusterId;
  } catch (err) {
    console.error('AI dedup failed for feedback', feedbackId, err);
    return null;
  }
}
