import Anthropic from '@anthropic-ai/sdk';

const CATEGORIES = ['bug', 'feature_request', 'ux_issue', 'praise', 'question', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

export async function categorizeFeedback(text: string): Promise<Category> {
  if (!process.env.ANTHROPIC_API_KEY) return 'other';

  try {
    const client = new Anthropic();
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 20,
      messages: [
        {
          role: 'user',
          content: `Classify this feedback into exactly one category. Reply with ONLY the category name.\nCategories: ${CATEGORIES.join(', ')}\n\nFeedback: "${text}"`,
        },
      ],
    });

    const result = (response.content[0] as { text: string }).text.trim().toLowerCase();
    return CATEGORIES.includes(result as Category) ? (result as Category) : 'other';
  } catch (err) {
    console.error('AI categorization failed, defaulting to "other":', err);
    return 'other';
  }
}
