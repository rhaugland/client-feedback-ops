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
}

interface AlertConfig {
  id: string;
  projectId: string;
  projectName: string;
  name: string;
  scope: string;
  provider: string | null;
  threshold: number;
  enabled: boolean;
  lastTriggeredAt: string | null;
}

const typeLabels: Record<string, { label: string; color: string; bg: string }> = {
  ai_inference: { label: 'AI Inference', color: 'var(--tag-text)', bg: '#EDE9FE' },
  api: { label: '3rd Party API', color: '#0369A1', bg: '#E0F2FE' },
  hosting: { label: 'Hosting', color: 'var(--pill-blue-text)', bg: 'var(--pill-blue-bg)' },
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
  alerts: initialAlerts = [],
}: {
  entries: CostEntry[];
  summary: Summary;
  projects: Project[];
  alerts?: AlertConfig[];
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

  // Receipts state
  const [showReceipts, setShowReceipts] = useState(false);
  const [receiptProject, setReceiptProject] = useState(projects[0]?.id || '');
  const [receiptMonth, setReceiptMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  // Alert management state
  const [alerts, setAlerts] = useState<AlertConfig[]>(initialAlerts);
  const [showAlerts, setShowAlerts] = useState(false);
  const [addingAlert, setAddingAlert] = useState(false);
  const [alertName, setAlertName] = useState('');
  const [alertScope, setAlertScope] = useState<'provider' | 'project' | 'entry'>('provider');
  const [alertProvider, setAlertProvider] = useState('');
  const [alertThreshold, setAlertThreshold] = useState('');
  const [alertProject, setAlertProject] = useState(projects[0]?.id || '');
  const [savingAlert, setSavingAlert] = useState(false);

  async function createAlert() {
    if (!alertName.trim() || !alertThreshold.trim() || savingAlert) return;
    if (alertScope === 'provider' && !alertProvider.trim()) return;
    setSavingAlert(true);
    try {
      const res = await fetch('/api/v1/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: alertProject,
          name: alertName.trim(),
          scope: alertScope,
          provider: alertScope === 'provider' ? alertProvider.trim() : null,
          threshold: parseFloat(alertThreshold),
        }),
      });
      if (res.ok) {
        const created = await res.json();
        const project = projects.find((p) => p.id === alertProject);
        setAlerts((prev) => [{
          id: created.id,
          projectId: created.projectId,
          projectName: project?.name || '',
          name: created.name,
          scope: created.scope,
          provider: created.provider,
          threshold: created.threshold,
          enabled: created.enabled,
          lastTriggeredAt: null,
        }, ...prev]);
        setAlertName('');
        setAlertProvider('');
        setAlertThreshold('');
        setAddingAlert(false);
      }
    } finally {
      setSavingAlert(false);
    }
  }

  async function toggleAlert(id: string, enabled: boolean) {
    const res = await fetch('/api/v1/alerts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, enabled }),
    });
    if (res.ok) {
      setAlerts((prev) => prev.map((a) => a.id === id ? { ...a, enabled } : a));
    }
  }

  async function deleteAlert(id: string) {
    const res = await fetch('/api/v1/alerts', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    }
  }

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
                style={{ border: '1px solid var(--border)', background: 'var(--bg-card)' }}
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
                style={{ border: '1px solid var(--border)', background: 'var(--bg-card)' }}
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
                style={{ border: '1px solid var(--border)', background: 'var(--bg-card)', outline: 'none' }}
              />
            </div>
            <div>
              <label className="text-[11px] font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>Endpoint / Model</label>
              <input
                value={formEndpoint}
                onChange={(e) => setFormEndpoint(e.target.value)}
                placeholder="e.g. gpt-4o, /api/shorten"
                className="w-full text-sm rounded-lg px-3 py-2"
                style={{ border: '1px solid var(--border)', background: 'var(--bg-card)', outline: 'none' }}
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
                style={{ border: '1px solid var(--border)', background: 'var(--bg-card)', outline: 'none' }}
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
                  style={{ border: '1px solid var(--border)', background: 'var(--bg-card)', outline: 'none' }}
                />
                <input
                  value={formUnitLabel}
                  onChange={(e) => setFormUnitLabel(e.target.value)}
                  placeholder="tokens"
                  className="w-20 text-sm rounded-lg px-2 py-2"
                  style={{ border: '1px solid var(--border)', background: 'var(--bg-card)', outline: 'none' }}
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

      {/* Alerts */}
      <div className="mb-6">
        <button
          onClick={() => setShowAlerts(!showAlerts)}
          className="flex items-center gap-2 text-sm font-medium px-3 py-2 rounded-lg"
          style={{ background: showAlerts ? 'var(--pill-red-text)' : 'var(--card-bg, #FAF8F5)', border: '1px solid var(--border)', cursor: 'pointer', color: showAlerts ? '#fff' : 'var(--foreground)' }}
        >
          <span style={{ fontSize: '10px', transform: showAlerts ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.15s', display: 'inline-block' }}>&#9654;</span>
          Alerts ({alerts.length})
        </button>
        {showAlerts && (
          <div className="card mt-2 p-5" style={{ borderRadius: '12px' }}>
            {/* Existing alerts */}
            {alerts.length > 0 && (
              <div className="flex flex-col gap-2 mb-4">
                {alerts.map((a) => (
                  <div key={a.id} className="flex items-center gap-3 px-3 py-2.5 rounded-lg" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                    <button
                      onClick={() => toggleAlert(a.id, !a.enabled)}
                      className="flex-shrink-0 w-8 h-5 rounded-full transition-all"
                      style={{
                        background: a.enabled ? 'var(--accent)' : 'var(--border)',
                        border: 'none',
                        cursor: 'pointer',
                        position: 'relative',
                      }}
                    >
                      <span
                        className="block w-3.5 h-3.5 rounded-full bg-white absolute top-[3px] transition-all"
                        style={{ left: a.enabled ? '16px' : '3px' }}
                      />
                    </button>
                    <div className="flex-1 min-w-0">
                      <span className="text-[13px] font-medium">{a.name}</span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full" style={{ background: 'var(--pill-red-bg)', color: 'var(--pill-red-text)' }}>
                          {a.scope === 'provider' ? `Provider: ${a.provider}` : a.scope === 'project' ? 'Project total' : 'Per entry'}
                        </span>
                        <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          Threshold: ${a.threshold.toFixed(2)}
                        </span>
                        {a.lastTriggeredAt && (
                          <span className="text-[10px]" style={{ color: 'var(--pill-red-text)' }}>
                            Last triggered: {new Date(a.lastTriggeredAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{a.projectName}</span>
                    <button
                      onClick={() => deleteAlert(a.id)}
                      className="text-[11px] px-2 py-1 rounded"
                      style={{ background: 'none', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-muted)' }}
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Add alert form */}
            {addingAlert ? (
              <div className="p-4 rounded-lg" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                <h4 className="text-[13px] font-semibold mb-3">New Alert</h4>
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div>
                    <label className="text-[11px] font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>Name</label>
                    <input
                      value={alertName}
                      onChange={(e) => setAlertName(e.target.value)}
                      placeholder="e.g. OpenAI monthly limit"
                      className="w-full text-sm rounded-lg px-3 py-2"
                      style={{ border: '1px solid var(--border)', background: 'var(--bg-card)', outline: 'none' }}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>Project</label>
                    <select
                      value={alertProject}
                      onChange={(e) => setAlertProject(e.target.value)}
                      className="w-full text-sm rounded-lg px-3 py-2"
                      style={{ border: '1px solid var(--border)', background: 'var(--bg-card)' }}
                    >
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>Scope</label>
                    <select
                      value={alertScope}
                      onChange={(e) => setAlertScope(e.target.value as 'provider' | 'project' | 'entry')}
                      className="w-full text-sm rounded-lg px-3 py-2"
                      style={{ border: '1px solid var(--border)', background: 'var(--bg-card)' }}
                    >
                      <option value="provider">Per Provider (30-day rolling)</option>
                      <option value="project">Per Project (30-day rolling)</option>
                      <option value="entry">Per Entry (single spike)</option>
                    </select>
                  </div>
                  {alertScope === 'provider' && (
                    <div>
                      <label className="text-[11px] font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>Provider</label>
                      <select
                        value={alertProvider}
                        onChange={(e) => setAlertProvider(e.target.value)}
                        className="w-full text-sm rounded-lg px-3 py-2"
                        style={{ border: '1px solid var(--border)', background: 'var(--bg-card)' }}
                      >
                        <option value="">Select provider...</option>
                        {uniqueProviders.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="text-[11px] font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>Threshold (USD)</label>
                    <input
                      value={alertThreshold}
                      onChange={(e) => setAlertThreshold(e.target.value)}
                      placeholder="50.00"
                      type="number"
                      step="0.01"
                      className="w-full text-sm rounded-lg px-3 py-2"
                      style={{ border: '1px solid var(--border)', background: 'var(--bg-card)', outline: 'none' }}
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={createAlert}
                    disabled={savingAlert || !alertName.trim() || !alertThreshold.trim() || (alertScope === 'provider' && !alertProvider.trim())}
                    className="px-4 py-2 rounded-lg text-sm font-medium text-white"
                    style={{ background: 'var(--accent)', border: 'none', cursor: 'pointer', opacity: savingAlert ? 0.5 : 1 }}
                  >
                    {savingAlert ? 'Saving...' : 'Save Alert'}
                  </button>
                  <button
                    onClick={() => setAddingAlert(false)}
                    className="px-4 py-2 rounded-lg text-sm font-medium"
                    style={{ background: 'none', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-muted)' }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setAddingAlert(true)}
                className="text-[12px] font-medium px-3 py-2 rounded-lg"
                style={{ background: 'var(--accent)', color: '#fff', border: 'none', cursor: 'pointer' }}
              >
                + Add Alert
              </button>
            )}
          </div>
        )}
      </div>

      {/* Receipts */}
      <div className="mb-6">
        <button
          onClick={() => setShowReceipts(!showReceipts)}
          className="flex items-center gap-2 text-sm font-medium px-3 py-2 rounded-lg"
          style={{ background: showReceipts ? 'var(--tag-text)' : 'var(--card-bg, #FAF8F5)', border: '1px solid var(--border)', cursor: 'pointer', color: showReceipts ? '#fff' : 'var(--foreground)' }}
        >
          <span style={{ fontSize: '10px', transform: showReceipts ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.15s', display: 'inline-block' }}>&#9654;</span>
          Receipts
        </button>
        {showReceipts && (
          <ReceiptSection
            entries={entries}
            projects={projects}
            receiptProject={receiptProject}
            setReceiptProject={setReceiptProject}
            receiptMonth={receiptMonth}
            setReceiptMonth={setReceiptMonth}
          />
        )}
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
                        <div className="h-full rounded-full" style={{ width: `${Math.max(pct, 2)}%`, background: 'var(--tag-text)' }} />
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
          style={{ border: '1px solid var(--border)', background: 'var(--bg-card)' }}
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
          style={{ border: '1px solid var(--border)', background: 'var(--bg-card)' }}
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
          style={{ border: '1px solid var(--border)', background: 'var(--bg-card)' }}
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

const MARKUP = 0.15;

function ReceiptSection({
  entries,
  projects,
  receiptProject,
  setReceiptProject,
  receiptMonth,
  setReceiptMonth,
}: {
  entries: CostEntry[];
  projects: Project[];
  receiptProject: string;
  setReceiptProject: (v: string) => void;
  receiptMonth: string;
  setReceiptMonth: (v: string) => void;
}) {
  const [year, month] = receiptMonth.split('-').map(Number);
  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = new Date(year, month, 0, 23, 59, 59);
  const projectName = projects.find((p) => p.id === receiptProject)?.name || '';

  const monthLabel = monthStart.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const receiptEntries = entries.filter((e) => {
    if (e.projectId !== receiptProject) return false;
    const d = new Date(e.createdAt);
    return d >= monthStart && d <= monthEnd;
  });

  // Group by provider + type
  const grouped: Record<string, { provider: string; type: string; cost: number; count: number }> = {};
  for (const e of receiptEntries) {
    const key = `${e.provider}::${e.type}`;
    if (!grouped[key]) grouped[key] = { provider: e.provider, type: e.type, cost: 0, count: 0 };
    grouped[key].cost += e.cost;
    grouped[key].count += 1;
  }
  const lineItems = Object.values(grouped).sort((a, b) => b.cost - a.cost);

  const subtotal = receiptEntries.reduce((s, e) => s + e.cost, 0);
  const markup = subtotal * MARKUP;
  const total = subtotal + markup;

  // Available months from entries
  const availableMonths = [...new Set(entries.map((e) => {
    const d = new Date(e.createdAt);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }))].sort().reverse();
  if (!availableMonths.includes(receiptMonth)) {
    availableMonths.unshift(receiptMonth);
  }

  function downloadCSV() {
    const rows = [
      ['Receipt', '', '', ''],
      ['Client', projectName, '', ''],
      ['Period', monthLabel, '', ''],
      ['', '', '', ''],
      ['Provider', 'Type', 'Entries', 'Cost'],
      ...lineItems.map((li) => [
        li.provider,
        (typeLabels[li.type] || { label: li.type }).label,
        String(li.count),
        `$${li.cost.toFixed(4)}`,
      ]),
      ['', '', '', ''],
      ['', '', 'Subtotal', `$${subtotal.toFixed(2)}`],
      ['', '', 'Markup (15%)', `$${markup.toFixed(2)}`],
      ['', '', 'Total Due', `$${total.toFixed(2)}`],
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receipt-${projectName.replace(/\s+/g, '-').toLowerCase()}-${receiptMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function printPDF() {
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`<!DOCTYPE html>
<html><head><title>Receipt - ${projectName} - ${monthLabel}</title>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'DM Sans', system-ui, sans-serif; color: #2D2A26; padding: 48px; max-width: 640px; margin: 0 auto; }
  .header { text-align: center; margin-bottom: 32px; padding-bottom: 16px; border-bottom: 2px solid #EDE9E4; }
  .header h1 { font-size: 24px; font-weight: 700; margin-bottom: 4px; }
  .header p { font-size: 13px; color: #8A8580; }
  .meta { display: flex; justify-content: space-between; margin-bottom: 24px; font-size: 13px; }
  .meta-label { color: #8A8580; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
  th { text-align: left; font-size: 11px; font-weight: 600; color: #8A8580; text-transform: uppercase; letter-spacing: 0.5px; padding: 8px 12px; border-bottom: 2px solid #EDE9E4; }
  th:last-child { text-align: right; }
  td { font-size: 13px; padding: 10px 12px; border-bottom: 1px solid #F0EDE8; }
  td:last-child { text-align: right; font-weight: 600; }
  .totals { border-top: 2px solid #EDE9E4; padding-top: 12px; }
  .total-row { display: flex; justify-content: space-between; padding: 6px 12px; font-size: 13px; }
  .total-row.final { font-size: 16px; font-weight: 700; background: #F3F0FA; border-radius: 8px; padding: 12px; margin-top: 8px; color: #7C3AED; }
  .footer { text-align: center; margin-top: 40px; font-size: 11px; color: #B0ACA7; }
  @media print { body { padding: 24px; } }
</style></head><body>
<div class="header">
  <h1>Receipt</h1>
  <p>Two Cents Cost Report</p>
</div>
<div class="meta">
  <div><div class="meta-label">Client</div><div style="font-weight:600">${projectName}</div></div>
  <div style="text-align:center"><div class="meta-label">Period</div><div style="font-weight:600">${monthLabel}</div></div>
  <div style="text-align:right"><div class="meta-label">Generated</div><div style="font-weight:600">${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div></div>
</div>
<table>
  <thead><tr><th>Provider</th><th>Type</th><th>Entries</th><th>Cost</th></tr></thead>
  <tbody>
    ${lineItems.map((li) => `<tr><td>${li.provider}</td><td>${(typeLabels[li.type] || { label: li.type }).label}</td><td>${li.count}</td><td>$${li.cost.toFixed(4)}</td></tr>`).join('')}
    ${lineItems.length === 0 ? '<tr><td colspan="4" style="text-align:center;color:#8A8580;padding:24px">No entries this period</td></tr>' : ''}
  </tbody>
</table>
<div class="totals">
  <div class="total-row"><span>Subtotal</span><span>$${subtotal.toFixed(2)}</span></div>
  <div class="total-row"><span>Markup (15%)</span><span>$${markup.toFixed(2)}</span></div>
  <div class="total-row final"><span>Total Due</span><span>$${total.toFixed(2)}</span></div>
</div>
<div class="footer">Generated by Two Cents</div>
</body></html>`);
    win.document.close();
    setTimeout(() => win.print(), 300);
  }

  return (
    <div className="card mt-2 p-5" style={{ borderRadius: '12px' }}>
      {/* Controls */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <div>
          <label className="text-[11px] font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>Client</label>
          <select
            value={receiptProject}
            onChange={(e) => setReceiptProject(e.target.value)}
            className="text-[12px] rounded-lg px-2.5 py-1.5"
            style={{ border: '1px solid var(--border)', background: 'var(--bg-card)' }}
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-[11px] font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>Month</label>
          <select
            value={receiptMonth}
            onChange={(e) => setReceiptMonth(e.target.value)}
            className="text-[12px] rounded-lg px-2.5 py-1.5"
            style={{ border: '1px solid var(--border)', background: 'var(--bg-card)' }}
          >
            {availableMonths.map((m) => {
              const [y, mo] = m.split('-').map(Number);
              const label = new Date(y, mo - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
              return <option key={m} value={m}>{label}</option>;
            })}
          </select>
        </div>
        <div className="ml-auto flex gap-2" style={{ alignSelf: 'flex-end' }}>
          <button
            onClick={printPDF}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium"
            style={{ background: 'var(--tag-text)', color: '#fff', border: 'none', cursor: 'pointer' }}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M3 1h6v3H3zM1 4h10v5H9v2H3v-2H1z" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" fill="none" />
            </svg>
            Share PDF
          </button>
          <button
            onClick={downloadCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium"
            style={{ background: 'var(--card-bg, #FAF8F5)', color: 'var(--foreground)', border: '1px solid var(--border)', cursor: 'pointer' }}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M6 1v7M3 6l3 3 3-3M2 10h8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Download CSV
          </button>
        </div>
      </div>

      {/* Receipt preview */}
      <div className="rounded-lg p-5" style={{ background: '#fff', border: '1px solid var(--border)' }}>
        {/* Receipt header */}
        <div className="text-center mb-4 pb-3" style={{ borderBottom: '2px dashed var(--border)' }}>
          <h3 className="text-lg font-bold" style={{ fontFamily: 'var(--font-heading)' }}>Receipt</h3>
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Two Cents Cost Report</p>
        </div>

        <div className="flex justify-between mb-4">
          <div>
            <p className="text-[10px] uppercase tracking-wider font-medium" style={{ color: 'var(--text-muted)' }}>Client</p>
            <p className="text-[13px] font-semibold">{projectName}</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] uppercase tracking-wider font-medium" style={{ color: 'var(--text-muted)' }}>Period</p>
            <p className="text-[13px] font-semibold">{monthLabel}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wider font-medium" style={{ color: 'var(--text-muted)' }}>Generated</p>
            <p className="text-[13px] font-semibold">{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
          </div>
        </div>

        {/* Line items */}
        <table className="w-full text-left mb-3" style={{ borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--border)' }}>
              <th className="text-[10px] uppercase tracking-wider font-semibold px-2 py-2" style={{ color: 'var(--text-muted)' }}>Provider</th>
              <th className="text-[10px] uppercase tracking-wider font-semibold px-2 py-2" style={{ color: 'var(--text-muted)' }}>Type</th>
              <th className="text-[10px] uppercase tracking-wider font-semibold px-2 py-2 text-center" style={{ color: 'var(--text-muted)' }}>Entries</th>
              <th className="text-[10px] uppercase tracking-wider font-semibold px-2 py-2 text-right" style={{ color: 'var(--text-muted)' }}>Cost</th>
            </tr>
          </thead>
          <tbody>
            {lineItems.length === 0 ? (
              <tr>
                <td colSpan={4} className="text-center py-8 text-[12px]" style={{ color: 'var(--text-muted)' }}>
                  No entries this period
                </td>
              </tr>
            ) : (
              lineItems.map((li, i) => {
                const t = typeLabels[li.type] || { label: li.type, color: '#666', bg: '#f0f0f0' };
                return (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td className="text-[12px] font-medium px-2 py-2.5">{li.provider}</td>
                    <td className="px-2 py-2.5">
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full" style={{ background: t.bg, color: t.color }}>
                        {t.label}
                      </span>
                    </td>
                    <td className="text-[12px] px-2 py-2.5 text-center" style={{ color: 'var(--text-muted)' }}>{li.count}</td>
                    <td className="text-[12px] font-semibold px-2 py-2.5 text-right">{formatCost(li.cost)}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {/* Totals */}
        <div className="pt-3" style={{ borderTop: '2px dashed var(--border)' }}>
          <div className="flex justify-between px-2 py-1.5">
            <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>Subtotal</span>
            <span className="text-[12px] font-medium">${subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between px-2 py-1.5">
            <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>Markup (15%)</span>
            <span className="text-[12px] font-medium">${markup.toFixed(2)}</span>
          </div>
          <div className="flex justify-between px-3 py-2.5 mt-1.5 rounded-lg" style={{ background: '#F3F0FA' }}>
            <span className="text-[14px] font-bold" style={{ color: 'var(--tag-text)' }}>Total Due</span>
            <span className="text-[14px] font-bold" style={{ color: 'var(--tag-text)' }}>${total.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
