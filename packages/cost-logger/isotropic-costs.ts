/**
 * Isotropic Cost Logger — drop this single file into any project.
 *
 * Setup (one time):
 *   import { Isotropic } from './isotropic-costs';
 *   const tc = new Isotropic('your-project-api-secret-key');
 *
 * Log AI costs (auto-calculates from response):
 *   const resp = await openai.chat.completions.create({...});
 *   tc.openai(resp);
 *
 *   const resp = await anthropic.messages.create({...});
 *   tc.anthropic(resp);
 *
 * Log any API cost:
 *   tc.api('Decodo', '/api/scrape', 0.05);
 *   tc.api('Dub.co', '/links', 0.002);
 *
 * Log hosting:
 *   tc.hosting('Vercel', 12.50, { endpoint: 'pro-plan', unitLabel: 'month' });
 *
 * Log anything:
 *   tc.log('ai_inference', 'Google', 0.003, { endpoint: 'gemini-1.5-flash', units: 900, unitLabel: 'tokens' });
 *
 * Batch (queues entries, flushes every 10s or 20 entries):
 *   const tc = new Isotropic('key', { batch: true });
 *   tc.openai(resp1);
 *   tc.openai(resp2);
 *   // auto-flushes, or call tc.flush() manually
 */

const DEFAULT_URL = 'https://two-cents-xi.vercel.app/api/v1/costs';

// ── Pricing tables ──────────────────────────────────────────────

const OPENAI_PRICING: Record<string, { input: number; output: number }> = {
  'gpt-4o':            { input: 2.50 / 1_000_000, output: 10.00 / 1_000_000 },
  'gpt-4o-mini':       { input: 0.15 / 1_000_000, output: 0.60 / 1_000_000 },
  'gpt-4-turbo':       { input: 10.00 / 1_000_000, output: 30.00 / 1_000_000 },
  'gpt-4':             { input: 30.00 / 1_000_000, output: 60.00 / 1_000_000 },
  'gpt-3.5-turbo':     { input: 0.50 / 1_000_000, output: 1.50 / 1_000_000 },
  'o1':                { input: 15.00 / 1_000_000, output: 60.00 / 1_000_000 },
  'o1-mini':           { input: 3.00 / 1_000_000, output: 12.00 / 1_000_000 },
  'o3':                { input: 10.00 / 1_000_000, output: 40.00 / 1_000_000 },
  'o3-mini':           { input: 1.10 / 1_000_000, output: 4.40 / 1_000_000 },
};

const ANTHROPIC_PRICING: Record<string, { input: number; output: number }> = {
  'claude-opus-4-6':            { input: 15.00 / 1_000_000, output: 75.00 / 1_000_000 },
  'claude-sonnet-4-6':          { input: 3.00 / 1_000_000, output: 15.00 / 1_000_000 },
  'claude-haiku-4-5-20251001':  { input: 0.80 / 1_000_000, output: 4.00 / 1_000_000 },
  'claude-3-5-sonnet-20241022': { input: 3.00 / 1_000_000, output: 15.00 / 1_000_000 },
  'claude-3-5-haiku-20241022':  { input: 0.80 / 1_000_000, output: 4.00 / 1_000_000 },
};

const GEMINI_PRICING: Record<string, { input: number; output: number }> = {
  'gemini-1.5-pro':   { input: 1.25 / 1_000_000, output: 5.00 / 1_000_000 },
  'gemini-1.5-flash':  { input: 0.075 / 1_000_000, output: 0.30 / 1_000_000 },
  'gemini-2.0-flash':  { input: 0.10 / 1_000_000, output: 0.40 / 1_000_000 },
};

// ── Types ───────────────────────────────────────────────────────

interface CostEntry {
  type: 'ai_inference' | 'api' | 'hosting';
  provider: string;
  endpoint?: string;
  cost: number;
  units?: number;
  unitLabel?: string;
  metadata?: any;
}

interface IsotropicOptions {
  url?: string;        // override API URL (for self-hosted)
  batch?: boolean;     // enable batching (default: false)
  batchSize?: number;  // flush after N entries (default: 20)
  batchMs?: number;    // flush after N ms (default: 10000)
  silent?: boolean;    // suppress console errors (default: false)
}

// ── Main class ──────────────────────────────────────────────────

export class Isotropic {
  private apiKey: string;
  private url: string;
  private batching: boolean;
  private batchSize: number;
  private batchMs: number;
  private silent: boolean;
  private queue: CostEntry[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(apiKey: string, opts?: IsotropicOptions) {
    this.apiKey = apiKey;
    this.url = opts?.url || DEFAULT_URL;
    this.batching = opts?.batch || false;
    this.batchSize = opts?.batchSize || 20;
    this.batchMs = opts?.batchMs || 10_000;
    this.silent = opts?.silent || false;
  }

  // ── Core ────────────────────────────────────────────────────

  log(type: CostEntry['type'], provider: string, cost: number, opts?: Partial<CostEntry>) {
    const entry: CostEntry = { type, provider, cost, ...opts };
    if (this.batching) {
      this.queue.push(entry);
      if (this.queue.length >= this.batchSize) this.flush();
      else if (!this.timer) this.timer = setTimeout(() => this.flush(), this.batchMs);
    } else {
      this.send([entry]);
    }
  }

  async flush() {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    if (this.queue.length === 0) return;
    const batch = this.queue.splice(0);
    await this.send(batch);
  }

  // ── AI Providers (auto-calculate cost from response) ──────

  /** Log OpenAI chat completion response */
  openai(response: { model: string; usage?: { prompt_tokens: number; completion_tokens: number } }) {
    if (!response.usage) return;
    const model = response.model;
    const pricing = this.findPricing(OPENAI_PRICING, model) || { input: 2.50 / 1_000_000, output: 10.00 / 1_000_000 };
    const cost = (response.usage.prompt_tokens * pricing.input) + (response.usage.completion_tokens * pricing.output);
    this.log('ai_inference', 'OpenAI', cost, {
      endpoint: model,
      units: response.usage.prompt_tokens + response.usage.completion_tokens,
      unitLabel: 'tokens',
      metadata: { input_tokens: response.usage.prompt_tokens, output_tokens: response.usage.completion_tokens },
    });
  }

  /** Log Anthropic message response */
  anthropic(response: { model: string; usage: { input_tokens: number; output_tokens: number } }) {
    const model = response.model;
    const pricing = this.findPricing(ANTHROPIC_PRICING, model) || { input: 3.00 / 1_000_000, output: 15.00 / 1_000_000 };
    const cost = (response.usage.input_tokens * pricing.input) + (response.usage.output_tokens * pricing.output);
    this.log('ai_inference', 'Anthropic', cost, {
      endpoint: model,
      units: response.usage.input_tokens + response.usage.output_tokens,
      unitLabel: 'tokens',
      metadata: { input_tokens: response.usage.input_tokens, output_tokens: response.usage.output_tokens },
    });
  }

  /** Log Google Gemini response */
  gemini(response: { model?: string; usageMetadata?: { promptTokenCount: number; candidatesTokenCount: number } }, model?: string) {
    const m = model || response.model || 'gemini-1.5-flash';
    const usage = response.usageMetadata;
    if (!usage) return;
    const pricing = this.findPricing(GEMINI_PRICING, m) || { input: 0.075 / 1_000_000, output: 0.30 / 1_000_000 };
    const cost = (usage.promptTokenCount * pricing.input) + (usage.candidatesTokenCount * pricing.output);
    this.log('ai_inference', 'Google', cost, {
      endpoint: m,
      units: usage.promptTokenCount + usage.candidatesTokenCount,
      unitLabel: 'tokens',
      metadata: { input_tokens: usage.promptTokenCount, output_tokens: usage.candidatesTokenCount },
    });
  }

  // ── Convenience ───────────────────────────────────────────

  /** Log a 3rd party API call */
  api(provider: string, endpoint: string, costPerCall: number) {
    this.log('api', provider, costPerCall, { endpoint, units: 1, unitLabel: 'requests' });
  }

  /** Log a hosting cost */
  hosting(provider: string, cost: number, opts?: { endpoint?: string; units?: number; unitLabel?: string }) {
    this.log('hosting', provider, cost, opts);
  }

  // ── Internal ──────────────────────────────────────────────

  private findPricing(table: Record<string, { input: number; output: number }>, model: string) {
    if (table[model]) return table[model];
    // Partial match (e.g. "gpt-4o-2024-08-06" matches "gpt-4o")
    for (const key of Object.keys(table)) {
      if (model.startsWith(key)) return table[key];
    }
    return null;
  }

  private send(entries: CostEntry[]) {
    fetch(this.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(entries.length === 1 ? entries[0] : entries),
    }).catch((err) => {
      if (!this.silent) console.error('[isotropic] Cost log failed:', err.message);
    });
  }
}
