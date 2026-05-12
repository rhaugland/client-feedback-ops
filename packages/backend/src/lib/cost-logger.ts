import { db } from '@/lib/db';

/**
 * Fire-and-forget cost logger. Call after any billable API call.
 *
 * Usage (inline, one line):
 *   logCost(projectId, 'ai_inference', 'OpenAI', 0.012, { endpoint: 'gpt-4o', units: 3400, unitLabel: 'tokens' });
 *   logCost(projectId, 'api', 'Decodo', 0.05, { endpoint: '/api/scrape' });
 *   logCost(projectId, 'hosting', 'Vercel', 2.40);
 *
 * For Anthropic responses (auto-calculates cost from usage):
 *   logAnthropicCost(projectId, response);
 */
export function logCost(
  projectId: string,
  type: 'ai_inference' | 'api' | 'hosting',
  provider: string,
  cost: number,
  opts?: { endpoint?: string; units?: number; unitLabel?: string; metadata?: any },
) {
  // Fire and forget — never block the request
  db.costEntry.create({
    data: {
      projectId,
      type,
      provider,
      cost,
      endpoint: opts?.endpoint || null,
      units: opts?.units || null,
      unitLabel: opts?.unitLabel || null,
      metadata: opts?.metadata || null,
    },
  }).catch((err) => console.error('Cost log failed:', err));
}

/**
 * Auto-log cost from an Anthropic API response.
 * Reads usage.input_tokens + usage.output_tokens and calculates cost.
 */
const ANTHROPIC_PRICING: Record<string, { input: number; output: number }> = {
  'claude-opus-4-6':          { input: 15 / 1_000_000, output: 75 / 1_000_000 },
  'claude-sonnet-4-6':        { input: 3 / 1_000_000, output: 15 / 1_000_000 },
  'claude-haiku-4-5-20251001':{ input: 0.80 / 1_000_000, output: 4 / 1_000_000 },
  'claude-3-5-sonnet':        { input: 3 / 1_000_000, output: 15 / 1_000_000 },
};

export function logAnthropicCost(
  projectId: string,
  response: { model: string; usage: { input_tokens: number; output_tokens: number } },
) {
  const pricing = ANTHROPIC_PRICING[response.model] || ANTHROPIC_PRICING['claude-haiku-4-5-20251001'];
  const cost = (response.usage.input_tokens * pricing.input) + (response.usage.output_tokens * pricing.output);
  const totalTokens = response.usage.input_tokens + response.usage.output_tokens;

  logCost(projectId, 'ai_inference', 'Anthropic', cost, {
    endpoint: response.model,
    units: totalTokens,
    unitLabel: 'tokens',
    metadata: { input_tokens: response.usage.input_tokens, output_tokens: response.usage.output_tokens },
  });
}

/**
 * Generic wrapper: log cost from any HTTP response where you know the price.
 * Useful for Decodo, Dub.co, etc.
 */
export function logApiCost(
  projectId: string,
  provider: string,
  endpoint: string,
  costPerCall: number,
) {
  logCost(projectId, 'api', provider, costPerCall, { endpoint, units: 1, unitLabel: 'requests' });
}
