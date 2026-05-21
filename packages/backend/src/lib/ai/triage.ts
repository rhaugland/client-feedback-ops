import Anthropic from '@anthropic-ai/sdk';
import { logAnthropicCost } from '@/lib/cost-logger';

interface TriageResult {
  difficulty: 'easy' | 'medium' | 'hard';
  risk: 'low' | 'high';
  agentCodeable: boolean;
  reasoning: string;
}

const VALID_DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
const VALID_RISKS = ['low', 'high'] as const;

export async function triageFeedback(text: string, type: string, projectId: string): Promise<TriageResult> {
  const defaults: TriageResult = { difficulty: 'medium', risk: 'high', agentCodeable: false, reasoning: 'AI classification unavailable' };

  if (!process.env.MORPHEUS_API_KEY) return defaults;

  try {
    const client = new Anthropic({ apiKey: process.env.MORPHEUS_API_KEY });
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 300,
      messages: [
        {
          role: 'user',
          content: `You are a software triage assistant. Classify this ${type} item.

ITEM: "${text}"

Respond with ONLY valid JSON (no markdown, no backticks):
{
  "difficulty": "easy|medium|hard",
  "risk": "low|high",
  "agentCodeable": true|false,
  "reasoning": "1-2 sentence explanation"
}

RULES:
- difficulty: "easy" = simple cosmetic/copy/config changes. "medium" = moderate feature work, UI changes with logic. "hard" = architectural changes, complex integrations, data model changes.
- risk: "high" if it could break existing workflows, affect authentication, alter data models, change API contracts, impact payment flows, disconnect integrations, or degrade user experience in non-obvious ways. "low" only for safe, isolated changes like colors, text, spacing, notifications, toggles.
- agentCodeable: ONLY true when ALL of these hold: difficulty is "easy", risk is "low", the request is specific and well-defined (not vague), AND it only involves cosmetic/config changes (colors, copy, spacing, toggle states, notification text). Default to false if there is ANY doubt. We are extremely cautious — a false positive is far worse than a false negative.
- Support requests and fan mail are never agent-codeable.
- reasoning: explain WHY you chose these ratings. Mention specific risks if risk is high.`,
        },
      ],
    });

    const raw = (response.content[0] as { text: string }).text.trim();

    // Log cost
    logAnthropicCost(projectId, response);

    const parsed = JSON.parse(raw);

    const difficulty = VALID_DIFFICULTIES.includes(parsed.difficulty) ? parsed.difficulty : 'medium';
    const risk = VALID_RISKS.includes(parsed.risk) ? parsed.risk : 'high';
    const reasoning = typeof parsed.reasoning === 'string' ? parsed.reasoning.slice(0, 500) : 'No reasoning provided';

    // Enforce safety gate: agentCodeable can only be true under strict conditions
    let agentCodeable = false;
    if (parsed.agentCodeable === true && difficulty === 'easy' && risk === 'low' && type === 'feedback') {
      agentCodeable = true;
    }

    return { difficulty, risk, agentCodeable, reasoning };
  } catch (err) {
    console.error('AI triage failed:', err);
    return defaults;
  }
}
