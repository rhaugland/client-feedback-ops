import { aiChat } from './client';

interface ChangelogResult {
  title: string;
  body: string;
}

export async function generateChangelog(
  feedbackText: string,
  comments: { author: string; body: string }[],
): Promise<ChangelogResult> {
  const fallback = {
    title: 'Improvement shipped',
    body: `Based on user feedback: "${feedbackText.slice(0, 100)}"`,
  };

  const commentContext = comments.length > 0
    ? `\n\nTeam discussion:\n${comments.map((c) => `- ${c.author}: ${c.body}`).join('\n')}`
    : '';

  try {
    const result = await aiChat({
      max_tokens: 200,
      messages: [
        {
          role: 'user',
          content: `Based on this user feedback and team discussion, write a changelog entry for end users.

User feedback: "${feedbackText}"${commentContext}

Return ONLY valid JSON in this exact format, no other text:
{"title": "max 8 words describing what was built", "body": "2-3 sentences explaining the improvement in a friendly, user-facing tone"}`,
        },
      ],
    });
    if (!result) return fallback;

    const parsed = JSON.parse(result.text);
    return {
      title: parsed.title || fallback.title,
      body: parsed.body || fallback.body,
    };
  } catch (err) {
    console.error('AI changelog generation failed:', err);
    return fallback;
  }
}
