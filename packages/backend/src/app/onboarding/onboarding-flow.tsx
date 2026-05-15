'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface ProjectInfo {
  id: string;
  name: string;
  apiKeyPublic?: string;
  apiKeySecret?: string;
}

interface Invite {
  firstName: string;
  lastName: string;
  email: string;
}

const SAMPLE_ITEMS = [
  {
    id: 'sample-1',
    type: 'feedback',
    projectName: 'Sample',
    category: 'ux_issue',
    text: 'The loading spinner stays forever on slow connections. I have to refresh the page every time.',
    from: 'Alex T.',
    time: '2m ago',
  },
  {
    id: 'sample-2',
    type: 'support',
    projectName: 'Sample',
    category: 'how',
    text: 'How do I export my data to CSV? I looked in settings but could not find it anywhere.',
    from: 'Jordan K.',
    time: '5m ago',
  },
  {
    id: 'sample-3',
    type: 'feedback',
    projectName: 'Sample',
    category: 'feature_request',
    text: 'Would love dark mode support. Working late at night and the bright white is rough on the eyes.',
    from: 'Sam R.',
    time: '12m ago',
  },
];

export function OnboardingFlow({
  userName,
  existingProjects,
  appUrl,
}: {
  userName: string;
  existingProjects: ProjectInfo[];
  appUrl: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);

  // Step 1: existing projects
  const hasExisting = existingProjects.length > 0;

  // Step 2: create project
  const [projectName, setProjectName] = useState('');
  const [invites, setInvites] = useState<Invite[]>([{ firstName: '', lastName: '', email: '' }]);
  const [createdProject, setCreatedProject] = useState<ProjectInfo | null>(null);
  const [creating, setCreating] = useState(false);


  // Step 3: widgets
  const allProjects = [
    ...existingProjects,
    ...(createdProject ? [createdProject] : []),
  ];
  const [widgetProjectId, setWidgetProjectId] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  // Email to IT
  const [itFirstName, setItFirstName] = useState('');
  const [itLastName, setItLastName] = useState('');
  const [itEmail, setItEmail] = useState('');
  const [itSending, setItSending] = useState(false);
  const [itSent, setItSent] = useState(false);

  // Step 4: sample inbox
  const [claimedIds, setClaimedIds] = useState<Set<string>>(new Set());
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());
  const [actingId, setActingId] = useState<string | null>(null);
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(null);

  const [completing, setCompleting] = useState(false);

  // Derived
  const activeItems = SAMPLE_ITEMS.filter(
    (i) => !claimedIds.has(i.id) && !dismissedIds.has(i.id)
  );
  const hasClaimed = claimedIds.size > 0;
  const hasDismissed = dismissedIds.size > 0;
  const canFinish = hasClaimed && hasDismissed;

  // Computed step index (skip step 0 if no existing projects)
  const steps = [
    ...(hasExisting ? ['projects'] : []),
    'create',
    'widgets',
    'inbox',
  ];
  const currentStep = steps[step] || steps[steps.length - 1];
  const totalSteps = steps.length;

  function nextStep() {
    setStep((s) => Math.min(s + 1, totalSteps - 1));
  }

  async function createProject() {
    if (!projectName.trim()) return;
    setCreating(true);
    try {
      const validInvites = invites.filter((i) => i.email.trim() && i.email.includes('@'));
      const res = await fetch('/api/v1/onboarding/project', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: projectName.trim(), invites: validInvites }),
      });
      if (res.ok) {
        const data = await res.json();
        setCreatedProject(data);
        setWidgetProjectId(data.id);
        nextStep();
      }
    } finally {
      setCreating(false);
    }
  }

  function skipCreate() {
    if (allProjects.length > 0) setWidgetProjectId(allProjects[0].id);
    nextStep();
  }

  function addInviteRow() {
    setInvites((prev) => [...prev, { firstName: '', lastName: '', email: '' }]);
  }

  function updateInvite(index: number, field: keyof Invite, value: string) {
    setInvites((prev) => prev.map((inv, i) => (i === index ? { ...inv, [field]: value } : inv)));
  }

  function removeInvite(index: number) {
    if (invites.length <= 1) return;
    setInvites((prev) => prev.filter((_, i) => i !== index));
  }

  function copyCode(text: string, field: string) {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  }

  async function sendItEmail() {
    if (!itEmail.trim() || !itEmail.includes('@')) return;
    setItSending(true);
    try {
      const proj = selectedWidgetProject;
      const body = [
        `Hi ${itFirstName.trim() || 'there'},`,
        '',
        `I'm setting up Two Cents for our project${proj ? ` "${proj.name}"` : ''}. Can you add the widget to our app?`,
        '',
        '--- Feedback & Support Widget ---',
        `Paste before </body>:`,
        proj ? `<script type="module" src="${appUrl}/v1/widget.js" data-key="${proj.apiKeyPublic}"></script>` : '(Set up a project first)',
        '',
        proj?.apiKeySecret ? `--- Cost Tracking ---\nSecret API key: ${proj.apiKeySecret}\nDocs: ${appUrl}/dashboard/widgets` : '',
        proj?.apiKeySecret ? `\n--- Harness API ---\nAPI key (x-api-key header): ${proj.apiKeySecret}\nBase URL: ${appUrl}/api/v1\nDocs: ${appUrl}/dashboard/widgets` : '',
        '',
        'Full setup instructions at: ' + appUrl + '/dashboard/widgets',
        '',
        'Thanks!'
      ].filter(Boolean).join('\n');

      const mailto = `mailto:${itEmail.trim()}?subject=${encodeURIComponent('Two Cents Widget Setup')}&body=${encodeURIComponent(body)}`;
      window.open(mailto, '_blank');
      setItSent(true);
    } finally {
      setItSending(false);
    }
  }

  function claimItem(id: string) {
    setActingId(id);
    setTimeout(() => {
      setClaimedIds((prev) => new Set([...prev, id]));
      setActingId(null);
    }, 300);
  }

  function dismissItem(id: string) {
    setActingId(id);
    setTimeout(() => {
      setDismissedIds((prev) => new Set([...prev, id]));
      setActingId(null);
    }, 300);
  }

  async function finishOnboarding() {
    setCompleting(true);
    try {
      await fetch('/api/v1/onboarding/complete', { method: 'POST' });
      router.push('/dashboard');
    } catch {
      setCompleting(false);
    }
  }

  const selectedWidgetProject = allProjects.find((p) => p.id === widgetProjectId);
  const snippetCode = selectedWidgetProject
    ? `<script type="module" src="${appUrl}/v1/widget.js" data-key="${selectedWidgetProject.apiKeyPublic}"></script>`
    : '';

  return (
    <div className={`w-full mx-auto px-6 py-12 ${currentStep === 'inbox' ? 'max-w-3xl' : 'max-w-xl'}`}>
      {/* Progress bar */}
      <div className="flex items-center gap-2 mb-10">
        {steps.map((_, i) => (
          <div
            key={i}
            className="flex-1 h-1 rounded-full transition-all"
            style={{
              background: i <= step ? '#9B7ED8' : 'var(--border, #E5E1DB)',
            }}
          />
        ))}
      </div>

      {/* Step 0: Existing projects */}
      {currentStep === 'projects' && (
        <div>
          <h1
            className="text-2xl font-bold mb-2"
            style={{ fontFamily: 'var(--font-heading)', color: '#6B6560' }}
          >
            Welcome, {userName}
          </h1>
          <p className="text-sm mb-8" style={{ color: 'var(--text-muted, #9B9690)' }}>
            You have been invited to {existingProjects.length === 1 ? 'a project' : `${existingProjects.length} projects`}.
          </p>

          <div className="flex flex-col gap-3 mb-8">
            {existingProjects.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-3 p-4 rounded-xl"
                style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border, #E5E1DB)' }}
              >
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold"
                  style={{ background: '#F0EBFF', color: '#9B7ED8' }}
                >
                  {p.name[0]?.toUpperCase()}
                </div>
                <div className="flex-1">
                  <span className="text-sm font-semibold">{p.name}</span>
                </div>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M4 8.5l2.5 2.5L12 5" stroke="#9B7ED8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            ))}
          </div>

          <button
            onClick={nextStep}
            className="w-full py-3 rounded-xl text-sm font-semibold text-white"
            style={{ background: '#9B7ED8', border: 'none', cursor: 'pointer' }}
          >
            Continue
          </button>
        </div>
      )}

      {/* Step 1: Create project */}
      {currentStep === 'create' && (
        <div>
          <h1
            className="text-2xl font-bold mb-2"
            style={{ fontFamily: 'var(--font-heading)', color: '#6B6560' }}
          >
            Create your own project
          </h1>
          <p className="text-sm mb-8" style={{ color: 'var(--text-muted, #9B9690)' }}>
            Set up a project and invite your team. You can always do this later too.
          </p>

          {/* Project name */}
          <div className="mb-6">
            <label className="text-xs font-semibold uppercase tracking-wider block mb-2" style={{ color: 'var(--text-muted, #9B9690)' }}>
              Project Name
            </label>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g. My SaaS, Client Portal, Mobile App"
              className="w-full px-4 py-3 rounded-xl text-sm"
              style={{
                border: '1px solid var(--border, #E5E1DB)',
                background: 'var(--card-bg, #fff)',
                outline: 'none',
                fontFamily: 'inherit',
              }}
            />
          </div>

          {/* Invites */}
          <div className="mb-6">
            <label className="text-xs font-semibold uppercase tracking-wider block mb-2" style={{ color: 'var(--text-muted, #9B9690)' }}>
              Invite Team Members (optional)
            </label>
            <div className="flex flex-col gap-2">
              {invites.map((inv, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    type="text"
                    value={inv.firstName}
                    onChange={(e) => updateInvite(i, 'firstName', e.target.value)}
                    placeholder="First"
                    className="flex-1 px-3 py-2.5 rounded-lg text-sm"
                    style={{ border: '1px solid var(--border, #E5E1DB)', background: 'var(--card-bg, #fff)', outline: 'none', fontFamily: 'inherit' }}
                  />
                  <input
                    type="text"
                    value={inv.lastName}
                    onChange={(e) => updateInvite(i, 'lastName', e.target.value)}
                    placeholder="Last"
                    className="flex-1 px-3 py-2.5 rounded-lg text-sm"
                    style={{ border: '1px solid var(--border, #E5E1DB)', background: 'var(--card-bg, #fff)', outline: 'none', fontFamily: 'inherit' }}
                  />
                  <input
                    type="email"
                    value={inv.email}
                    onChange={(e) => updateInvite(i, 'email', e.target.value)}
                    placeholder="Email"
                    className="flex-[1.5] px-3 py-2.5 rounded-lg text-sm"
                    style={{ border: '1px solid var(--border, #E5E1DB)', background: 'var(--card-bg, #fff)', outline: 'none', fontFamily: 'inherit' }}
                  />
                  {invites.length > 1 && (
                    <button
                      onClick={() => removeInvite(i)}
                      className="px-2 rounded-lg"
                      style={{ background: 'none', border: '1px solid var(--border, #E5E1DB)', cursor: 'pointer', color: 'var(--text-muted, #9B9690)' }}
                    >
                      &times;
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              onClick={addInviteRow}
              className="mt-2 text-xs font-medium"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9B7ED8' }}
            >
              + Add another
            </button>
          </div>

          <div className="flex gap-3">
            <button
              onClick={skipCreate}
              className="flex-1 py-3 rounded-xl text-sm font-semibold"
              style={{
                background: 'var(--card-bg, #fff)',
                border: '1px solid var(--border, #E5E1DB)',
                cursor: 'pointer',
                color: 'var(--text-muted, #9B9690)',
              }}
            >
              Skip for now
            </button>
            <button
              onClick={createProject}
              disabled={!projectName.trim() || creating}
              className="flex-1 py-3 rounded-xl text-sm font-semibold text-white"
              style={{
                background: projectName.trim() ? '#9B7ED8' : '#ccc',
                border: 'none',
                cursor: projectName.trim() ? 'pointer' : 'default',
                opacity: creating ? 0.6 : 1,
              }}
            >
              {creating ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Widgets */}
      {currentStep === 'widgets' && (
        <div>
          <h1
            className="text-2xl font-bold mb-2"
            style={{ fontFamily: 'var(--font-heading)', color: '#6B6560' }}
          >
            Install your integrations
          </h1>
          <p className="text-sm mb-4" style={{ color: 'var(--text-muted, #9B9690)' }}>
            Set up Two Cents in your app. You can always do this later from Settings.
          </p>

          {/* Email to IT guy */}
          <div
            className="rounded-xl p-4 mb-6"
            style={{ background: '#F0EBFF', border: '1px solid #DDD5F3' }}
          >
            <p className="text-[13px] font-medium mb-3" style={{ color: '#6B6560' }}>
              Not the IT person? Send the setup instructions to your IT department.
            </p>
            {itSent ? (
              <p className="text-[12px] font-medium" style={{ color: '#9B7ED8' }}>
                Email draft opened! Check your mail app.
              </p>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={itFirstName}
                  onChange={(e) => setItFirstName(e.target.value)}
                  placeholder="First name"
                  className="flex-1 px-3 py-2 rounded-lg text-sm"
                  style={{ border: '1px solid #DDD5F3', background: '#fff', outline: 'none', fontFamily: 'inherit' }}
                />
                <input
                  type="text"
                  value={itLastName}
                  onChange={(e) => setItLastName(e.target.value)}
                  placeholder="Last name"
                  className="flex-1 px-3 py-2 rounded-lg text-sm"
                  style={{ border: '1px solid #DDD5F3', background: '#fff', outline: 'none', fontFamily: 'inherit' }}
                />
                <input
                  type="email"
                  value={itEmail}
                  onChange={(e) => setItEmail(e.target.value)}
                  placeholder="Email"
                  className="flex-[1.5] px-3 py-2 rounded-lg text-sm"
                  style={{ border: '1px solid #DDD5F3', background: '#fff', outline: 'none', fontFamily: 'inherit' }}
                />
                <button
                  onClick={sendItEmail}
                  disabled={!itEmail.trim() || itSending}
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-white flex-shrink-0"
                  style={{ background: itEmail.trim() ? '#9B7ED8' : '#ccc', border: 'none', cursor: itEmail.trim() ? 'pointer' : 'default' }}
                >
                  Send
                </button>
              </div>
            )}
          </div>

          {/* Project filter */}
          {allProjects.length > 1 && (
            <div className="flex gap-1 mb-4 flex-wrap">
              {allProjects.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setWidgetProjectId(p.id)}
                  className="text-[11px] font-medium px-3 py-1.5 rounded-lg transition-all"
                  style={{
                    border: 'none',
                    background: widgetProjectId === p.id ? '#9B7ED8' : 'var(--card-bg, #fff)',
                    color: widgetProjectId === p.id ? '#fff' : 'var(--text-muted, #9B9690)',
                    cursor: 'pointer',
                    boxShadow: widgetProjectId === p.id ? 'none' : 'inset 0 0 0 1px var(--border, #E5E1DB)',
                  }}
                >
                  {p.name}
                </button>
              ))}
            </div>
          )}

          {selectedWidgetProject ? (
            <div className="flex flex-col gap-4 mb-6">
              {/* 1. Feedback & Support Widget */}
              <div
                className="rounded-xl overflow-hidden"
                style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border, #E5E1DB)' }}
              >
                <div className="p-4">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-sm font-bold" style={{ color: '#6B6560' }}>Feedback & Support Widget</h3>
                    <button
                      onClick={() => copyCode(snippetCode, 'widget')}
                      className="text-[11px] font-medium px-2.5 py-1 rounded-lg"
                      style={{
                        background: copiedField === 'widget' ? '#F0EBFF' : 'var(--bg, #FAF8F5)',
                        border: '1px solid var(--border, #E5E1DB)',
                        cursor: 'pointer',
                        color: copiedField === 'widget' ? '#9B7ED8' : 'var(--text-muted, #9B9690)',
                      }}
                    >
                      {copiedField === 'widget' ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-[11px] mb-3" style={{ color: 'var(--text-muted, #9B9690)' }}>
                    Adds the feedback button to your app. Users can send feedback, request support, and track updates.
                  </p>
                  <pre
                    className="text-[11px] leading-relaxed p-3 rounded-lg overflow-x-auto"
                    style={{ background: 'var(--bg, #FAF8F5)', border: '1px solid var(--border, #E5E1DB)', fontFamily: 'monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}
                  >
                    {snippetCode}
                  </pre>
                </div>
                <button
                  onClick={() => setExpandedSection(expandedSection === 'widget' ? null : 'widget')}
                  className="w-full px-4 py-2.5 text-[11px] font-medium text-left flex items-center gap-1"
                  style={{ background: 'none', border: 'none', borderTop: '1px solid var(--border, #E5E1DB)', cursor: 'pointer', color: '#9B7ED8' }}
                >
                  <svg width="8" height="8" viewBox="0 0 8 8" fill="none" style={{ transform: expandedSection === 'widget' ? 'rotate(90deg)' : '', transition: 'transform 0.15s' }}>
                    <path d="M2 1l4 3-4 3" fill="currentColor" />
                  </svg>
                  Detailed instructions
                </button>
                {expandedSection === 'widget' && (
                  <div className="px-4 pb-4 text-[12px] leading-relaxed" style={{ color: 'var(--text-muted, #9B9690)', borderTop: '1px solid var(--border, #E5E1DB)', paddingTop: 12 }}>
                    <p className="font-semibold mb-2" style={{ color: '#6B6560' }}>HTML / Static Sites</p>
                    <p className="mb-2">Paste the script tag just before <code>&lt;/body&gt;</code> in your <code>index.html</code>.</p>
                    <p className="font-semibold mb-2 mt-3" style={{ color: '#6B6560' }}>Next.js / React</p>
                    <p className="mb-1">In your root layout (<code>app/layout.tsx</code>):</p>
                    <pre className="text-[11px] p-2.5 rounded-lg mb-2 overflow-x-auto" style={{ background: 'var(--bg, #FAF8F5)', border: '1px solid var(--border, #E5E1DB)', fontFamily: 'monospace' }}>
{`import Script from 'next/script';

// Inside your <body>:
<Script
  src="${appUrl}/v1/widget.js"
  data-key="${selectedWidgetProject.apiKeyPublic}"
  strategy="lazyOnload"
/>`}
                    </pre>
                    <p className="font-semibold mb-2 mt-3" style={{ color: '#6B6560' }}>WordPress</p>
                    <p className="mb-1">Go to Appearance &rarr; Theme Editor &rarr; <code>footer.php</code>. Paste the snippet above <code>&lt;/body&gt;</code>.</p>
                    <p className="mt-2">Or install the "Insert Headers and Footers" plugin and paste in the footer scripts section.</p>
                  </div>
                )}
              </div>

              {/* 2. Cost Tracking */}
              <div
                className="rounded-xl overflow-hidden"
                style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border, #E5E1DB)' }}
              >
                <div className="p-4">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-sm font-bold" style={{ color: '#6B6560' }}>Cost Tracking</h3>
                    <button
                      onClick={() => copyCode(`import { TwoCents } from './two-cents-costs';\nconst tc = new TwoCents('${selectedWidgetProject.apiKeySecret || 'YOUR_SECRET_KEY'}');`, 'cost')}
                      className="text-[11px] font-medium px-2.5 py-1 rounded-lg"
                      style={{
                        background: copiedField === 'cost' ? '#F0EBFF' : 'var(--bg, #FAF8F5)',
                        border: '1px solid var(--border, #E5E1DB)',
                        cursor: 'pointer',
                        color: copiedField === 'cost' ? '#9B7ED8' : 'var(--text-muted, #9B9690)',
                      }}
                    >
                      {copiedField === 'cost' ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-[11px] mb-3" style={{ color: 'var(--text-muted, #9B9690)' }}>
                    Track AI inference, API, and hosting costs automatically. Server-side only.
                  </p>
                  <pre
                    className="text-[11px] leading-relaxed p-3 rounded-lg overflow-x-auto"
                    style={{ background: 'var(--bg, #FAF8F5)', border: '1px solid var(--border, #E5E1DB)', fontFamily: 'monospace', whiteSpace: 'pre-wrap' }}
                  >
{`import { TwoCents } from './two-cents-costs';
const tc = new TwoCents('${selectedWidgetProject.apiKeySecret?.slice(0, 8) || 'YOUR_KEY'}...');

// After AI calls:
tc.openai(response);
tc.anthropic(response);

// API & hosting:
tc.api('Stripe', '/api/charge', 0.03);
tc.hosting('Vercel', 20.00);`}
                  </pre>
                </div>
                <button
                  onClick={() => setExpandedSection(expandedSection === 'cost' ? null : 'cost')}
                  className="w-full px-4 py-2.5 text-[11px] font-medium text-left flex items-center gap-1"
                  style={{ background: 'none', border: 'none', borderTop: '1px solid var(--border, #E5E1DB)', cursor: 'pointer', color: '#9B7ED8' }}
                >
                  <svg width="8" height="8" viewBox="0 0 8 8" fill="none" style={{ transform: expandedSection === 'cost' ? 'rotate(90deg)' : '', transition: 'transform 0.15s' }}>
                    <path d="M2 1l4 3-4 3" fill="currentColor" />
                  </svg>
                  Detailed instructions
                </button>
                {expandedSection === 'cost' && (
                  <div className="px-4 pb-4 text-[12px] leading-relaxed" style={{ color: 'var(--text-muted, #9B9690)', borderTop: '1px solid var(--border, #E5E1DB)', paddingTop: 12 }}>
                    <p className="font-semibold mb-2" style={{ color: '#6B6560' }}>Step 1: Copy your secret key</p>
                    <div className="flex items-center gap-2 mb-3">
                      <code className="text-[11px] px-2 py-1 rounded flex-1" style={{ background: 'var(--bg, #FAF8F5)', border: '1px solid var(--border, #E5E1DB)' }}>
                        {selectedWidgetProject.apiKeySecret?.slice(0, 12)}{'...' + (selectedWidgetProject.apiKeySecret?.slice(-4) || '')}
                      </code>
                      <button
                        onClick={() => copyCode(selectedWidgetProject.apiKeySecret || '', 'cost-key')}
                        className="text-[10px] font-medium px-2 py-1 rounded-lg"
                        style={{ background: copiedField === 'cost-key' ? '#F0EBFF' : 'var(--bg, #FAF8F5)', border: '1px solid var(--border, #E5E1DB)', cursor: 'pointer', color: copiedField === 'cost-key' ? '#9B7ED8' : 'var(--text-muted, #9B9690)' }}
                      >
                        {copiedField === 'cost-key' ? 'Copied!' : 'Copy Key'}
                      </button>
                    </div>
                    <p className="font-semibold mb-2" style={{ color: '#6B6560' }}>Step 2: Add the logger file</p>
                    <p className="mb-2">Download or copy <code>two-cents-costs.ts</code> into your project. It is a single file with zero dependencies.</p>
                    <p className="font-semibold mb-2 mt-3" style={{ color: '#6B6560' }}>Step 3: Log costs</p>
                    <p className="mb-1">For AI calls (OpenAI, Anthropic, Gemini), the logger reads token counts from the response and calculates cost automatically. For APIs and hosting, you set the amount.</p>
                    <p className="mt-2">Every cost appears in the <strong>Costs</strong> dashboard within seconds.</p>
                  </div>
                )}
              </div>

              {/* 3. Harness API */}
              <div
                className="rounded-xl overflow-hidden"
                style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border, #E5E1DB)' }}
              >
                <div className="p-4">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-sm font-bold" style={{ color: '#6B6560' }}>Harness API</h3>
                    <button
                      onClick={() => copyCode(selectedWidgetProject.apiKeySecret || '', 'harness')}
                      className="text-[11px] font-medium px-2.5 py-1 rounded-lg"
                      style={{
                        background: copiedField === 'harness' ? '#F0EBFF' : 'var(--bg, #FAF8F5)',
                        border: '1px solid var(--border, #E5E1DB)',
                        cursor: 'pointer',
                        color: copiedField === 'harness' ? '#9B7ED8' : 'var(--text-muted, #9B9690)',
                      }}
                    >
                      {copiedField === 'harness' ? 'Copied!' : 'Copy Key'}
                    </button>
                  </div>
                  <p className="text-[11px] mb-3" style={{ color: 'var(--text-muted, #9B9690)' }}>
                    Programmatic access to read and write feedback data. Use the secret key as <code>x-api-key</code> header.
                  </p>
                  <pre
                    className="text-[11px] leading-relaxed p-3 rounded-lg overflow-x-auto"
                    style={{ background: 'var(--bg, #FAF8F5)', border: '1px solid var(--border, #E5E1DB)', fontFamily: 'monospace', whiteSpace: 'pre-wrap' }}
                  >
{`// Read feedback
GET ${appUrl}/api/v1/projects/${selectedWidgetProject.id}/feedback
Headers: { "x-api-key": "${selectedWidgetProject.apiKeySecret?.slice(0, 8) || 'KEY'}..." }

// Update status
PATCH ${appUrl}/api/v1/feedback/{id}
Body: { "status": "in_dev" }`}
                  </pre>
                </div>
                <button
                  onClick={() => setExpandedSection(expandedSection === 'harness' ? null : 'harness')}
                  className="w-full px-4 py-2.5 text-[11px] font-medium text-left flex items-center gap-1"
                  style={{ background: 'none', border: 'none', borderTop: '1px solid var(--border, #E5E1DB)', cursor: 'pointer', color: '#9B7ED8' }}
                >
                  <svg width="8" height="8" viewBox="0 0 8 8" fill="none" style={{ transform: expandedSection === 'harness' ? 'rotate(90deg)' : '', transition: 'transform 0.15s' }}>
                    <path d="M2 1l4 3-4 3" fill="currentColor" />
                  </svg>
                  Detailed instructions
                </button>
                {expandedSection === 'harness' && (
                  <div className="px-4 pb-4 text-[12px] leading-relaxed" style={{ color: 'var(--text-muted, #9B9690)', borderTop: '1px solid var(--border, #E5E1DB)', paddingTop: 12 }}>
                    <p className="font-semibold mb-2" style={{ color: '#6B6560' }}>Authentication</p>
                    <p className="mb-2">Pass your secret key as the <code>x-api-key</code> header on every request.</p>
                    <p className="font-semibold mb-2 mt-3" style={{ color: '#6B6560' }}>Read Access</p>
                    <p className="mb-1"><code>GET /api/v1/projects/{'{id}'}/feedback</code></p>
                    <p className="mb-1">Query params: <code>owner</code>, <code>stage</code>, <code>status</code>, <code>type</code></p>
                    <p className="mb-2">Returns feedback items with comments, tags, and subscriptions.</p>
                    <p className="font-semibold mb-2 mt-3" style={{ color: '#6B6560' }}>Write Access</p>
                    <p className="mb-1"><code>POST /api/v1/feedback/{'{id}'}</code> &mdash; Add notes</p>
                    <p className="mb-1"><code>PATCH /api/v1/feedback/{'{id}'}</code> &mdash; Update status, assign owner</p>
                    <p className="mb-1"><code>POST /api/v1/stage</code> &mdash; Move between stages (pondering, working, completed)</p>
                    <p className="mb-2"><code>GET /api/v1/members</code> &mdash; List team members</p>
                    <p className="font-semibold mb-2 mt-3" style={{ color: '#6B6560' }}>Recommended Sync Flow</p>
                    <ol className="list-decimal ml-4 flex flex-col gap-1">
                      <li>Poll <code>GET /feedback</code> for new items periodically</li>
                      <li>Process items in your AI harness</li>
                      <li>Write notes and status updates back via the API</li>
                      <li>Move items through stages as work progresses</li>
                    </ol>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div
              className="rounded-xl p-8 mb-6 text-center"
              style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border, #E5E1DB)' }}
            >
              <p className="text-sm" style={{ color: 'var(--text-muted, #9B9690)' }}>
                No projects yet. You can set up integrations after onboarding.
              </p>
            </div>
          )}

          <button
            onClick={nextStep}
            className="w-full py-3 rounded-xl text-sm font-semibold text-white"
            style={{ background: '#9B7ED8', border: 'none', cursor: 'pointer' }}
          >
            Continue
          </button>
        </div>
      )}

      {/* Step 3: Sample inbox */}
      {currentStep === 'inbox' && (() => {
        const selectedSample = activeItems.find((i) => i.id === selectedSampleId) || null;
        return (
        <div style={{ maxWidth: 720, margin: '0 auto' }}>
          <h1
            className="text-2xl font-bold mb-2"
            style={{ fontFamily: 'var(--font-heading)', color: '#6B6560' }}
          >
            Try your inbox
          </h1>
          <p className="text-sm mb-4" style={{ color: 'var(--text-muted, #9B9690)' }}>
            This is how feedback lands in your inbox. <strong>Claim</strong> one item and <strong>dismiss</strong> another to continue.
          </p>

          {/* Status badges */}
          <div className="flex gap-3 mb-4">
            <span
              className="text-[11px] font-medium px-3 py-1 rounded-full"
              style={{
                background: hasClaimed ? '#F0EBFF' : 'var(--card-bg, #fff)',
                color: hasClaimed ? '#9B7ED8' : 'var(--text-muted, #9B9690)',
                border: `1px solid ${hasClaimed ? '#9B7ED8' : 'var(--border, #E5E1DB)'}`,
              }}
            >
              {hasClaimed ? 'Claimed' : 'Claim 1'}
            </span>
            <span
              className="text-[11px] font-medium px-3 py-1 rounded-full"
              style={{
                background: hasDismissed ? '#F0EBFF' : 'var(--card-bg, #fff)',
                color: hasDismissed ? '#9B7ED8' : 'var(--text-muted, #9B9690)',
                border: `1px solid ${hasDismissed ? '#9B7ED8' : 'var(--border, #E5E1DB)'}`,
              }}
            >
              {hasDismissed ? 'Dismissed' : 'Dismiss 1'}
            </span>
          </div>

          {/* Split pane inbox */}
          <div style={{ display: 'flex', height: 380, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border, #E5E1DB)', background: 'var(--card-bg, #fff)' }}>
            {/* Left: message list */}
            <div style={{ width: 280, flexShrink: 0, borderRight: '1px solid var(--border, #E5E1DB)', display: 'flex', flexDirection: 'column' }}>
              {/* Filters bar */}
              <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border, #E5E1DB)', background: 'rgba(250, 248, 245, 0.5)' }}>
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-semibold" style={{ fontFamily: 'var(--font-heading)', color: '#6B6560' }}>
                    Inbox
                  </span>
                  <div className="flex items-center gap-1 ml-auto">
                    {['All', 'Feedback', 'Support'].map((label) => (
                      <span
                        key={label}
                        className="text-[10px] font-medium px-2 py-0.5 rounded"
                        style={{
                          background: label === 'All' ? 'var(--accent-light, #F0EBFF)' : 'transparent',
                          color: label === 'All' ? '#9B7ED8' : 'var(--text-muted, #9B9690)',
                        }}
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* List items */}
              <div className="flex-1 overflow-y-auto">
                {activeItems.length === 0 ? (
                  <div className="p-6 text-center">
                    <div className="text-2xl mb-1">&#10024;</div>
                    <p className="text-xs font-medium">All clear</p>
                  </div>
                ) : (
                  activeItems.map((item) => {
                    const typeColor = item.type === 'support' ? '#6B8FBF' : 'var(--accent, #9B7ED8)';
                    const isSel = selectedSampleId === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setSelectedSampleId(item.id)}
                        className="w-full text-left transition-all"
                        style={{
                          padding: '10px 12px',
                          background: isSel ? 'var(--accent-light, #F0EBFF)' : 'transparent',
                          cursor: 'pointer',
                          border: 'none',
                          borderBottom: '1px solid var(--border, #E5E1DB)',
                          borderLeft: `3px solid ${typeColor}`,
                          display: 'block',
                          opacity: actingId === item.id ? 0.4 : 1,
                          transition: 'opacity 0.2s',
                        }}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className="flex-shrink-0 rounded-full"
                            style={{ width: 6, height: 6, background: 'var(--accent, #9B7ED8)' }}
                          />
                          <span className="text-[10px] font-semibold flex-1 truncate" style={{ color: 'var(--text-muted, #9B9690)' }}>
                            {item.projectName}
                          </span>
                          <span className="text-[10px]" style={{ color: 'var(--text-muted, #9B9690)', opacity: 0.7 }}>
                            {item.time}
                          </span>
                        </div>
                        <div className="pl-[14px]">
                          <span
                            className="text-[9px] font-medium px-1.5 py-0.5 rounded-full inline-block mb-0.5"
                            style={{
                              background: item.type === 'support' ? '#F0F4F9' : '#F0EBFF',
                              color: item.type === 'support' ? '#6B8FBF' : '#7C3AED',
                            }}
                          >
                            {item.category}
                          </span>
                          <p className="text-[12px] leading-snug truncate" style={{ fontWeight: 600 }}>
                            {item.text}
                          </p>
                          <span className="text-[10px]" style={{ color: 'var(--text-muted, #9B9690)' }}>
                            {item.type === 'support' ? 'Support' : 'Feedback'}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Footer */}
              <div style={{ padding: '6px 12px', borderTop: '1px solid var(--border, #E5E1DB)', background: 'rgba(250, 248, 245, 0.5)' }}>
                <span className="text-[10px]" style={{ color: 'var(--text-muted, #9B9690)' }}>
                  {activeItems.length} {activeItems.length === 1 ? 'item' : 'items'}
                </span>
              </div>
            </div>

            {/* Right: detail panel */}
            <div className="flex-1 flex flex-col overflow-hidden" style={{ background: 'var(--bg, #FAF8F5)' }}>
              {!selectedSample ? (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-3xl mb-2" style={{ opacity: 0.3 }}>
                      <svg width="40" height="40" viewBox="0 0 48 48" fill="none">
                        <rect x="4" y="10" width="40" height="28" rx="4" stroke="var(--text-muted, #9B9690)" strokeWidth="2" />
                        <path d="M4 18L24 30L44 18" stroke="var(--text-muted, #9B9690)" strokeWidth="2" />
                      </svg>
                    </div>
                    <p className="text-xs" style={{ color: 'var(--text-muted, #9B9690)' }}>
                      Select an item to view details
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Detail header */}
                  <div className="flex items-center gap-2 px-4 py-3" style={{ borderBottom: '1px solid var(--border, #E5E1DB)', background: 'var(--card-bg, #fff)' }}>
                    <span
                      className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                      style={{
                        background: selectedSample.type === 'support' ? '#F0F4F9' : '#F0EBFF',
                        color: selectedSample.type === 'support' ? '#6B8FBF' : '#7C3AED',
                      }}
                    >
                      {selectedSample.type === 'support' ? 'Support' : 'Feedback'}
                    </span>
                    <span
                      className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                      style={{ background: '#F0EBFF', color: '#7C3AED' }}
                    >
                      {selectedSample.category}
                    </span>
                    <span className="text-[10px] ml-auto" style={{ color: 'var(--text-muted, #9B9690)' }}>
                      {selectedSample.time}
                    </span>
                  </div>

                  {/* Detail body */}
                  <div className="flex-1 overflow-y-auto p-4">
                    <div className="mb-4">
                      <div className="flex items-center gap-2 mb-3">
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold"
                          style={{ background: 'var(--accent-light, #F0EBFF)', color: '#9B7ED8' }}
                        >
                          {selectedSample.from[0]}
                        </div>
                        <div>
                          <span className="text-[12px] font-medium">{selectedSample.from}</span>
                        </div>
                      </div>
                      <div
                        className="text-[13px] leading-relaxed rounded-xl px-4 py-3"
                        style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border, #E5E1DB)' }}
                      >
                        {selectedSample.text}
                      </div>
                    </div>
                  </div>

                  {/* Action bar */}
                  <div
                    className="flex items-center gap-2 px-4 py-3"
                    style={{ borderTop: '1px solid var(--border, #E5E1DB)', background: 'var(--card-bg, #fff)' }}
                  >
                    <button
                      onClick={() => { dismissItem(selectedSample.id); setSelectedSampleId(null); }}
                      disabled={actingId === selectedSample.id}
                      className="px-4 py-2 rounded-lg text-[12px] font-medium flex items-center gap-1.5"
                      style={{
                        background: 'var(--bg, #FAF8F5)',
                        border: '1px solid var(--border, #E5E1DB)',
                        cursor: 'pointer',
                        color: 'var(--text-muted, #9B9690)',
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.3" />
                        <path d="M4.5 7.5L6 9L9.5 5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      Dismiss
                    </button>
                    <button
                      onClick={() => { claimItem(selectedSample.id); setSelectedSampleId(null); }}
                      disabled={actingId === selectedSample.id}
                      className="px-4 py-2 rounded-lg text-[12px] font-medium text-white flex items-center gap-1.5"
                      style={{ background: '#9B7ED8', border: 'none', cursor: 'pointer' }}
                    >
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M7 1v5M4.5 3.5L7 6l2.5-2.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M2 8v3a1 1 0 001 1h8a1 1 0 001-1V8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                      </svg>
                      Claim
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Finish button — only shows after claim + dismiss */}
          {canFinish && (
            <button
              onClick={finishOnboarding}
              disabled={completing}
              className="w-full py-3 mt-6 rounded-xl text-sm font-semibold text-white transition-all"
              style={{
                background: '#9B7ED8',
                border: 'none',
                cursor: 'pointer',
                opacity: completing ? 0.6 : 1,
              }}
            >
              {completing ? 'Setting up your dashboard...' : 'Finish Onboarding'}
            </button>
          )}
        </div>
        );
      })()}
    </div>
  );
}
