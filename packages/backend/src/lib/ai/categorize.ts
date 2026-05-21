import { createAiClient } from './client';

const CATEGORIES = ['bug', 'feature_request', 'ux_issue', 'praise', 'general'] as const;
export type Category = (typeof CATEGORIES)[number];

export async function categorizeFeedback(text: string): Promise<Category> {
  try {
    const ai = await createAiClient();
    if (!ai) return 'general';

    const response = await ai.client.messages.create({
      model: ai.model,
      max_tokens: 20,
      messages: [
        {
          role: 'user',
          content: `Classify this feedback into exactly one category. Reply with ONLY the category name.\nCategories: ${CATEGORIES.join(', ')}\n\nFeedback: "${text}"`,
        },
      ],
    });

    const result = (response.content[0] as { text: string }).text.trim().toLowerCase();
    return CATEGORIES.includes(result as Category) ? (result as Category) : 'general';
  } catch (err) {
    console.error('AI categorization failed, defaulting to "general":', err);
    return 'general';
  }
}
