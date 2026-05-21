import Anthropic from '@anthropic-ai/sdk';

export async function extractTags(text: string): Promise<string[]> {
  if (!process.env.MORPHEUS_API_KEY) return ['uncategorized'];

  try {
    const client = new Anthropic({ apiKey: process.env.MORPHEUS_API_KEY });
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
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
