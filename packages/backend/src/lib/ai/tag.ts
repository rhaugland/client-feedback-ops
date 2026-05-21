import { createAiClient } from './client';

export async function extractTags(text: string): Promise<string[]> {
  try {
    const ai = await createAiClient();
    if (!ai) return ['uncategorized'];

    const response = await ai.client.messages.create({
      model: ai.model,
      max_tokens: 100,
      messages: [
        {
          role: 'user',
          content: `Extract 1-3 short topic tags from this feedback. Return as JSON array of lowercase strings. No explanation.\n\nFeedback: "${text}"`,
        },
      ],
    });

    const raw = (response.content[0] as { text: string }).text.trim();
    const tags = JSON.parse(raw);
    if (Array.isArray(tags)) return tags.slice(0, 3).map((t: string) => t.toLowerCase());
  } catch (err) {
    console.error('AI tag extraction failed:', err);
  }
  return ['uncategorized'];
}
