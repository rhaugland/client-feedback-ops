'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface Provider {
  id: string;
  name: string;
  description: string;
  models: string;
  envVar: string;
}

const PROVIDERS: Provider[] = [
  {
    id: 'morpheus',
    name: 'Morpheus',
    description: 'Anthropic-compatible API via Morpheus proxy. Uses Claude models under the hood.',
    models: 'claude-haiku-4-5-20251001',
    envVar: 'MORPHEUS_API_KEY',
  },
  {
    id: 'claude',
    name: 'Claude (Direct)',
    description: 'Direct Anthropic API access. Requires an Anthropic API key.',
    models: 'claude-haiku-4-5-20251001',
    envVar: 'ANTHROPIC_API_KEY',
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    description: 'OpenAI API. Requires an OpenAI API key. (Coming soon)',
    models: 'gpt-4o-mini',
    envVar: 'OPENAI_API_KEY',
  },
];

export function AiModelContent({ currentProvider }: { currentProvider: string }) {
  const [selected, setSelected] = useState(currentProvider);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const router = useRouter();

  async function handleSave() {
    if (selected === currentProvider || saving) return;
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch('/api/v1/settings/ai-model', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: selected }),
      });
      if (res.ok) {
        setSaved(true);
        router.refresh();
        setTimeout(() => setSaved(false), 3000);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <h1 className="text-3xl font-bold" style={{ fontFamily: 'var(--font-heading)' }}>
          AI Model
        </h1>
        {saved && (
          <span className="text-[12px] font-medium px-2.5 py-1 rounded-full" style={{ background: '#D1FAE5', color: '#065F46' }}>
            Saved
          </span>
        )}
      </div>
      <p className="text-sm mb-6" style={{ color: 'var(--text-muted)', maxWidth: 520 }}>
        Choose the AI provider for all platform intelligence — categorization, tagging, triage, deduplication, and changelogs.
      </p>

      <div className="flex flex-col gap-3" style={{ maxWidth: 520 }}>
        {PROVIDERS.map((provider) => {
          const isActive = selected === provider.id;
          return (
            <button
              key={provider.id}
              onClick={() => setSelected(provider.id)}
              className="text-left rounded-xl p-5 transition-all"
              style={{
                border: `2px solid ${isActive ? 'var(--accent)' : 'var(--border)'}`,
                background: isActive ? 'var(--accent-light)' : 'var(--bg-card, #fff)',
                cursor: 'pointer',
              }}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[14px] font-semibold" style={{ color: 'var(--text)' }}>
                  {provider.name}
                </span>
                {currentProvider === provider.id && (
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: 'var(--accent)', color: '#fff' }}>
                    Active
                  </span>
                )}
              </div>
              <p className="text-[12px] mb-2" style={{ color: 'var(--text-muted)' }}>
                {provider.description}
              </p>
              <div className="flex items-center gap-3">
                <span className="text-[11px] font-mono px-2 py-0.5 rounded" style={{ background: 'var(--bg)', color: 'var(--text-muted)' }}>
                  {provider.models}
                </span>
                <span className="text-[10px]" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>
                  env: {provider.envVar}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {selected !== currentProvider && (
        <button
          onClick={handleSave}
          disabled={saving}
          className="mt-4 text-[13px] font-medium px-5 py-2.5 rounded-lg transition-all"
          style={{
            background: 'var(--accent)',
            color: '#fff',
            border: 'none',
            cursor: saving ? 'default' : 'pointer',
            opacity: saving ? 0.6 : 1,
          }}
        >
          {saving ? 'Saving...' : 'Switch Provider'}
        </button>
      )}
    </div>
  );
}
