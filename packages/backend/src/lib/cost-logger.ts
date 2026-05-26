import { db } from '@/lib/db';
import type { AiChatResult } from '@/lib/ai/client';

/**
 * Fire-and-forget cost logger. Call after any billable API call.
 *
 * Usage (inline, one line):
 *   logCost(projectId, 'ai_inference', 'OpenAI', 0.012, { endpoint: 'gpt-4o', units: 3400, unitLabel: 'tokens' });
 *   logCost(projectId, 'api', 'Decodo', 0.05, { endpoint: '/api/scrape' });
 *   logCost(projectId, 'hosting', 'Vercel', 2.40);
 *
 * For AI responses (auto-calculates cost from usage):
 *   logAiCost(projectId, result);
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
 * Auto-log cost from a unified AI chat result.
 * Works with any provider — estimates cost based on model name.
 */
const MODEL_PRICING: Record<string, { input: number; output: number }> = {
  // Anthropic
  'claude-opus-4-6':          { input: 15 / 1_000_000, output: 75 / 1_000_000 },
  'claude-sonnet-4-6':        { input: 3 / 1_000_000, output: 15 / 1_000_000 },
  'claude-haiku-4-5-20251001':{ input: 0.80 / 1_000_000, output: 4 / 1_000_000 },
  'claude-3-5-sonnet':        { input: 3 / 1_000_000, output: 15 / 1_000_000 },
  // OpenAI
  'gpt-4o-mini':              { input: 0.15 / 1_000_000, output: 0.60 / 1_000_000 },
  'gpt-4o':                   { input: 2.50 / 1_000_000, output: 10 / 1_000_000 },
};

// Fallback pricing for unknown models (conservative estimate)
const DEFAULT_PRICING = { input: 1 / 1_000_000, output: 3 / 1_000_000 };

export function logAiCost(projectId: string, result: AiChatResult) {
  const pricing = MODEL_PRICING[result.model] || DEFAULT_PRICING;
  const cost = (result.usage.input_tokens * pricing.input) + (result.usage.output_tokens * pricing.output);
  const totalTokens = result.usage.input_tokens + result.usage.output_tokens;

  // Detect provider from model name
  const provider = result.model.startsWith('claude') ? 'Anthropic'
    : result.model.startsWith('gpt') ? 'OpenAI'
    : 'Morpheus';

  logCost(projectId, 'ai_inference', provider, cost, {
    endpoint: result.model,
    units: totalTokens,
    unitLabel: 'tokens',
    metadata: { input_tokens: result.usage.input_tokens, output_tokens: result.usage.output_tokens },
  });
}

/** @deprecated Use logAiCost() with AiChatResult instead */
export function logAnthropicCost(
  projectId: string,
  response: { model: string; usage: { input_tokens: number; output_tokens: number } },
) {
  logAiCost(projectId, {
    text: '',
    model: response.model,
    usage: response.usage,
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
