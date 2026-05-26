import Anthropic from '@anthropic-ai/sdk';
import { db } from '@/lib/db';

export type AiProvider = 'morpheus' | 'claude' | 'chatgpt';

interface AiConfig {
  provider: AiProvider;
  model: string;
  apiKey: string | undefined;
}

const PROVIDER_DEFAULTS: Record<AiProvider, { model: string; envKey: string }> = {
  morpheus: { model: 'claude-haiku-4-5-20251001', envKey: 'MORPHEUS_API_KEY' },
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

export async function createAiClient(): Promise<{ client: Anthropic; model: string } | null> {
  const config = await getAiConfig();
  if (!config.apiKey) return null;

  if (config.provider === 'chatgpt') {
    // ChatGPT uses OpenAI-compatible endpoint through Anthropic SDK is not possible
    // For now, return null if chatgpt is selected but no Anthropic-compatible key exists
    // TODO: Add OpenAI SDK support
    return null;
  }

  return {
    client: new Anthropic({ apiKey: config.apiKey }),
    model: config.model,
  };
}
