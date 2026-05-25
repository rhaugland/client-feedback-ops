# Client Portal Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the three-page client portal (My Dashboard, Roadmap, Changelog) with a single swipeable weekly book that shows AI-generated summaries and ticket tracking.

**Architecture:** One route (`/my/[key]`) with a server component that fetches project metadata and calculates the week range, and a client component (`portal-book.tsx`) that handles swipe gestures, fetches AI summaries on-demand, and renders the ticket tracking banner. Two new API routes handle summary generation and ticket status lookup.

**Tech Stack:** Next.js 14 App Router, Anthropic SDK (Claude Haiku streaming), Prisma/PostgreSQL, CSS transforms for swipe animation, touch events API.

---

### Context for all tasks

**Existing codebase patterns:**
- Streaming AI: `packages/backend/src/app/api/v1/ai/install-help/route.ts` — uses `client.messages.stream()` with `ReadableStream`, `TextEncoder`, and `content_block_delta` events. Anthropic client instantiated at module scope.
- Portal pages render full `<html>` documents (not Next.js layout) with inline `<style>` tags. Font: DM Sans from Google Fonts. Colors: cream `#FAF8F5`, borders `#EDE9E4`, text `#2D2A26`, muted `#8A8580`.
- Project lookup by `apiKeyPublic` with `notFound()` on miss.
- `PortalTracker` component tracks page views via `/api/v1/portal/view`.
- DB: `ActivityLog` model with `action: "stage_changed"`, `details: { fromStage, toStage, itemPreview }`, indexed on `[projectId, createdAt]`. `Feedback` model has `replyToken` (unique, nullable), `stage`, `responses` (JSON with `primary`, `changelog`, `roadmap` fields), `createdAt`.

**Portal view tracking valid pages:** Currently `['dashboard', 'roadmap', 'changelog']`. The `portal/view` route validates against this list. We'll update it to accept `'book'` as a valid page.

---

### Task 1: Ticket Status API Route

**Files:**
- Create: `packages/backend/src/app/api/v1/portal/ticket-status/route.ts`

This is a standalone GET endpoint with no dependencies on other new code.

- [ ] **Step 1: Create the ticket status route**

```typescript
// packages/backend/src/app/api/v1/portal/ticket-status/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

const STAGE_LABELS: Record<string, string> = {
  pondering: "We're thinking about this",
  asking: 'We have a question about this',
  working: "We're working on this right now",
  completed: 'This is done!',
};

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token');
  if (!token || token.length > 100) {
    return NextResponse.json({ error: 'Missing or invalid token' }, { status: 400 });
  }

  const feedback = await db.feedback.findUnique({
    where: { replyToken: token },
    select: {
      id: true,
      projectId: true,
      stage: true,
      responses: true,
    },
  });

  if (!feedback) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const responses = feedback.responses as { primary?: string; changelog?: string } | null;
  const message = (responses?.primary || '').slice(0, 100);
  const stage = feedback.stage || 'pondering';
  const stageLabel = STAGE_LABELS[stage] || STAGE_LABELS.pondering;
  const changelogResponse = responses?.changelog || null;

  // If completed, not in queue
  if (stage === 'completed') {
    return NextResponse.json({
      message,
      position: 0,
      total: 0,
      stage,
      stageLabel,
      changelogResponse,
    });
  }

  // Count non-completed items for this project, ordered by createdAt
  const queueItems = await db.feedback.findMany({
    where: {
      projectId: feedback.projectId,
      stage: { notIn: ['completed'] },
      // Only count items that have a stage (are being tracked)
      NOT: { stage: null },
    },
    select: { id: true },
    orderBy: { createdAt: 'asc' },
  });

  const total = queueItems.length;
  const position = queueItems.findIndex((item) => item.id === feedback.id) + 1;

  return NextResponse.json({
    message,
    position: position || total, // fallback if not found in queue
    total,
    stage,
    stageLabel,
    changelogResponse,
  });
}
```

- [ ] **Step 2: Verify the route compiles**

Run from `packages/backend`:
```bash
pnpm build
```
Expected: Build succeeds with no errors.

- [ ] **Step 3: Manual test**

Start the dev server and test with curl:
```bash
# Get a replyToken from the database first:
# npx prisma studio (or check DB)

# Test with valid token:
curl http://localhost:3000/api/v1/portal/ticket-status?token=<valid-reply-token>
# Expected: JSON with message, position, total, stage, stageLabel

# Test with missing token:
curl http://localhost:3000/api/v1/portal/ticket-status
# Expected: 400 { error: "Missing or invalid token" }

# Test with fake token:
curl http://localhost:3000/api/v1/portal/ticket-status?token=fake123
# Expected: 404 { error: "Not found" }
```

- [ ] **Step 4: Commit**

```bash
git add packages/backend/src/app/api/v1/portal/ticket-status/route.ts
git commit -m "feat: add ticket status API for client portal tracking"
```

---

### Task 2: Weekly Summary API Route

**Files:**
- Create: `packages/backend/src/app/api/v1/portal/weekly-summary/route.ts`

This streams an AI-generated summary for a given project + week. Pattern follows `install-help/route.ts`.

- [ ] **Step 1: Create the weekly summary route**

```typescript
// packages/backend/src/app/api/v1/portal/weekly-summary/route.ts
import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { db } from '@/lib/db';

const client = process.env.MORPHEUS_API_KEY
  ? new Anthropic({ apiKey: process.env.MORPHEUS_API_KEY })
  : null;

function getWeekRange(weekStart: string): { start: Date; end: Date } | null {
  const date = new Date(weekStart + 'T00:00:00Z');
  if (isNaN(date.getTime())) return null;
  // Ensure it's a Monday
  if (date.getUTCDay() !== 1) return null;
  const end = new Date(date);
  end.setUTCDate(end.getUTCDate() + 7);
  return { start: date, end };
}

interface ChangeItem {
  text: string;
  fromStage: string | null;
  toStage: string;
}

function buildPrompt(
  projectName: string,
  shipped: ChangeItem[],
  inProgress: ChangeItem[],
  considering: ChangeItem[],
  newSubmissions: string[],
): string {
  let dataSection = '';

  if (shipped.length > 0) {
    dataSection += '\nSHIPPED/COMPLETED THIS WEEK:\n';
    dataSection += shipped.map((i) => `- ${i.text}`).join('\n');
  }
  if (inProgress.length > 0) {
    dataSection += '\nSTARTED WORKING ON THIS WEEK:\n';
    dataSection += inProgress.map((i) => `- ${i.text}`).join('\n');
  }
  if (considering.length > 0) {
    dataSection += '\nNOW CONSIDERING THIS WEEK:\n';
    dataSection += considering.map((i) => `- ${i.text}`).join('\n');
  }
  if (newSubmissions.length > 0) {
    dataSection += '\nNEW FEEDBACK RECEIVED THIS WEEK:\n';
    dataSection += newSubmissions.map((s) => `- ${s}`).join('\n');
  }

  return dataSection;
}

const SYSTEM_PROMPT = `You are a friendly project update writer for a software team. You write weekly summaries that even a middle schooler could understand.

Rules:
- Write in "we" voice, speaking as the team
- Use simple, everyday language. No technical jargon. No words like "deployed", "implemented", "resolved", "iteration", "infrastructure".
- Instead say things like "finished", "fixed", "started working on", "thinking about", "built", "added"
- Start with a short paragraph (2-3 sentences) summarizing the overall week
- Then list bullet points grouped under bold headers: **Shipped**, **In progress**, **Now considering**
- Only include sections that have items. Skip empty sections.
- Each bullet should be ONE simple sentence
- Do NOT mention feedback IDs, categories, stages, or any internal labels
- Do NOT add introductions or sign-offs
- Keep it warm and human. Like you're telling a friend what you worked on this week.
- Use markdown formatting (bold headers, bullet points)`;

export async function POST(req: NextRequest) {
  let body: { projectKey?: string; weekStart?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { projectKey, weekStart } = body;
  if (!projectKey || !weekStart) {
    return NextResponse.json({ error: 'Missing projectKey or weekStart' }, { status: 400 });
  }

  if (typeof projectKey !== 'string' || projectKey.length > 100) {
    return NextResponse.json({ error: 'Invalid projectKey' }, { status: 400 });
  }

  const range = getWeekRange(weekStart);
  if (!range) {
    return NextResponse.json({ error: 'Invalid weekStart — must be a Monday date (YYYY-MM-DD)' }, { status: 400 });
  }

  const project = await db.project.findUnique({
    where: { apiKeyPublic: projectKey },
    select: { id: true, name: true },
  });

  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  // Query ActivityLog for stage changes this week
  const activityLogs = await db.activityLog.findMany({
    where: {
      projectId: project.id,
      action: 'stage_changed',
      createdAt: { gte: range.start, lt: range.end },
    },
    select: {
      feedbackId: true,
      details: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  // Query new feedback items created this week
  const newFeedback = await db.feedback.findMany({
    where: {
      projectId: project.id,
      createdAt: { gte: range.start, lt: range.end },
    },
    select: {
      id: true,
      responses: true,
    },
    orderBy: { createdAt: 'asc' },
    take: 50,
  });

  // Deduplicate: use the LAST stage change per feedback item (most recent state)
  const lastChangePerItem = new Map<string, { fromStage: string | null; toStage: string; text: string }>();
  for (const log of activityLogs) {
    const details = log.details as { fromStage?: string; toStage?: string; itemPreview?: string } | null;
    if (!details?.toStage) continue;
    const feedbackId = log.feedbackId || '';
    lastChangePerItem.set(feedbackId, {
      fromStage: details.fromStage || null,
      toStage: details.toStage,
      text: (details.itemPreview || '').slice(0, 200),
    });
  }

  // Categorize changes
  const shipped: ChangeItem[] = [];
  const inProgress: ChangeItem[] = [];
  const considering: ChangeItem[] = [];

  for (const change of lastChangePerItem.values()) {
    if (change.toStage === 'completed') {
      shipped.push(change);
    } else if (change.toStage === 'working') {
      inProgress.push(change);
    } else if (change.toStage === 'pondering' || change.toStage === 'asking') {
      considering.push(change);
    }
  }

  // New submissions (exclude ones that already appear in stage changes)
  const changedIds = new Set(lastChangePerItem.keys());
  const newSubmissions = newFeedback
    .filter((f) => !changedIds.has(f.id))
    .map((f) => ((f.responses as { primary?: string } | null)?.primary || '').slice(0, 200))
    .filter((text) => text.length > 0);

  const hasActivity = shipped.length > 0 || inProgress.length > 0 || considering.length > 0 || newSubmissions.length > 0;

  // Empty week — return static message without calling AI
  if (!hasActivity) {
    return new Response(
      'Quiet week — nothing new to report, but we\'ll have updates soon!',
      {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      },
    );
  }

  // No API key — return raw bullet points without AI
  if (!client) {
    const dataSection = buildPrompt(project.name, shipped, inProgress, considering, newSubmissions);
    return new Response(
      `Here\'s what happened this week:\n${dataSection}`,
      {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      },
    );
  }

  const dataSection = buildPrompt(project.name, shipped, inProgress, considering, newSubmissions);
  const userMessage = `Write a weekly update summary for the project "${project.name}". Here is what happened this week:\n${dataSection}`;

  try {
    const stream = client.messages.stream({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMessage }],
    });

    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            if (
              chunk.type === 'content_block_delta' &&
              chunk.delta.type === 'text_delta'
            ) {
              controller.enqueue(new TextEncoder().encode(chunk.delta.text));
            }
          }
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(readable, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    console.error('Weekly summary AI stream failed:', err);
    return NextResponse.json({ error: 'AI service error' }, { status: 500 });
  }
}
```

- [ ] **Step 2: Verify the route compiles**

Run from `packages/backend`:
```bash
pnpm build
```
Expected: Build succeeds with no errors.

- [ ] **Step 3: Manual test**

```bash
# Test with a real project key and a Monday date:
curl -X POST http://localhost:3000/api/v1/portal/weekly-summary \
  -H 'Content-Type: application/json' \
  -d '{"projectKey":"<your-api-key>","weekStart":"2026-05-19"}'
# Expected: Streamed text summary (or "Quiet week..." if no activity)

# Test with invalid weekStart (not a Monday):
curl -X POST http://localhost:3000/api/v1/portal/weekly-summary \
  -H 'Content-Type: application/json' \
  -d '{"projectKey":"<your-api-key>","weekStart":"2026-05-20"}'
# Expected: 400 { error: "Invalid weekStart — must be a Monday date (YYYY-MM-DD)" }

# Test with missing fields:
curl -X POST http://localhost:3000/api/v1/portal/weekly-summary \
  -H 'Content-Type: application/json' \
  -d '{}'
# Expected: 400 { error: "Missing projectKey or weekStart" }
```

- [ ] **Step 4: Commit**

```bash
git add packages/backend/src/app/api/v1/portal/weekly-summary/route.ts
git commit -m "feat: add streaming weekly summary API for client portal"
```

---

### Task 3: Portal Book Client Component

**Files:**
- Create: `packages/backend/src/app/my/[key]/portal-book.tsx`

The swipeable book UI with ticket banner, weekly pages, markdown rendering, and swipe gestures.

- [ ] **Step 1: Create the portal-book component**

```tsx
// packages/backend/src/app/my/[key]/portal-book.tsx
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

interface TicketStatus {
  message: string;
  position: number;
  total: number;
  stage: string;
  stageLabel: string;
  changelogResponse: string | null;
}

interface PortalBookProps {
  project: { name: string; logoUrl: string | null };
  accent: string;
  apiKey: string;
  trackToken: string | null;
  weeks: string[]; // array of Monday dates, newest first: ["2026-05-19", "2026-05-12", ...]
}

export function PortalBook({ project, accent, apiKey, trackToken, weeks }: PortalBookProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [summaries, setSummaries] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState<Record<number, boolean>>({});
  const [errors, setErrors] = useState<Record<number, boolean>>({});
  const [ticket, setTicket] = useState<TicketStatus | null>(null);

  // Swipe state
  const [touchStartX, setTouchStartX] = useState(0);
  const [touchDeltaX, setTouchDeltaX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const totalWeeks = weeks.length;

  // Fetch ticket status
  useEffect(() => {
    if (!trackToken) return;
    fetch(`/api/v1/portal/ticket-status?token=${encodeURIComponent(trackToken)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => { if (data) setTicket(data); })
      .catch(() => {});
  }, [trackToken]);

  // Fetch summary for a week index
  const fetchSummary = useCallback(async (index: number) => {
    if (summaries[index] !== undefined || loading[index]) return;
    setLoading((prev) => ({ ...prev, [index]: true }));
    setErrors((prev) => ({ ...prev, [index]: false }));
    try {
      const res = await fetch('/api/v1/portal/weekly-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectKey: apiKey, weekStart: weeks[index] }),
      });
      if (!res.ok) throw new Error('Failed');
      const reader = res.body?.getReader();
      if (!reader) throw new Error('No reader');
      const decoder = new TextDecoder();
      let text = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        setSummaries((prev) => ({ ...prev, [index]: text }));
      }
      setSummaries((prev) => ({ ...prev, [index]: text }));
    } catch {
      setErrors((prev) => ({ ...prev, [index]: true }));
    } finally {
      setLoading((prev) => ({ ...prev, [index]: false }));
    }
  }, [summaries, loading, apiKey, weeks]);

  // Fetch current week on mount and when index changes
  useEffect(() => {
    fetchSummary(currentIndex);
  }, [currentIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  // Navigation
  function goTo(index: number) {
    if (index < 0 || index >= totalWeeks) return;
    setCurrentIndex(index);
  }

  // Keyboard navigation
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft') goTo(currentIndex + 1); // older
      if (e.key === 'ArrowRight') goTo(currentIndex - 1); // newer
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [currentIndex, totalWeeks]); // eslint-disable-line react-hooks/exhaustive-deps

  // Touch handlers for swipe
  function handleTouchStart(e: React.TouchEvent) {
    setTouchStartX(e.touches[0].clientX);
    setIsSwiping(true);
    setTouchDeltaX(0);
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (!isSwiping) return;
    const delta = e.touches[0].clientX - touchStartX;
    setTouchDeltaX(delta);
  }

  function handleTouchEnd() {
    if (!isSwiping) return;
    setIsSwiping(false);
    const threshold = (containerRef.current?.offsetWidth || 300) * 0.3;
    if (touchDeltaX > threshold) {
      // Swiped right = go forward (newer)
      goTo(currentIndex - 1);
    } else if (touchDeltaX < -threshold) {
      // Swiped left = go back (older)
      goTo(currentIndex + 1);
    }
    setTouchDeltaX(0);
  }

  // Format week label
  function weekLabel(index: number): string {
    if (index === 0) return 'This Week';
    const date = new Date(weeks[index] + 'T00:00:00Z');
    return `Week of ${date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}`;
  }

  // Render markdown-ish summary (bold, bullets, paragraphs)
  function renderSummary(text: string) {
    const lines = text.split('\n');
    const elements: React.ReactNode[] = [];
    let key = 0;

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        elements.push(<div key={key++} style={{ height: 12 }} />);
      } else if (trimmed.startsWith('**') && trimmed.endsWith('**')) {
        // Bold header
        elements.push(
          <h3 key={key++} style={{ fontSize: 16, fontWeight: 700, color: '#2D2A26', marginTop: 16, marginBottom: 8 }}>
            {trimmed.replace(/\*\*/g, '')}
          </h3>,
        );
      } else if (trimmed.startsWith('- ')) {
        // Bullet point
        const bulletText = trimmed.slice(2);
        elements.push(
          <div key={key++} style={{ display: 'flex', gap: 8, marginBottom: 6, paddingLeft: 4 }}>
            <span style={{ color: accent, fontWeight: 700, flexShrink: 0 }}>-</span>
            <span style={{ fontSize: 15, lineHeight: '1.6', color: '#3D3A36' }}>{bulletText}</span>
          </div>,
        );
      } else {
        // Paragraph text
        elements.push(
          <p key={key++} style={{ fontSize: 16, lineHeight: '1.7', color: '#3D3A36', marginBottom: 8 }}>
            {trimmed}
          </p>,
        );
      }
    }
    return elements;
  }

  const swipeOffset = isSwiping ? touchDeltaX : 0;

  return (
    <>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
          font-family: 'DM Sans', system-ui, sans-serif;
          background: #FAF8F5;
          color: #2D2A26;
          min-height: 100vh;
          overflow-x: hidden;
        }
        .pb-container { max-width: 640px; margin: 0 auto; padding: 32px 24px; min-height: 100vh; display: flex; flex-direction: column; }
        .pb-header { text-align: center; margin-bottom: 24px; flex-shrink: 0; }
        .pb-header-logo { height: 32px; margin-bottom: 10px; }
        .pb-header h1 { font-size: 22px; font-weight: 700; }

        .pb-ticket {
          border-radius: 12px; padding: 16px 20px; margin-bottom: 24px;
          background: #fff; border: 1px solid #EDE9E4; border-left: 4px solid ${accent};
          flex-shrink: 0;
        }
        .pb-ticket.completed { border-left-color: #6B9E7D; background: #F0F5F2; }
        .pb-ticket-message { font-size: 14px; color: #3D3A36; margin-bottom: 8px; font-style: italic; }
        .pb-ticket-meta { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
        .pb-ticket-position { font-size: 13px; font-weight: 600; color: ${accent}; }
        .pb-ticket-stage { font-size: 13px; color: #8A8580; }
        .pb-ticket-changelog { font-size: 13px; color: #6B9E7D; margin-top: 8px; }

        .pb-book-area {
          flex: 1; position: relative; overflow: hidden; touch-action: pan-y;
        }
        .pb-page {
          transition: ${isSwiping ? 'none' : 'transform 0.3s ease'};
          min-height: 300px;
        }
        .pb-week-label {
          font-size: 13px; font-weight: 600; text-transform: uppercase;
          letter-spacing: 1px; color: #8A8580; margin-bottom: 20px;
        }
        .pb-content {
          background: #fff; border-radius: 12px; padding: 28px 24px;
          border: 1px solid #EDE9E4; min-height: 200px;
          box-shadow: 0 1px 4px rgba(0,0,0,0.04);
        }

        .pb-nav {
          display: flex; align-items: center; justify-content: space-between;
          padding: 20px 0; flex-shrink: 0;
        }
        .pb-nav-btn {
          padding: 8px 16px; border-radius: 8px; border: 1px solid #EDE9E4;
          background: #fff; font-size: 13px; font-weight: 600; color: #3D3A36;
          cursor: pointer; font-family: inherit; transition: all 0.15s;
        }
        .pb-nav-btn:hover:not(:disabled) { border-color: ${accent}; color: ${accent}; }
        .pb-nav-btn:disabled { opacity: 0.3; cursor: default; }
        .pb-nav-indicator { font-size: 12px; color: #B0ACA7; }

        .pb-skeleton { animation: pulse 1.5s ease-in-out infinite; background: #EDE9E4; border-radius: 6px; }
        @keyframes pulse { 0%, 100% { opacity: 0.4; } 50% { opacity: 1; } }

        .pb-error { text-align: center; padding: 24px; }
        .pb-error p { font-size: 14px; color: #8A8580; margin-bottom: 12px; }
        .pb-retry-btn {
          padding: 8px 20px; border-radius: 8px; border: 1px solid ${accent};
          background: #fff; color: ${accent}; font-size: 13px; font-weight: 600;
          cursor: pointer; font-family: inherit;
        }
        .pb-retry-btn:hover { background: ${accent}; color: #fff; }

        .pb-footer { text-align: center; padding: 16px 0; font-size: 12px; color: #B0ACA7; flex-shrink: 0; }
        .pb-footer a { color: ${accent}; text-decoration: none; }
      `}</style>

      <div className="pb-container">
        {/* Header */}
        <div className="pb-header">
          {project.logoUrl && <img src={project.logoUrl} alt="" className="pb-header-logo" />}
          <h1>{project.name}</h1>
        </div>

        {/* Ticket tracking banner */}
        {ticket && (
          <div className={`pb-ticket${ticket.stage === 'completed' ? ' completed' : ''}`}>
            <div className="pb-ticket-message">&ldquo;{ticket.message}{ticket.message.length >= 100 ? '...' : ''}&rdquo;</div>
            <div className="pb-ticket-meta">
              {ticket.stage === 'completed' ? (
                <span className="pb-ticket-position" style={{ color: '#6B9E7D' }}>Done!</span>
              ) : (
                <span className="pb-ticket-position">You&rsquo;re #{ticket.position} of {ticket.total} in line</span>
              )}
              <span className="pb-ticket-stage">{ticket.stageLabel}</span>
            </div>
            {ticket.stage === 'completed' && ticket.changelogResponse && (
              <div className="pb-ticket-changelog">{ticket.changelogResponse}</div>
            )}
          </div>
        )}

        {/* Swipeable book area */}
        <div
          ref={containerRef}
          className="pb-book-area"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div className="pb-page" style={{ transform: `translateX(${swipeOffset}px)` }}>
            <div className="pb-week-label">{weekLabel(currentIndex)}</div>
            <div className="pb-content">
              {loading[currentIndex] && !summaries[currentIndex] ? (
                // Skeleton loading
                <div>
                  <div className="pb-skeleton" style={{ height: 18, width: '90%', marginBottom: 12 }} />
                  <div className="pb-skeleton" style={{ height: 18, width: '75%', marginBottom: 12 }} />
                  <div className="pb-skeleton" style={{ height: 18, width: '60%', marginBottom: 24 }} />
                  <div className="pb-skeleton" style={{ height: 14, width: '40%', marginBottom: 12 }} />
                  <div className="pb-skeleton" style={{ height: 14, width: '80%', marginBottom: 8 }} />
                  <div className="pb-skeleton" style={{ height: 14, width: '70%', marginBottom: 8 }} />
                </div>
              ) : errors[currentIndex] ? (
                // Error state
                <div className="pb-error">
                  <p>We couldn&rsquo;t load this week&rsquo;s summary &mdash; try again.</p>
                  <button
                    className="pb-retry-btn"
                    onClick={() => {
                      setErrors((prev) => ({ ...prev, [currentIndex]: false }));
                      setSummaries((prev) => {
                        const next = { ...prev };
                        delete next[currentIndex];
                        return next;
                      });
                      fetchSummary(currentIndex);
                    }}
                  >
                    Retry
                  </button>
                </div>
              ) : summaries[currentIndex] !== undefined ? (
                // Rendered summary
                renderSummary(summaries[currentIndex])
              ) : null}
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="pb-nav">
          <button
            className="pb-nav-btn"
            disabled={currentIndex >= totalWeeks - 1}
            onClick={() => goTo(currentIndex + 1)}
          >
            &larr; Older
          </button>
          <span className="pb-nav-indicator">
            Week {totalWeeks - currentIndex} of {totalWeeks}
          </span>
          <button
            className="pb-nav-btn"
            disabled={currentIndex <= 0}
            onClick={() => goTo(currentIndex - 1)}
          >
            Newer &rarr;
          </button>
        </div>

        {/* Footer */}
        <div className="pb-footer">
          Powered by <a href="https://two-cents-xi.vercel.app">Two Cents</a>
        </div>
      </div>
    </>
  );
}
```

- [ ] **Step 2: Verify it compiles**

Run from `packages/backend`:
```bash
pnpm build
```
Expected: Build succeeds. (The component isn't mounted yet, but TypeScript checks pass.)

- [ ] **Step 3: Commit**

```bash
git add packages/backend/src/app/my/[key]/portal-book.tsx
git commit -m "feat: add swipeable portal book client component"
```

---

### Task 4: Rewrite Server Page & Wire Everything Together

**Files:**
- Rewrite: `packages/backend/src/app/my/[key]/page.tsx`
- Delete: `packages/backend/src/app/my/[key]/user-dashboard.tsx`
- Modify: `packages/backend/src/app/api/v1/portal/view/route.ts` (add 'book' to valid pages)

- [ ] **Step 1: Rewrite the server page**

Replace the entire contents of `packages/backend/src/app/my/[key]/page.tsx` with:

```tsx
// packages/backend/src/app/my/[key]/page.tsx
import { db } from '@/lib/db';
import { notFound } from 'next/navigation';
import { PortalBook } from './portal-book';
import { PortalTracker } from '@/app/portal-tracker';

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getUTCDay();
  const diff = day === 0 ? 6 : day - 1; // Monday = 0 offset
  d.setUTCDate(d.getUTCDate() - diff);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

function formatMonday(date: Date): string {
  return date.toISOString().split('T')[0];
}

function generateWeeks(projectCreatedAt: Date): string[] {
  const now = new Date();
  const currentMonday = getMonday(now);
  const firstMonday = getMonday(projectCreatedAt);

  const weeks: string[] = [];
  const cursor = new Date(currentMonday);
  while (cursor >= firstMonday) {
    weeks.push(formatMonday(cursor));
    cursor.setUTCDate(cursor.getUTCDate() - 7);
  }

  return weeks; // newest first
}

export default async function MyPortalPage({
  params,
  searchParams,
}: {
  params: { key: string };
  searchParams: { track?: string };
}) {
  const { key } = await params;
  const query = await searchParams;
  const trackToken = query.track || null;

  const project = await db.project.findUnique({
    where: { apiKeyPublic: key },
    select: {
      id: true,
      name: true,
      logoUrl: true,
      brandColors: true,
      createdAt: true,
    },
  });

  if (!project) notFound();

  const brandColors = (project.brandColors as { primary?: string } | null) || {};
  const accent = brandColors.primary || '#1A7F6D';

  const weeks = generateWeeks(project.createdAt);

  const internalKey = process.env.TC_INTERNAL_KEY;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://two-cents-xi.vercel.app';

  return (
    <html lang="en">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>{project.name} — Updates</title>
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <PortalTracker projectKey={key} page="book" />
        <PortalBook
          project={{ name: project.name, logoUrl: project.logoUrl }}
          accent={accent}
          apiKey={key}
          trackToken={trackToken}
          weeks={weeks}
        />
        {internalKey && (
          <script
            type="module"
            dangerouslySetInnerHTML={{
              __html: `import { init } from '${appUrl}/v1/widget.js'; init({ key: '${internalKey}', apiUrl: '${appUrl}', modes: { feedback: true, support: false, fanmail: false }, feedbackQuestion: 'How can we improve the client portal?', metadata: { source: 'client_portal', portalProject: '${project.name}' } });`,
            }}
          />
        )}
      </body>
    </html>
  );
}
```

- [ ] **Step 2: Delete user-dashboard.tsx**

```bash
rm packages/backend/src/app/my/[key]/user-dashboard.tsx
```

- [ ] **Step 3: Update portal view route to accept 'book' page**

In `packages/backend/src/app/api/v1/portal/view/route.ts`, change line 12:

```typescript
// Old:
const validPages = ['dashboard', 'roadmap', 'changelog'];

// New:
const validPages = ['dashboard', 'roadmap', 'changelog', 'book'];
```

- [ ] **Step 4: Verify everything compiles**

Run from `packages/backend`:
```bash
pnpm build
```
Expected: Build succeeds. No references to `UserDashboard` remain.

- [ ] **Step 5: Manual test**

Start dev server:
```bash
cd packages/backend && pnpm dev
```

Test the portal:
1. Visit `http://localhost:3000/my/<your-api-key>` — should show the book UI with current week
2. Click "Older" / "Newer" arrows — should navigate between weeks
3. On mobile (or Chrome DevTools mobile view) — swipe left/right should navigate
4. Visit `http://localhost:3000/my/<your-api-key>?track=<reply-token>` — should show ticket banner at top
5. Press left/right arrow keys — should navigate
6. Visit a week with no activity — should show "Quiet week..." message

- [ ] **Step 6: Commit**

```bash
git add packages/backend/src/app/my/[key]/page.tsx packages/backend/src/app/api/v1/portal/view/route.ts
git rm packages/backend/src/app/my/[key]/user-dashboard.tsx
git commit -m "feat: rewrite portal page with book UI, remove old dashboard"
```

---

### Task 5: Remove Old Portal Routes

**Files:**
- Delete: `packages/backend/src/app/roadmap/[key]/page.tsx`
- Delete: `packages/backend/src/app/roadmap/[key]/board.tsx`
- Delete: `packages/backend/src/app/changelog/[key]/page.tsx`
- Delete: `packages/backend/src/app/api/v1/roadmap/vote/route.ts`
- Delete: `packages/backend/src/app/api/v1/watch/route.ts`

- [ ] **Step 1: Check for any imports of deleted files elsewhere**

Search for references to these files before deleting:

```bash
# From project root:
grep -r "roadmap/vote" packages/backend/src/ --include="*.ts" --include="*.tsx" -l
grep -r "api/v1/watch" packages/backend/src/ --include="*.ts" --include="*.tsx" -l
grep -r "from.*roadmap" packages/backend/src/ --include="*.ts" --include="*.tsx" -l
grep -r "from.*changelog" packages/backend/src/ --include="*.ts" --include="*.tsx" -l
```

Expected: Only the files being deleted should reference each other. The `user-dashboard.tsx` (which called `/api/v1/watch`) is already deleted in Task 4. The `roadmap/page.tsx` imports `board.tsx` — both are being deleted. The `changelog/page.tsx` is standalone.

If any other files reference these, investigate before proceeding. The roadmap board component (`board.tsx`) is imported only by `roadmap/[key]/page.tsx`. The watch API is called only from `user-dashboard.tsx` (already deleted).

- [ ] **Step 2: Delete the old route files**

```bash
rm packages/backend/src/app/roadmap/[key]/page.tsx
rm packages/backend/src/app/roadmap/[key]/board.tsx
rmdir packages/backend/src/app/roadmap/[key]
rmdir packages/backend/src/app/roadmap

rm packages/backend/src/app/changelog/[key]/page.tsx
rmdir packages/backend/src/app/changelog/[key]
rmdir packages/backend/src/app/changelog

rm packages/backend/src/app/api/v1/roadmap/vote/route.ts
rmdir packages/backend/src/app/api/v1/roadmap/vote
rmdir packages/backend/src/app/api/v1/roadmap

rm packages/backend/src/app/api/v1/watch/route.ts
rmdir packages/backend/src/app/api/v1/watch
```

- [ ] **Step 3: Verify the build still passes**

Run from `packages/backend`:
```bash
pnpm build
```
Expected: Build succeeds with no missing module errors.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore: remove old portal routes (roadmap, changelog, watch, vote)"
```

---

## Self-Review

**Spec coverage check:**
- Week-by-week swipeable portal: Task 3 (portal-book.tsx) + Task 4 (page.tsx) ✓
- On-demand AI summaries: Task 2 (weekly-summary route) ✓
- Ticket tracking banner via replyToken: Task 1 (ticket-status route) + Task 3 (banner in portal-book) ✓
- Removal of old routes: Task 5 ✓
- Portal view tracking updated: Task 4, Step 3 ✓
- Empty week handling: Task 2 returns static message, Task 3 renders it ✓
- No MORPHEUS_API_KEY fallback: Task 2 returns raw bullets without AI ✓
- Error handling (retry button): Task 3, error state in portal-book ✓
- Keyboard navigation: Task 3, arrow key handler ✓
- Swipe with threshold: Task 3, touch handlers with 30% threshold ✓
- Week position indicator: Task 3, "Week X of Y" in nav ✓
- Styling (DM Sans, cream, brand colors): Task 3, inline styles ✓
- Invalid project key 404: Task 4, `notFound()` ✓
- Invalid/missing tracking token: Task 1 returns 404/400, Task 3 doesn't render banner ✓

**Placeholder scan:** No TBDs, TODOs, or "fill in later" found.

**Type consistency:** `PortalBookProps` matches what `page.tsx` passes. `TicketStatus` matches what `ticket-status/route.ts` returns. `weeks` array format (Monday date strings) matches between `generateWeeks()` and `getWeekRange()`. `ChangeItem` interface used consistently in weekly-summary route.
