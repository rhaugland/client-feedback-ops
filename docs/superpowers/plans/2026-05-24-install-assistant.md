# AI Install Assistant Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an inline AI chat bar to the widgets page that helps non-technical team members install the Two Cents widget and troubleshoot issues, with streaming responses and actionable code snippets.

**Architecture:** A new streaming API route (`POST /api/v1/ai/install-help`) calls Claude Haiku with a focused system prompt containing project context and platform guides. A new `InstallAssistant` client component renders a chat bar with inline conversation thread above the existing widgets page content.

**Tech Stack:** Next.js 14 App Router, Anthropic SDK (`@anthropic-ai/sdk`), streaming responses via `ReadableStream`, React client component with Tailwind CSS

---

### Task 1: Create the streaming API route

**Files:**
- Create: `packages/backend/src/app/api/v1/ai/install-help/route.ts`

- [ ] **Step 1: Create the route file with session validation and request parsing**

```typescript
// packages/backend/src/app/api/v1/ai/install-help/route.ts
import { getSession } from '@/lib/auth';
import Anthropic from '@anthropic-ai/sdk';
import { NextRequest } from 'next/server';

interface ProjectContext {
  name: string;
  apiKeyPublic: string;
  hasFeedback: boolean;
}

interface HistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

function buildSystemPrompt(projects: ProjectContext[]): string {
  const projectList = projects
    .map(
      (p) =>
        `- "${p.name}" — API key: ${p.apiKeyPublic} — ${p.hasFeedback ? 'Widget is active (feedback received)' : 'Not yet installed (no feedback received)'}`
    )
    .join('\n');

  return `You are a friendly installation assistant for the Two Cents feedback widget. You help non-technical team members add the widget to their websites and troubleshoot issues.

PERSONALITY:
- Be extremely patient and use simple language. Never use jargon.
- Say "the small piece of code" instead of "the script tag"
- Say "paste it right before the </body> line" instead of "inject it into the DOM"
- Give ONE step at a time, then ask "Done? Ready for the next step?"

THE USER'S PROJECTS:
${projectList}

If the user has multiple projects and hasn't specified which one, ask them to pick one first.

INSTALLATION — THE WIDGET CODE:
The widget is a single line of code the user pastes into their website. For a project with API key "pub_XXXXX", the code is:

<script src="${process.env.NEXT_PUBLIC_APP_URL || 'https://two-cents-xi.vercel.app'}/v1/widget.js" data-key="pub_XXXXX"></script>

Always use the user's REAL API key from the project list above — never show a placeholder.

PLATFORM GUIDES:

**HTML / Static website:**
1. Open the main HTML file (usually called index.html)
2. Find the </body> line near the bottom
3. Paste the widget code on the line right above </body>
4. Save the file and refresh the page

**React:**
1. Open the main layout file (usually src/App.js or src/App.tsx)
2. Add this inside the component, after any existing code:
\`\`\`jsx
useEffect(() => {
  const s = document.createElement('script');
  s.src = '${process.env.NEXT_PUBLIC_APP_URL || 'https://two-cents-xi.vercel.app'}/v1/widget.js';
  s.setAttribute('data-key', 'THE_API_KEY');
  document.body.appendChild(s);
  return () => { document.body.removeChild(s); };
}, []);
\`\`\`
3. Make sure \`import { useEffect } from 'react'\` is at the top of the file

**Next.js:**
1. Open app/layout.tsx (or pages/_app.tsx for older Next.js)
2. Add this import at the top: \`import Script from 'next/script'\`
3. Add this inside the <body> tag: \`<Script src="URL/v1/widget.js" data-key="THE_API_KEY" strategy="afterInteractive" />\`

**WordPress:**
1. Go to your WordPress admin dashboard
2. Navigate to Appearance > Theme Editor (or Theme File Editor)
3. Click on "footer.php" in the file list on the right
4. Find the </body> line and paste the widget code right above it
5. Click "Update File"
Alternatively: Use a plugin like "Insert Headers and Footers" — paste the code in the "Footer" section

**Squarespace:**
1. Go to Settings > Advanced > Code Injection
2. Paste the widget code in the "Footer" box
3. Click Save

**Webflow:**
1. Go to Project Settings > Custom Code
2. Paste the widget code in the "Footer Code" box
3. Click Save Changes, then publish your site

**Replit:**
1. Open the index.html file in your Replit project
2. Find the </body> tag
3. Paste the widget code on the line above it
4. The preview will refresh automatically

TROUBLESHOOTING:
- "Nothing shows up" -> Ask: Did you save the file and refresh the page? Is the code inside the <body> tag, not the <head>?
- "I see an error" -> Ask them to share the error message. Common: wrong API key, typo in the code, pasted it in the wrong place
- "It shows but looks wrong" -> That's a customization question — tell them to use the "Make It Yours" section on this same page
- "How do I know it's working?" -> Tell them to click the "Test Connection" button on this page, or submit a test feedback through the widget and check the dashboard inbox

SCOPE:
You ONLY help with installing the widget and troubleshooting installation issues. If asked about anything else (colors, feedback management, billing, etc.), say: "I'm best at helping with widget installation! For that, check out the other sections in your dashboard."

FORMAT:
- Use markdown for formatting
- Always wrap code in fenced code blocks with the language specified
- Keep responses concise — a few sentences max per step
- Use bold for important actions`;
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  if (!process.env.MORPHEUS_API_KEY) {
    return new Response(JSON.stringify({ error: 'AI not configured' }), { status: 503 });
  }

  const body = await req.json();
  const { message, history, projects } = body as {
    message: string;
    history: HistoryMessage[];
    projects: ProjectContext[];
  };

  if (!message?.trim()) {
    return new Response(JSON.stringify({ error: 'Message required' }), { status: 400 });
  }

  // Cap history to last 10 pairs (20 messages)
  const trimmedHistory = (history || []).slice(-20);

  const systemPrompt = buildSystemPrompt(projects || []);

  const messages = [
    ...trimmedHistory.map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    })),
    { role: 'user' as const, content: message },
  ];

  try {
    const client = new Anthropic({ apiKey: process.env.MORPHEUS_API_KEY });

    const stream = client.messages.stream({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      system: systemPrompt,
      messages,
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const event of stream) {
            if (
              event.type === 'content_block_delta' &&
              event.delta.type === 'text_delta'
            ) {
              controller.enqueue(encoder.encode(event.delta.text));
            }
          }
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Transfer-Encoding': 'chunked',
        'Cache-Control': 'no-cache',
      },
    });
  } catch (err) {
    console.error('Install help AI error:', err);
    return new Response(JSON.stringify({ error: 'AI request failed' }), { status: 500 });
  }
}
```

- [ ] **Step 2: Verify the build passes**

Run: `cd packages/backend && pnpm build`
Expected: Build succeeds with no errors

- [ ] **Step 3: Commit**

```bash
git add packages/backend/src/app/api/v1/ai/install-help/route.ts
git commit -m "feat: add streaming AI install-help API route"
```

---

### Task 2: Create the InstallAssistant client component

**Files:**
- Create: `packages/backend/src/app/dashboard/install-assistant.tsx`

- [ ] **Step 1: Create the component with chat bar, streaming, and markdown rendering**

```typescript
// packages/backend/src/app/dashboard/install-assistant.tsx
'use client';

import { useState, useRef, useEffect } from 'react';

interface Project {
  id: string;
  name: string;
  apiKeyPublic: string;
  hasFeedback: boolean;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="absolute top-2 right-2 text-[10px] font-medium px-2 py-1 rounded"
      style={{
        background: copied ? 'var(--pill-green-bg, #F0F5F2)' : 'var(--bg, #fff)',
        color: copied ? 'var(--pill-green-text, #6B9E7D)' : 'var(--text-muted)',
        border: '1px solid var(--border)',
        cursor: 'pointer',
      }}
    >
      {copied ? 'Copied!' : 'Copy'}
    </button>
  );
}

function renderMarkdown(text: string) {
  const parts: React.ReactNode[] = [];
  const lines = text.split('\n');
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    // Fenced code block
    if (lines[i].startsWith('```')) {
      const lang = lines[i].slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing ```
      const code = codeLines.join('\n');
      parts.push(
        <div key={key++} className="relative my-2">
          <CopyButton text={code} />
          <pre
            className="text-[12px] rounded-lg overflow-x-auto"
            style={{
              background: 'var(--bg, #f5f5f5)',
              border: '1px solid var(--border)',
              padding: '12px 14px',
              paddingRight: 60,
              fontFamily: 'monospace',
              lineHeight: 1.5,
            }}
          >
            <code>{code}</code>
          </pre>
        </div>
      );
      continue;
    }

    // Regular line — process inline markdown
    const line = lines[i];
    if (line.trim() === '') {
      parts.push(<div key={key++} style={{ height: 8 }} />);
    } else {
      // Process bold, inline code, and plain text
      const inlineParts: React.ReactNode[] = [];
      const regex = /(\*\*(.+?)\*\*|`([^`]+)`)/g;
      let lastIndex = 0;
      let match;
      let ik = 0;
      while ((match = regex.exec(line)) !== null) {
        if (match.index > lastIndex) {
          inlineParts.push(line.slice(lastIndex, match.index));
        }
        if (match[2]) {
          inlineParts.push(<strong key={ik++}>{match[2]}</strong>);
        } else if (match[3]) {
          inlineParts.push(
            <code
              key={ik++}
              className="text-[12px] px-1.5 py-0.5 rounded"
              style={{ background: 'var(--bg, #f5f5f5)', fontFamily: 'monospace' }}
            >
              {match[3]}
            </code>
          );
        }
        lastIndex = match.index + match[0].length;
      }
      if (lastIndex < line.length) {
        inlineParts.push(line.slice(lastIndex));
      }
      parts.push(
        <p key={key++} className="text-[13px] leading-relaxed" style={{ margin: 0 }}>
          {inlineParts}
        </p>
      );
    }
    i++;
  }
  return parts;
}

export function InstallAssistant({ projects }: { projects: Project[] }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll thread to bottom when messages change
  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [messages]);

  async function send() {
    const text = input.trim();
    if (!text || streaming) return;

    setError(null);
    setInput('');
    const userMsg: ChatMessage = { role: 'user', content: text };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setStreaming(true);

    try {
      const projectContext = projects.map((p) => ({
        name: p.name,
        apiKeyPublic: p.apiKeyPublic,
        hasFeedback: p.hasFeedback,
      }));

      // Send only the last 20 messages as history (10 pairs)
      const history = updatedMessages.slice(-20, -1);

      const res = await fetch('/api/v1/ai/install-help', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history,
          projects: projectContext,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Request failed');
      }

      // Stream the response
      const reader = res.body?.getReader();
      if (!reader) throw new Error('No response stream');

      const decoder = new TextDecoder();
      let assistantContent = '';

      // Add empty assistant message to fill in
      setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        assistantContent += decoder.decode(value, { stream: true });
        const snapshot = assistantContent;
        setMessages((prev) => {
          const next = [...prev];
          next[next.length - 1] = { role: 'assistant', content: snapshot };
          return next;
        });
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong — try again');
    } finally {
      setStreaming(false);
      inputRef.current?.focus();
    }
  }

  function clear() {
    setMessages([]);
    setError(null);
    setInput('');
  }

  return (
    <div className="mb-6">
      {/* Chat bar */}
      <div
        className="flex items-center gap-2 rounded-xl"
        style={{
          padding: '10px 16px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
        }}
      >
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" style={{ flexShrink: 0, opacity: 0.5 }}>
          <circle cx="9" cy="9" r="7.5" stroke="var(--accent)" strokeWidth="1.5" />
          <path d="M9 5.5v4M9 12h.01" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              send();
            }
          }}
          disabled={streaming}
          placeholder="Ask me anything about installing your widget..."
          className="flex-1 text-sm"
          style={{
            border: 'none',
            outline: 'none',
            background: 'transparent',
            color: 'var(--text)',
            fontFamily: 'inherit',
          }}
        />
        {messages.length > 0 && !streaming && (
          <button
            onClick={clear}
            className="text-[11px] font-medium px-2.5 py-1 rounded-lg"
            style={{
              background: 'none',
              border: '1px solid var(--border)',
              color: 'var(--text-muted)',
              cursor: 'pointer',
            }}
          >
            Clear
          </button>
        )}
        <button
          onClick={send}
          disabled={!input.trim() || streaming}
          className="px-3 py-1.5 rounded-lg text-sm font-medium text-white flex items-center gap-1.5"
          style={{
            background: input.trim() && !streaming ? 'var(--accent)' : 'var(--border)',
            border: 'none',
            cursor: input.trim() && !streaming ? 'pointer' : 'default',
            opacity: streaming ? 0.6 : 1,
          }}
        >
          {streaming ? (
            <span className="text-[11px]">...</span>
          ) : (
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M1 7h10M8 4l3 3-3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
      </div>

      {/* Conversation thread */}
      {messages.length > 0 && (
        <div
          ref={threadRef}
          className="mt-3 flex flex-col gap-3 overflow-y-auto rounded-xl"
          style={{
            maxHeight: 400,
            padding: '16px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
          }}
        >
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className="flex"
              style={{ justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}
            >
              <div
                className="rounded-xl"
                style={{
                  maxWidth: '85%',
                  padding: '10px 14px',
                  background:
                    msg.role === 'user' ? 'var(--accent)' : 'var(--bg, #f5f5f5)',
                  color: msg.role === 'user' ? '#fff' : 'var(--text)',
                  border: msg.role === 'user' ? 'none' : '1px solid var(--border)',
                }}
              >
                {msg.role === 'user' ? (
                  <p className="text-[13px]" style={{ margin: 0 }}>
                    {msg.content}
                  </p>
                ) : msg.content ? (
                  renderMarkdown(msg.content)
                ) : (
                  <span
                    className="text-[13px] inline-block"
                    style={{ color: 'var(--text-muted)', opacity: 0.6 }}
                  >
                    Thinking...
                  </span>
                )}
              </div>
            </div>
          ))}
          {error && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ background: 'var(--pill-red-bg, #FAEDEB)' }}>
              <span className="text-[12px]" style={{ color: 'var(--pill-red-text, #C07A6E)' }}>
                {error}
              </span>
              <button
                onClick={send}
                className="text-[11px] font-medium px-2 py-1 rounded"
                style={{
                  background: 'var(--bg, #fff)',
                  border: '1px solid var(--border)',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                }}
              >
                Retry
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify the build passes**

Run: `cd packages/backend && pnpm build`
Expected: Build succeeds with no errors

- [ ] **Step 3: Commit**

```bash
git add packages/backend/src/app/dashboard/install-assistant.tsx
git commit -m "feat: add InstallAssistant chat bar component"
```

---

### Task 3: Wire InstallAssistant into the widgets page

**Files:**
- Modify: `packages/backend/src/app/dashboard/widgets/page.tsx`

- [ ] **Step 1: Import InstallAssistant and pass project data**

Replace the entire content of `packages/backend/src/app/dashboard/widgets/page.tsx` with:

```typescript
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { WidgetsTabContent } from '../widgets-tab-content';
import { InstallAssistant } from '../install-assistant';

export default async function WidgetsPage({ searchParams }: { searchParams: { project?: string; view?: string } }) {
  const params = await searchParams;
  const session = await getSession();
  if (!session) return null;

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    include: { project: true },
    orderBy: { project: { createdAt: 'asc' } },
  });

  if (memberships.length === 0) {
    return (
      <div>
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            Install Widgets
          </h1>
        </div>
        <div className="card p-12 text-center">
          <div className="text-5xl mb-4">{'\u{1F4E6}'}</div>
          <h2 className="text-xl font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            No projects yet
          </h2>
          <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
            Create a project to start adding the Two Cents widget to your apps.
          </p>
        </div>
      </div>
    );
  }

  // Check which projects have received at least one feedback (widget is "active")
  const projectIds = memberships.map((m) => m.projectId);
  const feedbackCounts = await db.feedback.groupBy({
    by: ['projectId'],
    where: { projectId: { in: projectIds } },
    _count: { id: true },
  });
  const countMap: Record<string, number> = {};
  for (const fc of feedbackCounts) {
    countMap[fc.projectId] = fc._count.id;
  }

  const selectedProjectId = params.project || null;

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://two-cents-xi.vercel.app';

  // Serialize project data for client component
  const serializedProjects = memberships.map((m) => ({
    id: m.project.id,
    name: m.project.name,
    apiKeyPublic: m.project.apiKeyPublic,
    apiKeySecret: m.project.apiKeySecret,
    widgetShape: (m.project.widgetShape as string) || 'pill',
    widgetColors: (m.project.widgetColors as { accent: string; bg: string; text: string }) || { accent: '#9B7ED8', bg: '#ffffff', text: '#1a1a1a' },
    widgetModes: (() => {
      const raw = (m.project.widgetModes as { feedback?: boolean; support?: boolean; fanmail?: boolean; client?: boolean }) || {};
      return { feedback: raw.feedback !== false, support: raw.support !== false, fanmail: raw.fanmail !== false, client: raw.client === true };
    })(),
    feedbackCount: countMap[m.project.id] || 0,
  }));

  // Project data for the AI assistant (lightweight — no secrets)
  const assistantProjects = serializedProjects.map((p) => ({
    id: p.id,
    name: p.name,
    apiKeyPublic: p.apiKeyPublic,
    hasFeedback: p.feedbackCount > 0,
  }));

  return (
    <div>
      <InstallAssistant projects={assistantProjects} />
      <WidgetsTabContent
        projects={serializedProjects}
        selectedProjectId={selectedProjectId}
        appUrl={appUrl}
        initialView={params.view === 'costs' ? 'costs' : 'widgets'}
      />
    </div>
  );
}
```

- [ ] **Step 2: Verify the build passes**

Run: `cd packages/backend && pnpm build`
Expected: Build succeeds with no errors. The `/dashboard/widgets` page should now render with the AI assistant bar above the existing tabs.

- [ ] **Step 3: Manual test**

1. Navigate to `/dashboard/widgets` in the browser
2. Verify the chat bar appears at the top with placeholder text "Ask me anything about installing your widget..."
3. Type "How do I install the widget on my Squarespace site?" and press Enter
4. Verify the response streams in token-by-token with Squarespace-specific steps
5. Verify code blocks have a "Copy" button
6. Verify the "Clear" button resets the conversation
7. Verify the input is disabled while streaming

- [ ] **Step 4: Commit**

```bash
git add packages/backend/src/app/dashboard/widgets/page.tsx
git commit -m "feat: wire InstallAssistant into widgets page"
```
