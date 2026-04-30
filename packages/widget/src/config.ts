export interface ThemeConfig {
  accentColor: string;
  textColor: string;
  backgroundColor: string;
  fontFamily: string;
  radius: string;
}

export type TriggerShape = 'pill' | 'coin' | 'square';

export interface TwoCentsConfig {
  key: string;
  mode: 'float' | 'tab' | 'manual';
  position: 'bottom-right' | 'bottom-left';
  delay: number;
  screenshot: boolean;
  respectDNT: boolean;
  theme: ThemeConfig;
  triggerShape: TriggerShape;
  metadata?: Record<string, string>;
  onSubmit?: (feedback: any) => void;
  apiUrl: string;
}

export type TwoCentsUserConfig = {
  key: string;
  mode?: TwoCentsConfig['mode'];
  position?: TwoCentsConfig['position'];
  delay?: number;
  screenshot?: boolean;
  respectDNT?: boolean;
  theme?: Partial<ThemeConfig>;
  triggerShape?: TriggerShape;
  metadata?: Record<string, string>;
  onSubmit?: (feedback: any) => void;
  apiUrl?: string;
};

const DEFAULTS: Omit<TwoCentsConfig, 'key'> = {
  mode: 'float',
  position: 'bottom-right',
  delay: 3000,
  screenshot: true,
  respectDNT: true,
  triggerShape: 'pill',
  apiUrl: 'https://api.twocents.dev',
  theme: {
    accentColor: '#4F46E5',
    textColor: '#1a1a1a',
    backgroundColor: '#ffffff',
    fontFamily: 'system-ui, sans-serif',
    radius: '8px',
  },
};

export function resolveConfig(input: TwoCentsUserConfig): TwoCentsConfig {
  if (!input.key) throw new Error('key is required');
  return {
    ...DEFAULTS,
    ...input,
    theme: { ...DEFAULTS.theme, ...input.theme },
  };
}
