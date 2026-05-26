import { aiChat } from './client';

const CATEGORIES = ['bug', 'feature_request', 'ux_issue', 'praise', 'general'] as const;
export type Category = (typeof CATEGORIES)[number];

export async function categorizeFeedback(text: string): Promise<Category> {
  try {
    const result = await aiChat({
      max_tokens: 20,
      messages: [
        {
          role: 'user',
          content: `Classify this feedback into exactly one category. Reply with ONLY the category name.\nCategories: ${CATEGORIES.join(', ')}\n\nFeedback: "${text}"`,
        },
      ],
    });
    if (!result) return 'general';

    const parsed = result.text.toLowerCase();
    return CATEGORIES.includes(parsed as Category) ? (parsed as Category) : 'general';
  } catch (err) {
    console.error('AI categorization failed, defaulting to "general":', err);
    return 'general';
  }
}
