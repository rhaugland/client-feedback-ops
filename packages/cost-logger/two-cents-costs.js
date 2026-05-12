/**
 * Two Cents Cost Logger — drop this single file into any project.
 *
 * Setup:
 *   const { TwoCents } = require('./two-cents-costs');
 *   const tc = new TwoCents('your-project-api-secret-key');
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
 *
 * Log hosting:
 *   tc.hosting('Vercel', 12.50);
 *
 * Log anything:
 *   tc.log('ai_inference', 'Google', 0.003, { endpoint: 'gemini-1.5-flash' });
 */

const DEFAULT_URL = 'https://two-cents-xi.vercel.app/api/v1/costs';

const OPENAI_PRICING = {
  'gpt-4o':        { input: 2.50 / 1e6, output: 10.00 / 1e6 },
  'gpt-4o-mini':   { input: 0.15 / 1e6, output: 0.60 / 1e6 },
  'gpt-4-turbo':   { input: 10.00 / 1e6, output: 30.00 / 1e6 },
  'gpt-3.5-turbo': { input: 0.50 / 1e6, output: 1.50 / 1e6 },
  'o1':            { input: 15.00 / 1e6, output: 60.00 / 1e6 },
  'o1-mini':       { input: 3.00 / 1e6, output: 12.00 / 1e6 },
  'o3':            { input: 10.00 / 1e6, output: 40.00 / 1e6 },
  'o3-mini':       { input: 1.10 / 1e6, output: 4.40 / 1e6 },
};

const ANTHROPIC_PRICING = {
  'claude-opus-4-6':            { input: 15.00 / 1e6, output: 75.00 / 1e6 },
  'claude-sonnet-4-6':          { input: 3.00 / 1e6, output: 15.00 / 1e6 },
  'claude-haiku-4-5-20251001':  { input: 0.80 / 1e6, output: 4.00 / 1e6 },
  'claude-3-5-sonnet-20241022': { input: 3.00 / 1e6, output: 15.00 / 1e6 },
};

const GEMINI_PRICING = {
  'gemini-1.5-pro':   { input: 1.25 / 1e6, output: 5.00 / 1e6 },
  'gemini-1.5-flash':  { input: 0.075 / 1e6, output: 0.30 / 1e6 },
  'gemini-2.0-flash':  { input: 0.10 / 1e6, output: 0.40 / 1e6 },
};

class TwoCents {
  constructor(apiKey, opts = {}) {
    this.apiKey = apiKey;
    this.url = opts.url || DEFAULT_URL;
    this.batching = opts.batch || false;
    this.batchSize = opts.batchSize || 20;
    this.batchMs = opts.batchMs || 10000;
    this.silent = opts.silent || false;
    this.queue = [];
    this.timer = null;
  }

  log(type, provider, cost, opts = {}) {
    const entry = { type, provider, cost, ...opts };
    if (this.batching) {
      this.queue.push(entry);
      if (this.queue.length >= this.batchSize) this.flush();
      else if (!this.timer) this.timer = setTimeout(() => this.flush(), this.batchMs);
    } else {
      this._send([entry]);
    }
  }

  async flush() {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    if (this.queue.length === 0) return;
    const batch = this.queue.splice(0);
    await this._send(batch);
  }

  openai(response) {
    if (!response.usage) return;
    const p = this._findPricing(OPENAI_PRICING, response.model) || OPENAI_PRICING['gpt-4o'];
    const cost = (response.usage.prompt_tokens * p.input) + (response.usage.completion_tokens * p.output);
    this.log('ai_inference', 'OpenAI', cost, {
      endpoint: response.model,
      units: response.usage.prompt_tokens + response.usage.completion_tokens,
      unitLabel: 'tokens',
    });
  }

  anthropic(response) {
    const p = this._findPricing(ANTHROPIC_PRICING, response.model) || ANTHROPIC_PRICING['claude-sonnet-4-6'];
    const cost = (response.usage.input_tokens * p.input) + (response.usage.output_tokens * p.output);
    this.log('ai_inference', 'Anthropic', cost, {
      endpoint: response.model,
      units: response.usage.input_tokens + response.usage.output_tokens,
      unitLabel: 'tokens',
    });
  }

  gemini(response, model) {
    const m = model || response.model || 'gemini-1.5-flash';
    const u = response.usageMetadata;
    if (!u) return;
    const p = this._findPricing(GEMINI_PRICING, m) || GEMINI_PRICING['gemini-1.5-flash'];
    const cost = (u.promptTokenCount * p.input) + (u.candidatesTokenCount * p.output);
    this.log('ai_inference', 'Google', cost, {
      endpoint: m,
      units: u.promptTokenCount + u.candidatesTokenCount,
      unitLabel: 'tokens',
    });
  }

  api(provider, endpoint, costPerCall) {
    this.log('api', provider, costPerCall, { endpoint, units: 1, unitLabel: 'requests' });
  }

  hosting(provider, cost, opts = {}) {
    this.log('hosting', provider, cost, opts);
  }

  _findPricing(table, model) {
    if (table[model]) return table[model];
    for (const key of Object.keys(table)) {
      if (model.startsWith(key)) return table[key];
    }
    return null;
  }

  _send(entries) {
    fetch(this.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${this.apiKey}` },
      body: JSON.stringify(entries.length === 1 ? entries[0] : entries),
    }).catch((err) => {
      if (!this.silent) console.error('[two-cents] Cost log failed:', err.message);
    });
  }
}

module.exports = { TwoCents };
