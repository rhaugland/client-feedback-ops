'use client';

import { useState } from 'react';

interface CostSetupProject {
  id: string;
  name: string;
  apiKeySecret: string | null;
}

export function CostSetupContent({ projects }: { projects: CostSetupProject[] }) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const setupProjects = projects.filter((p) => p.apiKeySecret);
  const [setupProject, setSetupProject] = useState(setupProjects[0]?.id || '');
  const selected = setupProjects.find((p) => p.id === setupProject) || setupProjects[0];

  if (setupProjects.length === 0) {
    return (
      <div className="card p-12 text-center">
        <div className="text-5xl mb-4">{'\u{1F4B0}'}</div>
        <h2 className="text-xl font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          No API keys found
        </h2>
        <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
          No projects have API keys yet. Go to <strong>Settings</strong> to generate one, then come back here to set up cost tracking.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="card overflow-hidden" style={{ border: '1.5px solid var(--accent)', borderRadius: '12px' }}>
        {/* Header */}
        <div className="px-5 pt-5 pb-4" style={{ background: 'linear-gradient(135deg, var(--card-bg, #f2f3f8) 0%, #fff 100%)' }}>
          <h3 className="text-base font-bold mb-1" style={{ fontFamily: 'var(--font-heading)' }}>Connect your app to Isotropic</h3>
          <p className="text-[13px]" style={{ color: 'var(--text-muted)', lineHeight: 1.5 }}>
            Automatically track every AI call, API request, and hosting cost your app generates — then see it all in the Costs dashboard.
          </p>
        </div>

        <div className="px-5 pb-5">
          {/* Project picker */}
          {setupProjects.length > 1 && (
            <div className="mb-4 pt-1">
              <label className="text-[11px] font-semibold block mb-1.5" style={{ color: 'var(--text-muted)', letterSpacing: '0.03em', textTransform: 'uppercase' }}>Select project</label>
              <select
                value={setupProject}
                onChange={(e) => { setSetupProject(e.target.value); setCopiedKey(null); }}
                className="text-sm font-medium rounded-lg px-3 py-2 w-full md:w-auto"
                style={{ border: '1.5px solid var(--border)', background: '#fff', minWidth: '200px' }}
              >
                {setupProjects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
          )}

          {selected && (
            <>
              {/* Step 1 */}
              <div className="mb-5">
                <div className="flex items-center gap-2 mb-2">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-bold text-white" style={{ background: 'var(--accent)' }}>1</span>
                  <span className="text-[13px] font-semibold">Copy your secret API key</span>
                </div>
                <p className="text-[12px] mb-2 ml-7" style={{ color: 'var(--text-muted)' }}>
                  This key links cost data from your app back to <strong>{selected.name}</strong>. Keep it private — never put it in client-side code.
                </p>
                <div className="ml-7 flex items-center gap-2">
                  <div className="flex-1 font-mono text-[12px] px-3 py-2 rounded-lg" style={{ background: 'var(--card-bg, #f2f3f8)', border: '1px solid var(--border)', letterSpacing: '0.02em' }}>
                    {selected.apiKeySecret!.slice(0, 12)}{'\u2022'.repeat(8)}{selected.apiKeySecret!.slice(-4)}
                  </div>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(selected.apiKeySecret!);
                      setCopiedKey(selected.id);
                      setTimeout(() => setCopiedKey(null), 2500);
                    }}
                    className="px-3.5 py-2 rounded-lg text-[12px] font-semibold whitespace-nowrap"
                    style={{ background: copiedKey === selected.id ? '#D1FAE5' : 'var(--accent)', color: copiedKey === selected.id ? '#065F46' : '#fff', border: 'none', cursor: 'pointer', transition: 'all 0.15s' }}
                  >
                    {copiedKey === selected.id ? 'Copied!' : 'Copy Key'}
                  </button>
                </div>
              </div>

              {/* Step 2 */}
              <div className="mb-5">
                <div className="flex items-center gap-2 mb-2">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-bold text-white" style={{ background: 'var(--accent)' }}>2</span>
                  <span className="text-[13px] font-semibold">Add the logger file to your project</span>
                </div>
                <p className="text-[12px] mb-2 ml-7" style={{ color: 'var(--text-muted)' }}>
                  Copy the file <code className="text-[11px] px-1.5 py-0.5 rounded font-semibold" style={{ background: 'var(--card-bg, #f2f3f8)', border: '1px solid var(--border)' }}>isotropic-costs.ts</code> (or <code className="text-[11px] px-1.5 py-0.5 rounded font-semibold" style={{ background: 'var(--card-bg, #f2f3f8)', border: '1px solid var(--border)' }}>.js</code>) into your app. It&apos;s a single file — no npm install needed.
                </p>
              </div>

              {/* Step 3 */}
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-bold text-white" style={{ background: 'var(--accent)' }}>3</span>
                  <span className="text-[13px] font-semibold">Start tracking costs</span>
                </div>
                <p className="text-[12px] mb-2.5 ml-7" style={{ color: 'var(--text-muted)' }}>
                  Add these lines wherever your app makes AI calls, API requests, or has hosting costs. Each one is a single line of code.
                </p>
                <div className="ml-7 rounded-lg overflow-hidden" style={{ border: '1px solid var(--border)' }}>
                  <div className="px-3 py-1.5 text-[10px] font-semibold" style={{ background: 'var(--card-bg, #f2f3f8)', color: 'var(--text-muted)', borderBottom: '1px solid var(--border)', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                    Add this once at the top of your file
                  </div>
                  <pre className="text-[12px] font-mono px-4 py-3 overflow-x-auto" style={{ background: '#fff', color: 'var(--foreground)', lineHeight: 1.6, margin: 0 }}>
{`import { Isotropic } from './isotropic-costs';
const tc = new Isotropic('${selected.apiKeySecret!.slice(0, 8)}...');`}
                  </pre>
                  <div className="px-3 py-1.5 text-[10px] font-semibold" style={{ background: 'var(--card-bg, #f2f3f8)', color: 'var(--text-muted)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                    Then log costs wherever they happen
                  </div>
                  <pre className="text-[12px] font-mono px-4 py-3 overflow-x-auto" style={{ background: '#fff', color: 'var(--foreground)', lineHeight: 1.6, margin: 0 }}>
{`// After an OpenAI call — calculates cost automatically
tc.openai(response);

// After an Anthropic call — calculates cost automatically
tc.anthropic(response);

// After a Gemini call — calculates cost automatically
tc.gemini(response);

// Any 3rd party API — you set the cost per call
tc.api('Decodo', '/api/scrape', 0.05);

// Monthly hosting costs
tc.hosting('Vercel', 12.50);`}
                  </pre>
                </div>
              </div>

              {/* How it works */}
              <div className="ml-7 mt-4 p-3.5 rounded-lg" style={{ background: 'var(--card-bg, #f2f3f8)', border: '1px solid var(--border)' }}>
                <p className="text-[11px] font-semibold mb-1.5" style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>How it works</p>
                <ul className="text-[12px] flex flex-col gap-1" style={{ color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  <li>For AI calls (OpenAI, Anthropic, Gemini) — the logger reads the token count from the response and calculates the dollar cost automatically.</li>
                  <li>For API and hosting — you provide the cost amount yourself.</li>
                  <li>Every cost shows up in the <strong>Costs</strong> dashboard within seconds.</li>
                </ul>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
