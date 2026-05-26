'use client';

import { useState } from 'react';

interface Stage {
  id: string;
  order: number;
  type: string;
  question: string;
  options: string[];
  triggerDay: number;
}

interface Response {
  id: string;
  sessionId: string;
  stageQuestion: string;
  stageType: string;
  answer: any;
  createdAt: string;
}

interface Stats {
  uniqueSessions: number;
  stageCompletionMap: Record<string, number>;
  avgRating: number;
  totalResponses: number;
  totalCompleted: number;
}

const stageTypes = [
  { value: 'goal', label: 'Multi-choice', desc: 'User picks from options' },
  { value: 'checkin', label: 'Check-in', desc: 'Options or open text' },
  { value: 'rating', label: 'Rating', desc: 'Emoji rating + optional comment' },
] as const;

interface EditStage {
  type: string;
  question: string;
  options: string[];
  triggerDay: number;
}

export function OnboardingContent({ stages, responses, stats }: { stages: Stage[]; responses: Response[]; stats: Stats }) {
  const [editStages, setEditStages] = useState<EditStage[]>(
    stages.length > 0
      ? stages.map((s) => ({ type: s.type, question: s.question, options: s.options, triggerDay: s.triggerDay }))
      : [
          { type: 'goal', question: "What's your main goal?", options: ['Explore features', 'Set up my project', 'Evaluate for my team', 'Something else'], triggerDay: 0 },
          { type: 'checkin', question: "How's setup going so far?", options: ['Smooth sailing', 'Hit a snag', 'Pretty confused', 'Haven\'t started yet'], triggerDay: 1 },
          { type: 'rating', question: 'How would you rate your onboarding experience?', options: [], triggerDay: 3 },
        ],
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function addStage() {
    setEditStages([...editStages, { type: 'checkin', question: '', options: [], triggerDay: 0 }]);
  }

  function removeStage(idx: number) {
    setEditStages(editStages.filter((_, i) => i !== idx));
  }

  function updateStage(idx: number, patch: Partial<EditStage>) {
    setEditStages(editStages.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  }

  function addOption(idx: number) {
    const stage = editStages[idx];
    updateStage(idx, { options: [...stage.options, ''] });
  }

  function updateOption(stageIdx: number, optIdx: number, value: string) {
    const stage = editStages[stageIdx];
    const newOpts = stage.options.map((o, i) => (i === optIdx ? value : o));
    updateStage(stageIdx, { options: newOpts });
  }

  function removeOption(stageIdx: number, optIdx: number) {
    const stage = editStages[stageIdx];
    updateStage(stageIdx, { options: stage.options.filter((_, i) => i !== optIdx) });
  }

  async function saveStages() {
    setSaving(true);
    setSaved(false);
    try {
      await fetch('/api/v1/onboarding', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stages: editStages }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  const sentimentEmojis = ['', '\u{1F624}', '\u{1F615}', '\u{1F610}', '\u{1F642}', '\u{1F60D}'];
  const completionRate = stats.uniqueSessions > 0
    ? Math.round((stats.totalCompleted / stats.uniqueSessions) * 100)
    : 0;

  return (
    <>
      {/* Analytics cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="card p-5">
          <p className="text-xs font-medium uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Users Started</p>
          <p className="text-2xl font-bold" style={{ fontFamily: 'var(--font-heading)' }}>{stats.uniqueSessions}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-medium uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Completed</p>
          <p className="text-2xl font-bold" style={{ fontFamily: 'var(--font-heading)' }}>
            {stats.totalCompleted}
            {stats.uniqueSessions > 0 && (
              <span className="text-sm font-normal ml-2" style={{ color: 'var(--text-muted)' }}>
                ({completionRate}%)
              </span>
            )}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-medium uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Avg Rating</p>
          <p className="text-2xl font-bold" style={{ fontFamily: 'var(--font-heading)' }}>
            {stats.avgRating > 0 ? (
              <>
                <span className="mr-2">{sentimentEmojis[Math.round(stats.avgRating)] || ''}</span>
                {stats.avgRating} / 5
              </>
            ) : (
              <span style={{ color: 'var(--text-muted)' }}>—</span>
            )}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-medium uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Total Responses</p>
          <p className="text-2xl font-bold" style={{ fontFamily: 'var(--font-heading)' }}>{stats.totalResponses}</p>
        </div>
      </div>

      {/* Funnel visualization */}
      {stages.length > 0 && stats.uniqueSessions > 0 && (
        <div className="card p-5 mb-8">
          <h3 className="text-sm font-semibold mb-4">Completion Funnel</h3>
          <div className="flex flex-col gap-2">
            {stages.map((stage) => {
              const count = stats.stageCompletionMap[stage.id] || 0;
              const pct = Math.round((count / stats.uniqueSessions) * 100);
              return (
                <div key={stage.id} className="flex items-center gap-3">
                  <div className="text-xs font-medium w-40 truncate" style={{ color: 'var(--text-muted)' }}>
                    {stage.question}
                  </div>
                  <div className="flex-1 h-6 rounded-full overflow-hidden" style={{ background: 'var(--bg)' }}>
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${Math.max(pct, 2)}%`, background: 'var(--accent)' }}
                    />
                  </div>
                  <div className="text-xs font-medium w-16 text-right" style={{ color: 'var(--text-muted)' }}>
                    {count} ({pct}%)
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Stage editor */}
      <div className="card p-5 mb-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold">Onboarding Stages</h3>
          <button
            onClick={addStage}
            className="text-xs font-medium px-3 py-1.5 rounded-lg"
            style={{ background: 'var(--accent-light)', color: 'var(--accent)', border: 'none', cursor: 'pointer' }}
          >
            + Add Stage
          </button>
        </div>

        <div className="flex flex-col gap-4">
          {editStages.map((stage, idx) => (
            <div key={idx} className="p-4 rounded-lg" style={{ border: '1px solid var(--border)', background: 'var(--bg)' }}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
                  Stage {idx + 1}
                </span>
                <button
                  onClick={() => removeStage(idx)}
                  className="text-xs"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--pill-red-text)' }}
                >
                  Remove
                </button>
              </div>

              {/* Type selector */}
              <div className="flex gap-2 mb-3">
                {stageTypes.map((t) => (
                  <button
                    key={t.value}
                    onClick={() => updateStage(idx, { type: t.value })}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg transition-all"
                    style={{
                      border: `1.5px solid ${stage.type === t.value ? 'var(--accent)' : 'var(--border)'}`,
                      background: stage.type === t.value ? 'var(--accent-light)' : 'transparent',
                      color: stage.type === t.value ? 'var(--accent)' : 'var(--text-muted)',
                      cursor: 'pointer',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Question */}
              <input
                type="text"
                value={stage.question}
                onChange={(e) => updateStage(idx, { question: e.target.value })}
                placeholder="Enter your question..."
                className="w-full text-sm px-3 py-2 rounded-lg mb-3"
                style={{ border: '1px solid var(--border)', background: '#fff', outline: 'none' }}
              />

              {/* Trigger day */}
              <div className="flex items-center gap-2 mb-3">
                <label className="text-xs" style={{ color: 'var(--text-muted)' }}>Show after day</label>
                <input
                  type="number"
                  min={0}
                  value={stage.triggerDay}
                  onChange={(e) => updateStage(idx, { triggerDay: parseInt(e.target.value) || 0 })}
                  className="text-sm px-2 py-1 rounded w-16"
                  style={{ border: '1px solid var(--border)', background: '#fff', outline: 'none' }}
                />
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {stage.triggerDay === 0 ? '(first visit)' : `(day ${stage.triggerDay}+)`}
                </span>
              </div>

              {/* Options (for goal/checkin) */}
              {(stage.type === 'goal' || stage.type === 'checkin') && (
                <div>
                  <label className="text-xs font-medium mb-2 block" style={{ color: 'var(--text-muted)' }}>
                    Options {stage.type === 'checkin' && '(leave empty for open text)'}
                  </label>
                  <div className="flex flex-col gap-1.5">
                    {stage.options.map((opt, optIdx) => (
                      <div key={optIdx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => updateOption(idx, optIdx, e.target.value)}
                          placeholder={`Option ${optIdx + 1}`}
                          className="flex-1 text-sm px-3 py-1.5 rounded"
                          style={{ border: '1px solid var(--border)', background: '#fff', outline: 'none' }}
                        />
                        <button
                          onClick={() => removeOption(idx, optIdx)}
                          className="text-xs px-2 py-1"
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--pill-red-text)' }}
                        >
                          x
                        </button>
                      </div>
                    ))}
                    <button
                      onClick={() => addOption(idx)}
                      className="text-xs font-medium self-start"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent)' }}
                    >
                      + Add option
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Save */}
        <div className="mt-4 flex items-center gap-3">
          <button
            onClick={saveStages}
            disabled={saving}
            className="px-5 py-2 rounded-lg text-sm font-medium text-white transition-opacity"
            style={{ background: 'var(--accent)', opacity: saving ? 0.6 : 1, border: 'none', cursor: 'pointer' }}
          >
            {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Stages'}
          </button>
          {saved && (
            <span className="text-xs font-medium" style={{ color: '#1A7F6D' }}>
              Stages saved. Enable onboarding in the Widget tab to activate.
            </span>
          )}
        </div>
      </div>

      {/* Recent responses */}
      {responses.length > 0 && (
        <div className="card p-5">
          <h3 className="text-sm font-semibold mb-4">Recent Responses</h3>
          <div className="flex flex-col gap-2">
            {responses.map((r) => (
              <div
                key={r.id}
                className="flex items-start gap-3 p-3 rounded-lg"
                style={{ background: 'var(--bg)' }}
              >
                <div
                  className="text-xs font-mono px-2 py-0.5 rounded flex-shrink-0"
                  style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
                >
                  {r.sessionId}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium mb-0.5" style={{ color: 'var(--text-muted)' }}>
                    {r.stageQuestion}
                  </p>
                  <p className="text-sm">
                    {r.stageType === 'rating' ? (
                      <>
                        {sentimentEmojis[(r.answer as any)?.rating] || ''} {(r.answer as any)?.rating}/5
                        {(r.answer as any)?.comment && (
                          <span style={{ color: 'var(--text-muted)' }}> — {(r.answer as any).comment}</span>
                        )}
                      </>
                    ) : (
                      (r.answer as any)?.selected || (r.answer as any)?.text || JSON.stringify(r.answer)
                    )}
                  </p>
                </div>
                <div className="text-xs flex-shrink-0" style={{ color: 'var(--text-muted)' }}>
                  {new Date(r.createdAt).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
