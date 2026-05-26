import { aiChat } from './client';

export async function extractTags(text: string): Promise<string[]> {
  try {
    const result = await aiChat({
      max_tokens: 100,
      messages: [
        {
          role: 'user',
          content: `Extract 1-3 short topic tags from this feedback. Return as JSON array of lowercase strings. No explanation.\n\nFeedback: "${text}"`,
        },
      ],
    });
    if (!result) return ['uncategorized'];

    const tags = JSON.parse(result.text);
    if (Array.isArray(tags)) return tags.slice(0, 3).map((t: string) => t.toLowerCase());
  } catch (err) {
    console.error('AI tag extraction failed:', err);
  }
  return ['uncategorized'];
}
