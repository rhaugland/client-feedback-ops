'use client';

import { useState, useRef, useCallback } from 'react';

interface WidgetColors {
  accent: string;
  bg: string;
  text: string;
}

interface WidgetModes {
  feedback: boolean;
  support: boolean;
  fanmail: boolean;
  client: boolean;
}

interface WidgetProject {
  name: string;
  apiKeyPublic: string;
  apiKeySecret: string;
  widgetShape: string;
  widgetColors: WidgetColors;
  widgetModes: WidgetModes;
}

const shapes = [
  { value: 'pill', label: 'Pill', desc: 'Elongated rounded button' },
  { value: 'coin', label: 'Coin', desc: 'Circle with "2C"' },
  { value: 'square', label: 'Square', desc: 'Rounded square icon' },
] as const;

type Shape = (typeof shapes)[number]['value'];

// ── Helpers ──────────────────────────────────────────────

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
    return <div style={{ ...base, padding: '8px 16px', borderRadius: 20, fontSize: 13, letterSpacing: 0.2 }}>Feedback</div>;
  }
  if (shape === 'coin') {
    return <div style={{ ...base, width: 48, height: 48, borderRadius: '50%', fontSize: 14, letterSpacing: -0.5 }}>2C</div>;
  }
  return <div style={{ ...base, width: 48, height: 48, borderRadius: 10, fontSize: 14, letterSpacing: -0.5 }}>2C</div>;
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

function CopyBlock({ code, label }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  function copy() {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div>
      {label && (
        <div
          className="text-xs font-medium px-3 py-1 rounded-t-lg"
          style={{ background: '#1e1e1e', color: '#999', borderBottom: '1px solid #333' }}
        >
          {label}
        </div>
      )}
      <pre
        className="text-sm font-mono leading-relaxed overflow-x-auto"
        style={{
          background: '#1e1e1e',
          color: '#d4d4d4',
          padding: '16px',
          borderRadius: label ? '0 0 0 0' : '8px 8px 0 0',
          margin: 0,
        }}
      >{code}</pre>
      <button
        onClick={copy}
        className="w-full flex items-center justify-center gap-2 text-xs font-medium py-2 transition-all"
        style={{
          background: copied ? '#1A7F6D' : '#2d2d2d',
          color: copied ? '#fff' : '#999',
          border: 'none',
          borderRadius: '0 0 8px 8px',
          cursor: 'pointer',
          borderTop: '1px solid #333',
        }}
      >
        {copied ? (
          <>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 6.5L4.5 8.5L9.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            Copied to clipboard
          </>
        ) : (
          <>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><rect x="4" y="4" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.2"/><path d="M8 4V2.5A1.5 1.5 0 006.5 1H2.5A1.5 1.5 0 001 2.5v4A1.5 1.5 0 002.5 8H4" stroke="currentColor" strokeWidth="1.2"/></svg>
            Click to copy
          </>
        )}
      </button>
    </div>
  );
}

function Toggle({ checked, onChange, label, desc }: { checked: boolean; onChange: (v: boolean) => void; label: string; desc: string }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className="flex items-center gap-3 p-3 rounded-lg text-left w-full transition-all"
      style={{
        border: `2px solid ${checked ? 'var(--accent)' : 'var(--border)'}`,
        background: checked ? 'var(--accent-light)' : 'transparent',
        cursor: 'pointer',
      }}
    >
      <div
        className="flex-shrink-0 rounded-full transition-all"
        style={{
          width: 36,
          height: 20,
          padding: 2,
          background: checked ? 'var(--accent)' : '#ccc',
        }}
      >
        <div
          className="rounded-full transition-all"
          style={{
            width: 16,
            height: 16,
            background: '#fff',
            transform: checked ? 'translateX(16px)' : 'translateX(0)',
            transition: 'transform 0.15s',
          }}
        />
      </div>
      <div>
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{desc}</div>
      </div>
    </button>
  );
}

function extractColorsFromImage(img: HTMLImageElement): { accent: string; bg: string; text: string } {
  const canvas = document.createElement('canvas');
  const size = 64;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size).data;

  // Collect non-transparent, non-white, non-black pixels
  const colorBuckets: Record<string, { r: number; g: number; b: number; count: number }> = {};
  let bgR = 0, bgG = 0, bgB = 0, bgCount = 0;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
    if (a < 128) continue; // skip transparent

    const brightness = (r * 299 + g * 587 + b * 114) / 1000;

    // Very light pixels → background candidates
    if (brightness > 220) {
      bgR += r; bgG += g; bgB += b; bgCount++;
      continue;
    }

    // Very dark pixels → skip for accent (but count for text)
    if (brightness < 30) continue;

    // Quantize to 32-step buckets for grouping similar colors
    const qr = Math.round(r / 32) * 32;
    const qg = Math.round(g / 32) * 32;
    const qb = Math.round(b / 32) * 32;
    const key = `${qr},${qg},${qb}`;

    if (!colorBuckets[key]) colorBuckets[key] = { r: 0, g: 0, b: 0, count: 0 };
    colorBuckets[key].r += r;
    colorBuckets[key].g += g;
    colorBuckets[key].b += b;
    colorBuckets[key].count++;
  }

  // Find dominant color (most frequent bucket)
  const sorted = Object.values(colorBuckets).sort((a, b) => b.count - a.count);
  const dominant = sorted[0];

  const accent = dominant
    ? `#${[dominant.r / dominant.count, dominant.g / dominant.count, dominant.b / dominant.count]
        .map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`
    : 'var(--tag-text)';

  const bg = bgCount > 10
    ? `#${[bgR / bgCount, bgG / bgCount, bgB / bgCount]
        .map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`
    : '#ffffff';

  // Determine text color based on bg brightness
  const bgBrightness = bgCount > 0
    ? ((bgR / bgCount) * 299 + (bgG / bgCount) * 587 + (bgB / bgCount) * 114) / 1000
    : 255;
  const text = bgBrightness > 128 ? '#1a1a1a' : '#ffffff';

  return { accent, bg, text };
}

function LogoDropZone({
  onExtract,
  logoPreview,
  setLogoPreview,
}: {
  onExtract: (colors: { accent: string; bg: string; text: string }, logoDataUrl: string) => void;
  logoPreview: string | null;
  setLogoPreview: (v: string | null) => void;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;
    if (file.size > 2 * 1024 * 1024) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setLogoPreview(dataUrl);

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const colors = extractColorsFromImage(img);
        onExtract(colors, dataUrl);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }, [onExtract, setLogoPreview]);

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer.files[0];
        if (file) processFile(file);
      }}
      onClick={() => inputRef.current?.click()}
      className="rounded-lg cursor-pointer transition-all text-center"
      style={{
        border: `2px dashed ${dragging ? 'var(--tag-text)' : 'var(--border)'}`,
        background: dragging ? '#F5F3FF' : logoPreview ? 'var(--bg)' : 'transparent',
        padding: logoPreview ? 12 : 20,
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) processFile(file);
        }}
      />
      {logoPreview ? (
        <div className="flex items-center gap-3">
          <img
            src={logoPreview}
            alt="Logo"
            style={{ height: 36, maxWidth: 120, objectFit: 'contain', borderRadius: 4 }}
          />
          <div className="flex-1 text-left">
            <p className="text-[11px] font-medium" style={{ color: 'var(--text)' }}>Logo uploaded</p>
            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Colors extracted. Drop a new logo to replace.</p>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setLogoPreview(null);
            }}
            className="text-[10px] px-2 py-1 rounded"
            style={{ background: 'none', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-muted)' }}
          >
            Remove
          </button>
        </div>
      ) : (
        <>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" style={{ margin: '0 auto 6px', opacity: 0.4 }}>
            <rect x="3" y="3" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="8.5" cy="8.5" r="2" stroke="currentColor" strokeWidth="1.5" />
            <path d="M3 16l5-5 4 4 3-3 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <p className="text-[12px] font-medium" style={{ color: 'var(--text-muted)' }}>
            Drop your logo here
          </p>
          <p className="text-[10px]" style={{ color: 'var(--text-muted)', opacity: 0.7 }}>
            We'll extract your brand colors automatically
          </p>
        </>
      )}
    </div>
  );
}

type Framework = 'html' | 'react' | 'nextjs';

function FrameworkTabs({ active, onChange }: { active: Framework; onChange: (f: Framework) => void }) {
  const tabs: { key: Framework; label: string }[] = [
    { key: 'html', label: 'HTML' },
    { key: 'react', label: 'React' },
    { key: 'nextjs', label: 'Next.js' },
  ];
  return (
    <div className="flex gap-0" style={{ borderBottom: '1px solid var(--border)' }}>
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className="px-4 py-2 text-sm font-medium transition-colors"
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: active === t.key ? 'var(--accent)' : 'var(--text-muted)',
            borderBottom: active === t.key ? '2px solid var(--accent)' : '2px solid transparent',
            marginBottom: -1,
          }}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

// ── Main Component ───────────────────────────────────────

export function WidgetContent({ project, appUrl }: { project: WidgetProject; appUrl: string }) {
  const [shape, setShape] = useState<Shape>(project.widgetShape as Shape);
  const [colors, setColors] = useState<WidgetColors>(project.widgetColors);
  const [modes, setModes] = useState<WidgetModes>(project.widgetModes);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [framework, setFramework] = useState<Framework>('html');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<'success' | 'waiting' | null>(null);
  const [selectedGuide, setSelectedGuide] = useState<string | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const hasChanges = shape !== project.widgetShape
    || colors.accent !== project.widgetColors.accent
    || colors.bg !== project.widgetColors.bg
    || colors.text !== project.widgetColors.text
    || modes.feedback !== project.widgetModes.feedback
    || modes.support !== project.widgetModes.support
    || modes.fanmail !== (project.widgetModes as any).fanmail
    || modes.client !== project.widgetModes.client;

  function setMode(key: keyof WidgetModes, value: boolean) {
    // Prevent disabling all — at least one of feedback/support/fanmail must be on
    if (!value && key !== 'client') {
      const remaining = ['feedback', 'support', 'fanmail'].filter((k) => k !== key) as (keyof WidgetModes)[];
      if (!remaining.some((k) => modes[k])) return;
    }
    setModes({ ...modes, [key]: value });
  }

  async function save() {
    setSaving(true);
    setSaved(false);
    try {
      await fetch('/api/v1/projects/widget', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ widgetShape: shape, widgetColors: colors, widgetModes: modes }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  async function verify() {
    setVerifying(true);
    setVerifyResult(null);
    try {
      const res = await fetch(`/api/v1/projects/${project.apiKeyPublic}/feedback?take=1`);
      if (res.ok) {
        const data = await res.json();
        setVerifyResult(data.length > 0 ? 'success' : 'waiting');
      } else {
        setVerifyResult('waiting');
      }
    } catch {
      setVerifyResult('waiting');
    } finally {
      setVerifying(false);
    }
  }

  // ── Code snippets ──

  const htmlSnippet = `<script src="${appUrl}/v1/widget.js" data-key="${project.apiKeyPublic}"></script>`;

  const reactSnippet = `// Add this to your root component (e.g. App.tsx)
useEffect(() => {
  const s = document.createElement('script');
  s.src = '${appUrl}/v1/widget.js';
  s.dataset.key = '${project.apiKeyPublic}';
  document.body.appendChild(s);
  return () => { document.body.removeChild(s); };
}, []);`;

  const nextjsSnippet = `// app/layout.tsx
import Script from 'next/script';

export default function Layout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Script
          src="${appUrl}/v1/widget.js"
          data-key="${project.apiKeyPublic}"
          strategy="lazyOnload"
        />
      </body>
    </html>
  );
}`;

  const modesSnippet = !modes.feedback || !modes.support
    ? `\n    modes: { feedback: ${modes.feedback}, support: ${modes.support} },`
    : '';

  const platformGuides: { id: string; icon: string; label: string; title: string; steps: string[]; snippet?: string; tip?: string }[] = [
    {
      id: 'replit',
      icon: '\u{1F4BB}',
      label: 'Replit',
      title: 'Adding to a Replit project',
      steps: [
        'Open your Replit project and find the index.html file (check the "Files" panel on the left).',
        'Scroll to the very bottom of the file. Look for </body> — it should be near the last few lines.',
        'Click right before </body> and press Enter to make a new line.',
        'Paste the code snippet above into that new line.',
        'Click the green "Run" button at the top. Your widget should appear on your site!',
      ],
      tip: "Can't find index.html? If you're using a framework like React, look for App.jsx or App.tsx instead and use the React snippet above.",
    },
    {
      id: 'cursor',
      icon: '\u{1F5B1}\u{FE0F}',
      label: 'Cursor / VS Code',
      title: 'Adding with Cursor or VS Code',
      steps: [
        'Open your project in Cursor (or VS Code).',
        'Press Cmd+P (Mac) or Ctrl+P (Windows) and type index.html to find and open it.',
        'Find the </body> tag near the bottom of the file.',
        'Add a new line right above </body> and paste the code snippet.',
        'Save the file (Cmd+S / Ctrl+S). If you have a live preview running, the widget should appear immediately.',
      ],
      tip: 'In Cursor, you can also ask the AI: "Add this script tag before the closing body tag" and paste the snippet.',
    },
    {
      id: 'claude-code',
      icon: '\u{1F916}',
      label: 'Claude Code',
      title: 'Adding with Claude Code (terminal)',
      steps: [
        'Open Claude Code in your project directory.',
        'Tell Claude: "Add the Isotropic widget to my project" and paste the snippet below.',
        'Claude will find the right file and add it for you. Review the changes and approve.',
      ],
      snippet: `Add this script tag before the closing </body> tag in my main HTML file:\n${htmlSnippet}`,
      tip: 'Claude Code understands your project structure — it will figure out whether to edit index.html, layout.tsx, or App.vue automatically.',
    },
    {
      id: 'wordpress',
      icon: '\u{1F310}',
      label: 'WordPress',
      title: 'Adding to WordPress',
      steps: [
        'Log in to your WordPress admin dashboard (usually yoursite.com/wp-admin).',
        'Go to Appearance → Theme Editor (or Appearance → Editor in newer versions).',
        'Find and click on footer.php in the file list on the right.',
        'Paste the code snippet right above the </body> tag.',
        'Click "Update File" to save.',
      ],
      tip: 'If you prefer a plugin approach, install "Insert Headers and Footers" and paste the snippet in the footer scripts section. No code editing needed!',
    },
    {
      id: 'squarespace',
      icon: '\u{25FC}\u{FE0F}',
      label: 'Squarespace',
      title: 'Adding to Squarespace',
      steps: [
        'Go to your Squarespace dashboard.',
        'Click Settings → Advanced → Code Injection.',
        'Paste the code snippet into the "Footer" box.',
        'Click Save. The widget will appear on every page of your site.',
      ],
      tip: 'This works on all Squarespace plans. No technical knowledge needed — just paste and save!',
    },
    {
      id: 'webflow',
      icon: '\u{1F4D0}',
      label: 'Webflow',
      title: 'Adding to Webflow',
      steps: [
        'Open your Webflow project and go to Project Settings.',
        'Click the "Custom Code" tab.',
        'Paste the code snippet in the "Footer Code" box (this adds it to every page).',
        'Click Save, then publish your site.',
      ],
      tip: 'Want the widget only on specific pages? Add the code in that page\'s settings under "Custom Code" instead.',
    },
    {
      id: 'terminal',
      icon: '\u{1F4DF}',
      label: 'Terminal / CLI',
      title: 'Adding via the command line',
      steps: [
        'Open your terminal and navigate to your project folder.',
        'Find your main HTML file (usually index.html, or a layout file).',
        'Open it in any text editor — nano, vim, or just open it in your file manager.',
        'Add the snippet right before </body> and save.',
      ],
      snippet: `# Quick way to find your HTML file:\nfind . -name "index.html" -not -path "*/node_modules/*"\n\n# Or for Next.js / React:\nfind . -name "layout.tsx" -not -path "*/node_modules/*"`,
      tip: 'Not sure which file? Run the find command above to locate your main HTML or layout file.',
    },
  ];

  const advancedSnippet = `<script src="${appUrl}/v1/widget.js"></script>
<script>
  Isotropic.init({
    key: "${project.apiKeyPublic}",
    apiUrl: "${appUrl}",
    triggerShape: "${shape}",${modesSnippet}
    theme: {
      accentColor: "${colors.accent}",
      backgroundColor: "${colors.bg}",
      textColor: "${colors.text}"
    }
  });
</script>`;

  return (
    <>
      {/* ── Step 1: Install ── */}
      <section className="mb-10">
        <div className="flex items-center gap-3 mb-4">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
            style={{ background: 'var(--accent)', color: '#fff' }}
          >
            1
          </div>
          <div>
            <h2 className="text-lg font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>
              Add the widget to your app
            </h2>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              One snippet. Your API key is pre-filled. Just copy and paste.
            </p>
          </div>
        </div>

        <div className="card overflow-hidden">
          <FrameworkTabs active={framework} onChange={setFramework} />
          <div className="p-4">
            {framework === 'html' && (
              <div>
                <p className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>
                  Paste this single line before your closing <code style={{ background: 'var(--bg)', padding: '1px 5px', borderRadius: 4, fontSize: '0.8rem' }}>&lt;/body&gt;</code> tag. That&apos;s it.
                </p>
                <CopyBlock code={htmlSnippet} />
              </div>
            )}
            {framework === 'react' && (
              <div>
                <p className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>
                  Add this hook to your root component (e.g. <code style={{ background: 'var(--bg)', padding: '1px 5px', borderRadius: 4, fontSize: '0.8rem' }}>App.tsx</code>).
                </p>
                <CopyBlock code={reactSnippet} />
              </div>
            )}
            {framework === 'nextjs' && (
              <div>
                <p className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>
                  Add the <code style={{ background: 'var(--bg)', padding: '1px 5px', borderRadius: 4, fontSize: '0.8rem' }}>Script</code> component to your root layout.
                </p>
                <CopyBlock code={nextjsSnippet} />
              </div>
            )}
          </div>
        </div>

        {/* Platform guides */}
        <div className="mt-4">
          <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-muted)' }}>
            Not sure where to paste it? Pick your tool:
          </p>
          <div className="flex flex-wrap gap-2">
            {platformGuides.map((g) => (
              <button
                key={g.id}
                onClick={() => setSelectedGuide(selectedGuide === g.id ? null : g.id)}
                className="text-xs font-medium px-3 py-1.5 rounded-full transition-all"
                style={{
                  border: `1.5px solid ${selectedGuide === g.id ? 'var(--accent)' : 'var(--border)'}`,
                  background: selectedGuide === g.id ? 'var(--accent-light)' : 'transparent',
                  color: selectedGuide === g.id ? 'var(--accent)' : 'var(--text-muted)',
                  cursor: 'pointer',
                }}
              >
                {g.icon} {g.label}
              </button>
            ))}
          </div>
          {selectedGuide && (() => {
            const guide = platformGuides.find((g) => g.id === selectedGuide);
            if (!guide) return null;
            return (
              <div className="card p-4 mt-3" style={{ background: 'var(--bg)' }}>
                <h4 className="text-sm font-semibold mb-3">{guide.icon} {guide.title}</h4>
                <ol className="flex flex-col gap-2" style={{ paddingLeft: 18 }}>
                  {guide.steps.map((step, i) => (
                    <li key={i} className="text-sm" style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>
                      {step}
                    </li>
                  ))}
                </ol>
                {guide.snippet && (
                  <div className="mt-3">
                    <CopyBlock code={guide.snippet} />
                  </div>
                )}
                {guide.tip && (
                  <div
                    className="flex items-start gap-2 mt-3 px-3 py-2 rounded-lg text-xs"
                    style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
                  >
                    <span style={{ flexShrink: 0 }}>{'💡'}</span>
                    <span>{guide.tip}</span>
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Advanced toggle */}
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex items-center gap-1.5 mt-3 text-xs font-medium"
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
        >
          <svg
            width="10" height="10" viewBox="0 0 10 10" fill="none"
            style={{ transform: showAdvanced ? 'rotate(90deg)' : '', transition: 'transform 0.15s' }}
          >
            <path d="M3 1.5L7 5L3 8.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Advanced: custom init with your shape, color &amp; mode settings
        </button>
        {showAdvanced && (
          <div className="mt-2">
            <CopyBlock code={advancedSnippet} label="Custom initialization" />
          </div>
        )}
      </section>

      {/* ── Step 2: API Keys ── */}
      <section className="mb-10">
        <div className="flex items-center gap-3 mb-4">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
            style={{ background: 'var(--accent)', color: '#fff' }}
          >
            2
          </div>
          <div>
            <h2 className="text-lg font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>
              Your API Keys
            </h2>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Use these keys to connect your app. The public key goes in the widget snippet, the secret key is for server-side API calls.
            </p>
          </div>
        </div>

        <div className="card p-5 flex flex-col gap-4">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Public Key
            </label>
            <CopyBlock code={project.apiKeyPublic} />
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Secret Key
            </label>
            <CopyBlock code={project.apiKeySecret} />
          </div>
        </div>
      </section>

      {/* ── Step 3: Verify ── */}
      <section className="mb-10">
        <div className="flex items-center gap-3 mb-4">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
            style={{ background: 'var(--accent)', color: '#fff' }}
          >
            3
          </div>
          <div>
            <h2 className="text-lg font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>
              Verify it&apos;s working
            </h2>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Submit a test response from your site, then check here.
            </p>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-4 flex-wrap">
            <button
              onClick={verify}
              disabled={verifying}
              className="px-5 py-2.5 rounded-lg text-sm font-medium text-white transition-opacity"
              style={{ background: 'var(--accent)', opacity: verifying ? 0.6 : 1, border: 'none', cursor: 'pointer' }}
            >
              {verifying ? 'Checking...' : 'Test Connection'}
            </button>

            {verifyResult === 'success' && (
              <div className="flex items-center gap-2 text-sm font-medium" style={{ color: '#1A7F6D' }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M5 8.5L7 10.5L11 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Connected! Feedback is flowing in.
              </div>
            )}
            {verifyResult === 'waiting' && (
              <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--text-muted)' }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M8 4.5V8.5L10.5 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                No feedback yet. Submit a test response from your site and try again.
              </div>
            )}
          </div>

          <div
            className="flex items-center gap-2 mt-4 px-3 py-2 rounded-lg text-xs"
            style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0 }}>
              <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.5" />
              <path d="M7 4.5v3M7 9.5v.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Or try it right here &mdash; use the Live Preview below to submit a test.
          </div>
        </div>
      </section>

      {/* ── Step 4: Customize ── */}
      <section className="mb-10">
        <div className="flex items-center gap-3 mb-4">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
            style={{ background: 'var(--accent)', color: '#fff' }}
          >
            4
          </div>
          <div>
            <h2 className="text-lg font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>
              Make it yours
            </h2>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Choose what&apos;s enabled, pick a shape, and set your colors.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Widget tabs */}
          <div className="card p-5">
            <h3 className="text-sm font-semibold mb-3">Widget Tabs</h3>
            <div className="flex flex-col gap-2">
              <Toggle
                checked={modes.feedback}
                onChange={(v) => setMode('feedback', v)}
                label="Feedback"
                desc="What's broken?"
              />
              <Toggle
                checked={modes.support}
                onChange={(v) => setMode('support', v)}
                label="Support"
                desc="What do you need help understanding?"
              />
              <Toggle
                checked={modes.fanmail}
                onChange={(v) => setMode('fanmail', v)}
                label="Fan Mail"
                desc="Send us some love"
              />
              <Toggle
                checked={modes.client}
                onChange={(v) => setMode('client', v)}
                label="Client Portal"
                desc="Users see updates & ticket status"
              />
            </div>
          </div>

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
                    cursor: 'pointer',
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
              <LogoDropZone
                logoPreview={logoPreview}
                setLogoPreview={setLogoPreview}
                onExtract={(extracted, logoDataUrl) => {
                  setColors(extracted);
                  // Also upload logo to branding endpoint
                  const form = new FormData();
                  fetch(logoDataUrl)
                    .then((r) => r.blob())
                    .then((blob) => {
                      form.append('logo', blob, 'logo.png');
                      form.append('colors', JSON.stringify({ primary: extracted.accent, bg: extracted.bg, text: extracted.text }));
                      fetch('/api/v1/projects/branding', { method: 'POST', body: form });
                    });
                }}
              />

              <ColorInput label="Accent" value={colors.accent} onChange={(v) => setColors({ ...colors, accent: v })} />
              <ColorInput label="Background" value={colors.bg} onChange={(v) => setColors({ ...colors, bg: v })} />
              <ColorInput label="Text" value={colors.text} onChange={(v) => setColors({ ...colors, text: v })} />

              <div className="mt-2">
                <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-muted)' }}>Preview</p>
                <div
                  className="rounded-lg p-4 flex items-end justify-end"
                  style={{ background: '#f8f8f6', minHeight: 80 }}
                >
                  <ShapePreview shape={shape} colors={colors} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Save button */}
        <div className="mt-4 flex items-center gap-3">
          <button
            onClick={save}
            disabled={saving || !hasChanges}
            className="px-5 py-2 rounded-lg text-sm font-medium text-white transition-all"
            style={{
              background: hasChanges ? 'var(--accent)' : '#ccc',
              opacity: saving ? 0.6 : 1,
              border: 'none',
              cursor: hasChanges ? 'pointer' : 'default',
            }}
          >
            {saving ? 'Saving...' : saved ? 'Saved!' : hasChanges ? 'Save Changes' : 'No changes'}
          </button>
          {saved && (
            <span className="text-xs font-medium" style={{ color: '#1A7F6D' }}>
              Settings saved. Use the advanced snippet above to apply custom settings.
            </span>
          )}
        </div>
      </section>

      {/* ── Live Preview ── */}
      <section className="mb-10">
        <h2 className="text-lg font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Live Preview
        </h2>
        <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
          This is exactly what your users see. Click the trigger to walk through the full flow.
        </p>
        <div className="card overflow-hidden" style={{ borderRadius: 'var(--radius-card)' }}>
          <iframe
            key={`${shape}-${colors.accent}-${colors.bg}-${colors.text}-${modes.feedback}-${modes.support}-${modes.client}`}
            src={`/dashboard/settings/preview?shape=${shape}&accent=${encodeURIComponent(colors.accent)}&bg=${encodeURIComponent(colors.bg)}&text=${encodeURIComponent(colors.text)}&feedback=${modes.feedback}&support=${modes.support}&client=${modes.client}`}
            className="w-full border-0"
            style={{ height: 480, background: '#f8f8f6' }}
            title="Widget preview"
          />
        </div>
        <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
          Feedback submitted here goes to your <strong>{project.name}</strong> project — it&apos;s real data, not a simulation.
        </p>
      </section>

    </>
  );
}
