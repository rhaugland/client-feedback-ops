import { createAiClient } from './client';
import { logAnthropicCost } from '../cost-logger';

export const DOMAINS = [
  'all',
  'frontend-ui',
  'frontend-ux',
  'backend',
  'api',
  'database',
  'devops',
  'infrastructure',
  'cybersecurity',
  'authentication',
  'payments',
  'performance',
  'mobile',
  'analytics',
  'ai-ml',
  'testing',
  'documentation',
  'accessibility',
  'integrations',
  'notifications',
  'search',
  'general',
] as const;

export type Domain = (typeof DOMAINS)[number];

export const DOMAIN_LABELS: Record<Domain, string> = {
  'all': 'All',
  'frontend-ui': 'Frontend UI',
  'frontend-ux': 'Frontend UX',
  'backend': 'Backend',
  'api': 'API',
  'database': 'Database',
  'devops': 'DevOps',
  'infrastructure': 'Infrastructure',
  'cybersecurity': 'Cybersecurity',
  'authentication': 'Authentication',
  'payments': 'Payments',
  'performance': 'Performance',
  'mobile': 'Mobile',
  'analytics': 'Analytics',
  'ai-ml': 'AI / ML',
  'testing': 'Testing',
  'documentation': 'Documentation',
  'accessibility': 'Accessibility',
  'integrations': 'Integrations',
  'notifications': 'Notifications',
  'search': 'Search',
  'general': 'General',
};

export async function classifyDomain(text: string, projectId: string): Promise<Domain> {
  try {
    const ai = await createAiClient();
    if (!ai) return 'general';

    const response = await ai.client.messages.create({
      model: ai.model,
      max_tokens: 20,
      messages: [
        {
          role: 'user',
          content: `Classify this feedback into the most relevant software domain. Reply with ONLY the domain key.\nDomains: ${DOMAINS.filter((d) => d !== 'all').join(', ')}\n\nFeedback: "${text}"`,
        },
      ],
    });

    logAnthropicCost(projectId, response as any);

    const result = (response.content[0] as { text: string }).text.trim().toLowerCase();
    return DOMAINS.includes(result as Domain) ? (result as Domain) : 'general';
  } catch (err) {
    console.error('AI domain classification failed, defaulting to "general":', err);
    return 'general';
  }
}
