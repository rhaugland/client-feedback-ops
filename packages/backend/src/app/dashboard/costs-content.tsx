'use client';

import { useState } from 'react';

interface CostEntry {
  id: string;
  projectId: string;
  projectName: string;
  type: string;
  provider: string;
  endpoint: string | null;
  cost: number;
  units: number | null;
  unitLabel: string | null;
  createdAt: string;
}

interface Summary {
  totalCost: number;
  totalEntries: number;
  byProvider: { provider: string; cost: number; count: number }[];
  byType: { type: string; cost: number; count: number }[];
  byProject: { projectId: string; projectName: string; cost: number; count: number }[];
}

interface Project {
  id: string;
  name: string;
  apiKeySecret: string | null;
}

const typeLabels: Record<string, { label: string; color: string; bg: string }> = {
  ai_inference: { label: 'AI Inference', color: '#7C3AED', bg: '#EDE9FE' },
  api: { label: '3rd Party API', color: '#0369A1', bg: '#E0F2FE' },
  hosting: { label: 'Hosting', color: '#B45309', bg: '#FEF3C7' },
};

function formatCost(cost: number): string {
  if (cost < 0.01) return `$${cost.toFixed(4)}`;
  if (cost < 1) return `$${cost.toFixed(3)}`;
  return `$${cost.toFixed(2)}`;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function CostsContent({
  entries,
  summary,
  projects,
}: {
  entries: CostEntry[];
  summary: Summary;
  projects: Project[];
}) {
  const [filterProject, setFilterProject] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterProvider, setFilterProvider] = useState<string>('all');
  const [addingEntry, setAddingEntry] = useState(false);

  // Form state for adding entries
  const [formProject, setFormProject] = useState(projects[0]?.id || '');
  const [formType, setFormType] = useState('ai_inference');
  const [formProvider, setFormProvider] = useState('');
  const [formEndpoint, setFormEndpoint] = useState('');
  const [formCost, setFormCost] = useState('');
  const [formUnits, setFormUnits] = useState('');
  const [formUnitLabel, setFormUnitLabel] = useState('');
  const [saving, setSaving] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [setupProject, setSetupProject] = useState(projects.find((p) => p.apiKeySecret)?.id || '');

  const filtered = entries.filter((e) => {
    if (filterProject !== 'all' && e.projectId !== filterProject) return false;
    if (filterType !== 'all' && e.type !== filterType) return false;
    if (filterProvider !== 'all' && e.provider !== filterProvider) return false;
    return true;
  });

  const filteredTotal = filtered.reduce((s, e) => s + e.cost, 0);
  const uniqueProviders = [...new Set(entries.map((e) => e.provider))].sort();

  async function handleAdd() {
    if (!formProject || !formProvider.trim() || !formCost.trim() || saving) return;
    setSaving(true);
    try {
      const res = await fetch('/api/v1/costs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: formProject,
          type: formType,
          provider: formProvider.trim(),
          endpoint: formEndpoint.trim() || null,
          cost: parseFloat(formCost),
          units: formUnits ? parseInt(formUnits) : null,
          unitLabel: formUnitLabel.trim() || null,
        }),
      });
      if (res.ok) {
        setFormProvider('');
        setFormEndpoint('');
        setFormCost('');
        setFormUnits('');
        setFormUnitLabel('');
        setAddingEntry(false);
        window.location.reload();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            Costs
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Track every inference, API call, and hosting cost — then bill it back.
          </p>
        </div>
        <button
          onClick={() => setAddingEntry(!addingEntry)}
          className="px-4 py-2 rounded-lg text-sm font-medium text-white"
          style={{ background: 'var(--accent)', border: 'none', cursor: 'pointer' }}
        >
          + Log Cost
        </button>
      </div>

      {/* Add entry form */}
      {addingEntry && (
        <div className="card p-5 mb-6" style={{ border: '1.5px solid var(--accent)' }}>
          <h3 className="text-sm font-semibold mb-3">Log a cost entry</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-3">
            <div>
              <label className="text-[11px] font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>Client / Project</label>
              <select
                value={formProject}
                onChange={(e) => setFormProject(e.target.value)}
                className="w-full text-sm rounded-lg px-3 py-2"
                style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)' }}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>Cost Type</label>
              <select
                value={formType}
                onChange={(e) => setFormType(e.target.value)}
                className="w-full text-sm rounded-lg px-3 py-2"
                style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)' }}
              >
                <option value="ai_inference">AI Inference</option>
                <option value="api">3rd Party API</option>
                <option value="hosting">Hosting</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>Provider</label>
              <input
                value={formProvider}
                onChange={(e) => setFormProvider(e.target.value)}
                placeholder="e.g. OpenAI, Vercel, Decodo"
                className="w-full text-sm rounded-lg px-3 py-2"
                style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)', outline: 'none' }}
              />
            </div>
            <div>
              <label className="text-[11px] font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>Endpoint / Model</label>
              <input
                value={formEndpoint}
                onChange={(e) => setFormEndpoint(e.target.value)}
                placeholder="e.g. gpt-4o, /api/shorten"
                className="w-full text-sm rounded-lg px-3 py-2"
                style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)', outline: 'none' }}
              />
            </div>
            <div>
              <label className="text-[11px] font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>Cost (USD)</label>
              <input
                value={formCost}
                onChange={(e) => setFormCost(e.target.value)}
                placeholder="0.0035"
                type="number"
                step="0.0001"
                className="w-full text-sm rounded-lg px-3 py-2"
                style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)', outline: 'none' }}
              />
            </div>
            <div>
              <label className="text-[11px] font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>Units (optional)</label>
              <div className="flex gap-1.5">
                <input
                  value={formUnits}
                  onChange={(e) => setFormUnits(e.target.value)}
                  placeholder="1500"
                  type="number"
                  className="flex-1 text-sm rounded-lg px-3 py-2"
                  style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)', outline: 'none' }}
                />
                <input
                  value={formUnitLabel}
                  onChange={(e) => setFormUnitLabel(e.target.value)}
                  placeholder="tokens"
                  className="w-20 text-sm rounded-lg px-2 py-2"
                  style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)', outline: 'none' }}
                />
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleAdd}
              disabled={saving || !formProvider.trim() || !formCost.trim()}
              className="px-4 py-2 rounded-lg text-sm font-medium text-white"
              style={{ background: formProvider.trim() && formCost.trim() ? 'var(--accent)' : '#ccc', border: 'none', cursor: 'pointer', opacity: saving ? 0.5 : 1 }}
            >
              {saving ? 'Saving...' : 'Save Entry'}
            </button>
            <button
              onClick={() => setAddingEntry(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium"
              style={{ background: 'none', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-muted)' }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Setup / Integration */}
      <div className="mb-6">
        <button
          onClick={() => setShowSetup(!showSetup)}
          className="flex items-center gap-2 text-sm font-medium px-3 py-2 rounded-lg"
          style={{ background: showSetup ? 'var(--accent)' : 'var(--card-bg, #FAF8F5)', border: '1px solid var(--border)', cursor: 'pointer', color: showSetup ? '#fff' : 'var(--foreground)' }}
        >
          <span style={{ fontSize: '10px', transform: showSetup ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.15s', display: 'inline-block' }}>&#9654;</span>
          Setup &amp; Integration
        </button>
        {showSetup && (() => {
          const setupProjects = projects.filter((p) => p.apiKeySecret);
          const selected = setupProjects.find((p) => p.id === setupProject) || setupProjects[0];
          return (
            <div className="card mt-2 overflow-hidden" style={{ border: '1.5px solid var(--accent)', borderRadius: '12px' }}>
              {/* Header */}
              <div className="px-5 pt-5 pb-4" style={{ background: 'linear-gradient(135deg, var(--card-bg, #FAF8F5) 0%, #fff 100%)' }}>
                <h3 className="text-base font-bold mb-1" style={{ fontFamily: 'var(--font-heading)' }}>Connect your app to Two Cents</h3>
                <p className="text-[13px]" style={{ color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  Automatically track every AI call, API request, and hosting cost your app generates — then see it all here.
                </p>
              </div>

              {setupProjects.length === 0 ? (
                <div className="px-5 py-6 text-center">
                  <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                    No projects have API keys yet. Go to <strong>Settings</strong> to generate one.
                  </p>
                </div>
              ) : (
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
                          <div className="flex-1 font-mono text-[12px] px-3 py-2 rounded-lg" style={{ background: 'var(--card-bg, #FAF8F5)', border: '1px solid var(--border)', letterSpacing: '0.02em' }}>
                            {selected.apiKeySecret!.slice(0, 12)}{'•'.repeat(8)}{selected.apiKeySecret!.slice(-4)}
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
                          Copy the file <code className="text-[11px] px-1.5 py-0.5 rounded font-semibold" style={{ background: 'var(--card-bg, #FAF8F5)', border: '1px solid var(--border)' }}>two-cents-costs.ts</code> (or <code className="text-[11px] px-1.5 py-0.5 rounded font-semibold" style={{ background: 'var(--card-bg, #FAF8F5)', border: '1px solid var(--border)' }}>.js</code>) into your app. It&apos;s a single file — no npm install needed.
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
                          <div className="px-3 py-1.5 text-[10px] font-semibold" style={{ background: 'var(--card-bg, #FAF8F5)', color: 'var(--text-muted)', borderBottom: '1px solid var(--border)', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                            Add this once at the top of your file
                          </div>
                          <pre className="text-[12px] font-mono px-4 py-3 overflow-x-auto" style={{ background: '#fff', color: 'var(--foreground)', lineHeight: 1.6, margin: 0 }}>
{`import { TwoCents } from './two-cents-costs';
const tc = new TwoCents('${selected.apiKeySecret!.slice(0, 8)}...');`}
                          </pre>
                          <div className="px-3 py-1.5 text-[10px] font-semibold" style={{ background: 'var(--card-bg, #FAF8F5)', color: 'var(--text-muted)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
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
                      <div className="ml-7 mt-4 p-3.5 rounded-lg" style={{ background: 'var(--card-bg, #FAF8F5)', border: '1px solid var(--border)' }}>
                        <p className="text-[11px] font-semibold mb-1.5" style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>How it works</p>
                        <ul className="text-[12px] flex flex-col gap-1" style={{ color: 'var(--text-muted)', lineHeight: 1.5 }}>
                          <li>For AI calls (OpenAI, Anthropic, Gemini) — the logger reads the token count from the response and calculates the dollar cost automatically.</li>
                          <li>For API and hosting — you provide the cost amount yourself.</li>
                          <li>Every cost shows up here in your dashboard within seconds.</li>
                        </ul>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="card p-4">
          <p className="text-[11px] font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Total Spend</p>
          <p className="text-2xl font-bold" style={{ fontFamily: 'var(--font-heading)' }}>
            ${summary.totalCost.toFixed(2)}
          </p>
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {summary.totalEntries} entries
          </p>
        </div>
        {Object.entries(typeLabels).map(([key, style]) => {
          const data = summary.byType.find((t) => t.type === key);
          return (
            <div key={key} className="card p-4">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="w-2 h-2 rounded-full" style={{ background: style.color }} />
                <p className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>{style.label}</p>
              </div>
              <p className="text-xl font-bold" style={{ fontFamily: 'var(--font-heading)' }}>
                ${(data?.cost || 0).toFixed(2)}
              </p>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {data?.count || 0} calls
              </p>
            </div>
          );
        })}
      </div>

      {/* Breakdown by provider + project */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {/* By provider */}
        <div className="card p-4">
          <h3 className="text-xs font-semibold mb-3" style={{ color: 'var(--text-muted)' }}>By Provider</h3>
          {summary.byProvider.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>No data yet</p>
          ) : (
            <div className="flex flex-col gap-2">
              {summary.byProvider.map((p) => {
                const pct = summary.totalCost > 0 ? (p.cost / summary.totalCost) * 100 : 0;
                return (
                  <div key={p.provider}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[12px] font-medium">{p.provider}</span>
                      <span className="text-[12px] font-semibold">{formatCost(p.cost)}</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full" style={{ background: 'var(--border)' }}>
                      <div className="h-full rounded-full" style={{ width: `${Math.max(pct, 2)}%`, background: 'var(--accent)' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* By project/client */}
        <div className="card p-4">
          <h3 className="text-xs font-semibold mb-3" style={{ color: 'var(--text-muted)' }}>By Client</h3>
          {summary.byProject.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>No data yet</p>
          ) : (
            <div className="flex flex-col gap-2">
              {summary.byProject
                .sort((a, b) => b.cost - a.cost)
                .map((p) => {
                  const pct = summary.totalCost > 0 ? (p.cost / summary.totalCost) * 100 : 0;
                  return (
                    <div key={p.projectId}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[12px] font-medium">{p.projectName}</span>
                        <span className="text-[12px] font-semibold">{formatCost(p.cost)}</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full" style={{ background: 'var(--border)' }}>
                        <div className="h-full rounded-full" style={{ width: `${Math.max(pct, 2)}%`, background: '#7C3AED' }} />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>Filter:</span>
        <select
          value={filterProject}
          onChange={(e) => setFilterProject(e.target.value)}
          className="text-[12px] rounded-lg px-2.5 py-1.5"
          style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)' }}
        >
          <option value="all">All clients</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="text-[12px] rounded-lg px-2.5 py-1.5"
          style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)' }}
        >
          <option value="all">All types</option>
          <option value="ai_inference">AI Inference</option>
          <option value="api">3rd Party API</option>
          <option value="hosting">Hosting</option>
        </select>
        <select
          value={filterProvider}
          onChange={(e) => setFilterProvider(e.target.value)}
          className="text-[12px] rounded-lg px-2.5 py-1.5"
          style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)' }}
        >
          <option value="all">All providers</option>
          {uniqueProviders.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        {(filterProject !== 'all' || filterType !== 'all' || filterProvider !== 'all') && (
          <span className="text-[11px] font-semibold ml-1" style={{ color: 'var(--accent)' }}>
            Showing: {formatCost(filteredTotal)} across {filtered.length} entries
          </span>
        )}
      </div>

      {/* Ledger table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left" style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(250, 248, 245, 0.5)' }}>
                <th className="text-[11px] font-semibold px-4 py-2.5" style={{ color: 'var(--text-muted)' }}>Date</th>
                <th className="text-[11px] font-semibold px-4 py-2.5" style={{ color: 'var(--text-muted)' }}>Client</th>
                <th className="text-[11px] font-semibold px-4 py-2.5" style={{ color: 'var(--text-muted)' }}>Type</th>
                <th className="text-[11px] font-semibold px-4 py-2.5" style={{ color: 'var(--text-muted)' }}>Provider</th>
                <th className="text-[11px] font-semibold px-4 py-2.5" style={{ color: 'var(--text-muted)' }}>Endpoint</th>
                <th className="text-[11px] font-semibold px-4 py-2.5" style={{ color: 'var(--text-muted)' }}>Units</th>
                <th className="text-[11px] font-semibold px-4 py-2.5 text-right" style={{ color: 'var(--text-muted)' }}>Cost</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12">
                    <div className="text-3xl mb-2" style={{ opacity: 0.3 }}>
                      <svg width="40" height="40" viewBox="0 0 40 40" fill="none" style={{ margin: '0 auto' }}>
                        <path d="M20 5v30M13 10c0 0 2-2.5 7-2.5s7 2.5 7 4.5S24 17 20 17s-7 1.5-7 4.5 2 5 7 5 5.5-2 5.5-2" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <p className="text-sm font-medium mb-1">No cost entries yet</p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      Click &ldquo;+ Log Cost&rdquo; to start tracking, or POST to <code className="text-[11px]">/api/v1/costs</code>
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((entry) => {
                  const t = typeLabels[entry.type] || typeLabels.api;
                  return (
                    <tr key={entry.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td className="text-[12px] px-4 py-2.5" style={{ color: 'var(--text-muted)' }}>
                        {formatDate(entry.createdAt)}
                      </td>
                      <td className="text-[12px] px-4 py-2.5 font-medium">{entry.projectName}</td>
                      <td className="px-4 py-2.5">
                        <span
                          className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                          style={{ background: t.bg, color: t.color }}
                        >
                          {t.label}
                        </span>
                      </td>
                      <td className="text-[12px] px-4 py-2.5 font-medium">{entry.provider}</td>
                      <td className="text-[12px] px-4 py-2.5" style={{ color: 'var(--text-muted)' }}>
                        {entry.endpoint || '\u2014'}
                      </td>
                      <td className="text-[12px] px-4 py-2.5" style={{ color: 'var(--text-muted)' }}>
                        {entry.units ? `${entry.units.toLocaleString()} ${entry.unitLabel || ''}` : '\u2014'}
                      </td>
                      <td className="text-[12px] px-4 py-2.5 text-right font-semibold">
                        {formatCost(entry.cost)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {filtered.length > 0 && (
          <div className="flex items-center justify-between px-4 py-2.5" style={{ borderTop: '1px solid var(--border)', background: 'rgba(250, 248, 245, 0.5)' }}>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'}
            </span>
            <span className="text-[12px] font-bold">
              Total: {formatCost(filteredTotal)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
