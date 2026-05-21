import Anthropic from '@anthropic-ai/sdk';

interface ChangelogResult {
  title: string;
  body: string;
}

export async function generateChangelog(
  feedbackText: string,
  comments: { author: string; body: string }[],
): Promise<ChangelogResult> {
  // Fallback if no API key
  if (!process.env.MORPHEUS_API_KEY) {
    return {
      title: 'Improvement shipped',
      body: `Based on user feedback: "${feedbackText.slice(0, 100)}"`,
    };
  }

  const commentContext = comments.length > 0
    ? `\n\nTeam discussion:\n${comments.map((c) => `- ${c.author}: ${c.body}`).join('\n')}`
    : '';

  try {
    const client = new Anthropic({ apiKey: process.env.MORPHEUS_API_KEY });
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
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

    const text = (response.content[0] as { text: string }).text.trim();
    const parsed = JSON.parse(text);
    return {
      title: parsed.title || 'Improvement shipped',
      body: parsed.body || `Based on user feedback: "${feedbackText.slice(0, 100)}"`,
    };
  } catch (err) {
    console.error('AI changelog generation failed:', err);
    return {
      title: 'Improvement shipped',
      body: `Based on user feedback: "${feedbackText.slice(0, 100)}"`,
    };
  }
}
