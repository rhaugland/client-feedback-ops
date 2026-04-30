'use client';

import { useState } from 'react';

interface WidgetColors {
  accent: string;
  bg: string;
  text: string;
}

interface WidgetProject {
  name: string;
  apiKeyPublic: string;
  apiKeySecret: string;
  widgetShape: string;
  widgetColors: WidgetColors;
}

const shapes = [
  { value: 'pill', label: 'Pill', desc: 'Elongated rounded button' },
  { value: 'coin', label: 'Coin', desc: 'Circle with "2C"' },
  { value: 'square', label: 'Square', desc: 'Rounded square icon' },
] as const;

type Shape = (typeof shapes)[number]['value'];

function ShapePreview({ shape, colors }: { shape: Shape; colors: WidgetColors }) {
  const base: React.CSSProperties = {
    background: colors.accent,
    color: '#fff',
    border: 'none',
    cursor: 'pointer',
    fontWeight: 600,
    fontFamily: 'system-ui, sans-serif',
    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  };

  if (shape === 'pill') {
    return (
      <div style={{ ...base, padding: '8px 16px', borderRadius: 20, fontSize: 13, letterSpacing: 0.2 }}>
        Two Cents
      </div>
    );
  }
  if (shape === 'coin') {
    return (
      <div style={{ ...base, width: 48, height: 48, borderRadius: '50%', fontSize: 14, letterSpacing: -0.5 }}>
        2C
      </div>
    );
  }
  // square
  return (
    <div style={{ ...base, width: 48, height: 48, borderRadius: 10, fontSize: 14, letterSpacing: -0.5 }}>
      2C
    </div>
  );
}

function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-3">
      <label className="text-xs font-medium w-20" style={{ color: 'var(--text-muted)' }}>{label}</label>
      <div className="relative flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-8 h-8 rounded cursor-pointer border-0 p-0"
          style={{ background: 'none' }}
        />
        <input
          type="text"
          value={value}
          onChange={(e) => {
            const v = e.target.value;
            if (/^#[0-9a-fA-F]{0,6}$/.test(v)) onChange(v);
          }}
          className="text-xs font-mono px-2 py-1.5 rounded"
          style={{ background: 'var(--bg)', border: '1px solid var(--border)', width: 80 }}
        />
      </div>
    </div>
  );
}

export function WidgetContent({ project, appUrl }: { project: WidgetProject; appUrl: string }) {
  const [shape, setShape] = useState<Shape>(project.widgetShape as Shape);
  const [colors, setColors] = useState<WidgetColors>(project.widgetColors);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const hasChanges = shape !== project.widgetShape
    || colors.accent !== project.widgetColors.accent
    || colors.bg !== project.widgetColors.bg
    || colors.text !== project.widgetColors.text;

  async function save() {
    setSaving(true);
    setSaved(false);
    try {
      await fetch('/api/v1/projects/widget', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ widgetShape: shape, widgetColors: colors }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  const themeSnippet = `theme: {
      accentColor: "${colors.accent}",
      backgroundColor: "${colors.bg}",
      textColor: "${colors.text}",
      radius: "${shape === 'coin' ? '50%' : shape === 'square' ? '10px' : '20px'}"
    },
    triggerShape: "${shape}"`;

  return (
    <>
      {/* Shape & Color Customizer */}
      <section className="mb-10">
        <h2 className="text-lg font-semibold mb-4" style={{ fontFamily: 'var(--font-heading)' }}>
          Customize Widget
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Shape selector */}
          <div className="card p-5">
            <h3 className="text-sm font-semibold mb-3">Trigger Shape</h3>
            <div className="flex flex-col gap-2">
              {shapes.map((s) => (
                <button
                  key={s.value}
                  onClick={() => setShape(s.value)}
                  className="flex items-center gap-4 p-3 rounded-lg text-left transition-all"
                  style={{
                    border: `2px solid ${shape === s.value ? colors.accent : 'var(--border)'}`,
                    background: shape === s.value ? colors.accent + '08' : 'transparent',
                  }}
                >
                  <ShapePreview shape={s.value} colors={colors} />
                  <div>
                    <div className="text-sm font-medium">{s.label}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{s.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Color pickers */}
          <div className="card p-5">
            <h3 className="text-sm font-semibold mb-3">Widget Colors</h3>
            <div className="flex flex-col gap-4">
              <ColorInput
                label="Accent"
                value={colors.accent}
                onChange={(v) => setColors({ ...colors, accent: v })}
              />
              <ColorInput
                label="Background"
                value={colors.bg}
                onChange={(v) => setColors({ ...colors, bg: v })}
              />
              <ColorInput
                label="Text"
                value={colors.text}
                onChange={(v) => setColors({ ...colors, text: v })}
              />

              {/* Mini preview */}
              <div className="mt-2">
                <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-muted)' }}>Preview</p>
                <div
                  className="rounded-lg p-4 flex items-end justify-end"
                  style={{ background: '#f8f8f6', minHeight: 100, position: 'relative' }}
                >
                  <ShapePreview shape={shape} colors={colors} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Save button */}
        {hasChanges && (
          <div className="mt-4 flex items-center gap-3">
            <button
              onClick={save}
              disabled={saving}
              className="px-5 py-2 rounded-lg text-sm font-medium text-white transition-opacity"
              style={{ background: 'var(--accent)', opacity: saving ? 0.6 : 1 }}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            {saved && (
              <span className="text-xs font-medium" style={{ color: '#1A7F6D' }}>Saved!</span>
            )}
          </div>
        )}
      </section>

      {/* Live Preview */}
      <section className="mb-10">
        <h2 className="text-lg font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Live Preview
        </h2>
        <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
          This is exactly what your users see. Click the trigger to walk through the feedback flow.
        </p>
        <div className="card overflow-hidden" style={{ borderRadius: 'var(--radius-card)' }}>
          <iframe
            key={`${shape}-${colors.accent}-${colors.bg}-${colors.text}`}
            src={`/dashboard/settings/preview?shape=${shape}&accent=${encodeURIComponent(colors.accent)}&bg=${encodeURIComponent(colors.bg)}&text=${encodeURIComponent(colors.text)}`}
            className="w-full border-0"
            style={{ height: 480, background: '#f8f8f6' }}
            title="Widget preview"
          />
        </div>
        <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
          Feedback submitted here goes to your <strong>{project.name}</strong> project — it&apos;s real data, not a simulation.
        </p>
      </section>

      {/* Setup Guide */}
      <section className="mb-10">
        <h2 className="text-lg font-semibold mb-6" style={{ fontFamily: 'var(--font-heading)' }}>
          Setup Guide
        </h2>
        <div className="flex flex-col gap-6">
          <div className="flex gap-4">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5"
              style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
            >
              1
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold mb-2">Quick install (script tag)</h3>
              <p className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>
                Add this before your closing <code style={{ background: 'var(--bg)', padding: '1px 5px', borderRadius: 4, fontSize: '0.8rem' }}>&lt;/body&gt;</code> tag.
              </p>
              <code className="code-block">
{`<script
  src="${appUrl}/v1/widget.js"
  data-key="${project.apiKeyPublic}"
></script>`}
              </code>
            </div>
          </div>

          <div className="flex gap-4">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5"
              style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
            >
              2
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold mb-2">Custom init (with your settings)</h3>
              <p className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>
                This snippet reflects your current shape and color choices:
              </p>
              <code className="code-block">
{`<script src="${appUrl}/v1/widget.js"></script>
<script>
  TwoCents.init({
    key: "${project.apiKeyPublic}",
    apiUrl: "${appUrl}",
    ${themeSnippet}
  });
</script>`}
              </code>
            </div>
          </div>
        </div>
      </section>

      {/* API Keys */}
      <section className="mb-10">
        <h2 className="text-lg font-semibold mb-4" style={{ fontFamily: 'var(--font-heading)' }}>
          Your Keys
        </h2>
        <div className="card p-5 flex flex-col gap-4">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Public Key
            </label>
            <div className="px-3.5 py-2.5 rounded-lg font-mono text-sm select-all" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
              {project.apiKeyPublic}
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Secret Key
            </label>
            <div className="px-3.5 py-2.5 rounded-lg font-mono text-sm select-all" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
              {project.apiKeySecret}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
