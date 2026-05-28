import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import { db } from '@/lib/db';

export type AiProvider = 'morpheus' | 'claude' | 'chatgpt';

interface AiConfig {
  provider: AiProvider;
  model: string;
  apiKey: string | undefined;
}

const MORPHEUS_BASE_URL = 'https://api.mor.org/api/v1';

// Morpheus uses a flagship model; Claude uses Haiku for cost efficiency
const PROVIDER_DEFAULTS: Record<AiProvider, { model: string; envKey: string }> = {
  morpheus: { model: 'qwen3-235b', envKey: 'MORPHEUS_API_KEY' },
  claude: { model: 'claude-haiku-4-5-20251001', envKey: 'ANTHROPIC_API_KEY' },
  chatgpt: { model: 'gpt-4o-mini', envKey: 'OPENAI_API_KEY' },
};

let cachedProvider: { value: AiProvider; fetchedAt: number } | null = null;
const CACHE_TTL = 60_000; // 1 minute

export async function getAiProvider(): Promise<AiProvider> {
  if (cachedProvider && Date.now() - cachedProvider.fetchedAt < CACHE_TTL) {
    return cachedProvider.value;
  }
  const setting = await db.systemSetting.findUnique({ where: { key: 'ai_provider' } });
  const value = (setting?.value as AiProvider) || 'morpheus';
  cachedProvider = { value, fetchedAt: Date.now() };
  return value;
}

export function clearProviderCache() {
  cachedProvider = null;
}

export async function getAiConfig(): Promise<AiConfig> {
  const provider = await getAiProvider();
  const defaults = PROVIDER_DEFAULTS[provider];
  return {
    provider,
    model: defaults.model,
    apiKey: process.env[defaults.envKey],
  };
}

// ── Unified chat interface ──────────────────────────────────────────

export interface AiChatResult {
  text: string;
  model: string;
  usage: { input_tokens: number; output_tokens: number };
}

/**
 * Send a single chat completion to the configured AI provider.
 * Returns the response text and usage info. Returns null if no API key is set.
 */
export async function aiChat(opts: {
  messages: { role: 'user' | 'assistant' | 'system'; content: string }[];
  max_tokens: number;
  system?: string;
}): Promise<AiChatResult | null> {
  const config = await getAiConfig();
  if (!config.apiKey) return null;

  if (config.provider === 'morpheus' || config.provider === 'chatgpt') {
    return openaiChat(config, opts);
  }
  return anthropicChat(config, opts);
}

async function anthropicChat(
  config: AiConfig,
  opts: { messages: { role: string; content: string }[]; max_tokens: number; system?: string },
): Promise<AiChatResult> {
  const client = new Anthropic({ apiKey: config.apiKey });

  // Anthropic doesn't accept system role in messages — extract it
  const systemMsg = opts.system || opts.messages.find((m) => m.role === 'system')?.content;
  const messages = opts.messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

  const response = await client.messages.create({
    model: config.model,
    max_tokens: opts.max_tokens,
    ...(systemMsg ? { system: systemMsg } : {}),
    messages,
  });

  return {
    text: (response.content[0] as { text: string }).text.trim(),
    model: response.model,
    usage: { input_tokens: response.usage.input_tokens, output_tokens: response.usage.output_tokens },
  };
}

async function openaiChat(
  config: AiConfig,
  opts: { messages: { role: string; content: string }[]; max_tokens: number; system?: string },
): Promise<AiChatResult> {
  const clientOpts: ConstructorParameters<typeof OpenAI>[0] = { apiKey: config.apiKey };
  if (config.provider === 'morpheus') {
    clientOpts.baseURL = MORPHEUS_BASE_URL;
  }
  const client = new OpenAI(clientOpts);

  const messages: OpenAI.ChatCompletionMessageParam[] = [];
  if (opts.system) {
    messages.push({ role: 'system', content: opts.system });
  }
  for (const m of opts.messages) {
    messages.push({ role: m.role as 'user' | 'assistant' | 'system', content: m.content });
  }

  const response = await client.chat.completions.create({
    model: config.model,
    max_tokens: opts.max_tokens,
    messages,
  });

  const choice = response.choices[0];
  return {
    text: (choice.message.content || '').trim(),
    model: response.model,
    usage: {
      input_tokens: response.usage?.prompt_tokens || 0,
      output_tokens: response.usage?.completion_tokens || 0,
    },
  };
}

// ── Vision interface (for image analysis) ────────────────────────────

/**
 * Analyze an image with the configured AI provider's vision model.
 * Accepts a base64-encoded image and returns analysis text.
 */
export async function aiVision(opts: {
  imageBase64: string;
  mediaType: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';
  prompt: string;
  max_tokens?: number;
}): Promise<AiChatResult | null> {
  const config = await getAiConfig();
  if (!config.apiKey) return null;

  // Use a vision-capable model
  const visionConfig = { ...config };
  if (config.provider === 'claude') {
    visionConfig.model = 'claude-haiku-4-5-20251001';
  } else if (config.provider === 'chatgpt') {
    visionConfig.model = 'gpt-4o-mini';
  }
  // morpheus may not support vision — try anyway

  if (visionConfig.provider === 'morpheus' || visionConfig.provider === 'chatgpt') {
    return openaiVision(visionConfig, opts);
  }
  return anthropicVision(visionConfig, opts);
}

async function anthropicVision(
  config: AiConfig,
  opts: { imageBase64: string; mediaType: string; prompt: string; max_tokens?: number },
): Promise<AiChatResult> {
  const client = new Anthropic({ apiKey: config.apiKey });

  const response = await client.messages.create({
    model: config.model,
    max_tokens: opts.max_tokens || 500,
    messages: [{
      role: 'user',
      content: [
        {
          type: 'image',
          source: {
            type: 'base64',
            media_type: opts.mediaType as 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif',
            data: opts.imageBase64,
          },
        },
        { type: 'text', text: opts.prompt },
      ],
    }],
  });

  return {
    text: (response.content[0] as { text: string }).text.trim(),
    model: response.model,
    usage: { input_tokens: response.usage.input_tokens, output_tokens: response.usage.output_tokens },
  };
}

async function openaiVision(
  config: AiConfig,
  opts: { imageBase64: string; mediaType: string; prompt: string; max_tokens?: number },
): Promise<AiChatResult> {
  const clientOpts: ConstructorParameters<typeof OpenAI>[0] = { apiKey: config.apiKey };
  if (config.provider === 'morpheus') {
    clientOpts.baseURL = MORPHEUS_BASE_URL;
  }
  const client = new OpenAI(clientOpts);

  const response = await client.chat.completions.create({
    model: config.model,
    max_tokens: opts.max_tokens || 500,
    messages: [{
      role: 'user',
      content: [
        {
          type: 'image_url',
          image_url: { url: `data:${opts.mediaType};base64,${opts.imageBase64}` },
        },
        { type: 'text', text: opts.prompt },
      ],
    }],
  });

  const choice = response.choices[0];
  return {
    text: (choice.message.content || '').trim(),
    model: response.model,
    usage: {
      input_tokens: response.usage?.prompt_tokens || 0,
      output_tokens: response.usage?.completion_tokens || 0,
    },
  };
}

// ── Streaming interface (for install-help chat) ─────────────────────

export async function aiStream(opts: {
  messages: { role: 'user' | 'assistant' | 'system'; content: string }[];
  max_tokens: number;
  system?: string;
}): Promise<ReadableStream<string> | null> {
  const config = await getAiConfig();
  if (!config.apiKey) return null;

  if (config.provider === 'morpheus' || config.provider === 'chatgpt') {
    return openaiStream(config, opts);
  }
  return anthropicStream(config, opts);
}

async function anthropicStream(
  config: AiConfig,
  opts: { messages: { role: string; content: string }[]; max_tokens: number; system?: string },
): Promise<ReadableStream<string>> {
  const client = new Anthropic({ apiKey: config.apiKey });
  const systemMsg = opts.system || opts.messages.find((m) => m.role === 'system')?.content;
  const messages = opts.messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

  const stream = client.messages.stream({
    model: config.model,
    max_tokens: opts.max_tokens,
    ...(systemMsg ? { system: systemMsg } : {}),
    messages,
  });

  return new ReadableStream<string>({
    async start(controller) {
      for await (const chunk of stream) {
        if (chunk.type === 'content_block_delta' && 'delta' in chunk && 'text' in (chunk as any).delta) {
          controller.enqueue((chunk as any).delta.text);
        }
      }
      controller.close();
    },
  });
}

async function openaiStream(
  config: AiConfig,
  opts: { messages: { role: string; content: string }[]; max_tokens: number; system?: string },
): Promise<ReadableStream<string>> {
  const clientOpts: ConstructorParameters<typeof OpenAI>[0] = { apiKey: config.apiKey };
  if (config.provider === 'morpheus') {
    clientOpts.baseURL = MORPHEUS_BASE_URL;
  }
  const client = new OpenAI(clientOpts);

  const messages: OpenAI.ChatCompletionMessageParam[] = [];
  if (opts.system) {
    messages.push({ role: 'system', content: opts.system });
  }
  for (const m of opts.messages) {
    messages.push({ role: m.role as 'user' | 'assistant' | 'system', content: m.content });
  }

  const stream = await client.chat.completions.create({
    model: config.model,
    max_tokens: opts.max_tokens,
    messages,
    stream: true,
  });

  return new ReadableStream<string>({
    async start(controller) {
      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content;
        if (delta) controller.enqueue(delta);
      }
      controller.close();
    },
  });
}

// ── Legacy createAiClient (keep for incremental migration) ──────────

/** @deprecated Use aiChat() instead */
export async function createAiClient(): Promise<{ client: Anthropic; model: string } | null> {
  const config = await getAiConfig();
  if (!config.apiKey) return null;

  // Only works for Anthropic-compatible providers
  if (config.provider === 'chatgpt') return null;

  // For morpheus, we can't use Anthropic SDK — fall back to claude if available
  if (config.provider === 'morpheus') {
    // Morpheus is OpenAI-compatible, not Anthropic. Callers should migrate to aiChat().
    // For now, return null so callers hit their fallback.
    return null;
  }

  return {
    client: new Anthropic({ apiKey: config.apiKey }),
    model: config.model,
  };
}
