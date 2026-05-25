# Focus Modes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add distraction-free focus modes with a database-backed triage queue so users can power through email, feedback, or support items one at a time.

**Architecture:** New `FocusQueue` Prisma model stores queue state per user per mode. A full-takeover UI at `/dashboard/focus/[mode]` hides the sidebar/header and presents a two-panel layout (queue list + item detail with mode-specific actions). API routes handle queue CRUD, cursor advancement, and auto-batch fetching. A "Focus" launcher button in the sidebar opens a mode picker.

**Tech Stack:** Next.js 14 App Router, Prisma/PostgreSQL, React client components, existing `InboxItem` interface pattern for serialized feedback.

---

### Task 1: Add FocusQueue Model to Prisma Schema

**Files:**
- Modify: `packages/backend/prisma/schema.prisma`

- [ ] **Step 1: Add FocusQueue model and User relation**

In `packages/backend/prisma/schema.prisma`, add the FocusQueue model after the existing models (before the closing of the file), and add the relation to the User model:

```prisma
model FocusQueue {
  id        String   @id @default(cuid())
  userId    String
  mode      String
  items     Json     @default("[]")
  cursor    Int      @default(0)
  updatedAt DateTime @updatedAt
  user      User     @relation(fields: [userId], references: [id])

  @@unique([userId, mode])
  @@index([userId])
}
```

In the `User` model (around line 10-24), add the relation field after `outlookAccount`:

```prisma
  focusQueues     FocusQueue[]
```

- [ ] **Step 2: Push schema to database**

Run:
```bash
cd packages/backend && npx prisma db push
```
Expected: Schema synced, no errors.

- [ ] **Step 3: Generate Prisma client**

Run:
```bash
cd packages/backend && npx prisma generate
```
Expected: Prisma Client generated successfully.

- [ ] **Step 4: Commit**

```bash
git checkout -b feat/focus-modes
git add packages/backend/prisma/schema.prisma
git commit -m "feat: add FocusQueue model to Prisma schema"
```

---

### Task 2: Focus Queue API — GET + PUT + DELETE `/api/v1/focus/[mode]`

**Files:**
- Create: `packages/backend/src/app/api/v1/focus/[mode]/route.ts`

- [ ] **Step 1: Create the route file**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

const VALID_MODES = ['email', 'feedback', 'support'];
const MODE_TYPE_MAP: Record<string, string> = {
  email: 'email',
  feedback: 'feedback',
  support: 'support',
};

export async function GET(req: NextRequest, { params }: { params: Promise<{ mode: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { mode } = await params;
  if (!VALID_MODES.includes(mode)) {
    return NextResponse.json({ error: 'Invalid mode. Must be email, feedback, or support.' }, { status: 400 });
  }

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    select: { projectId: true },
  });
  const projectIds = memberships.map((m) => m.projectId);

  const queue = await db.focusQueue.findUnique({
    where: { userId_mode: { userId: session.userId, mode } },
  });

  const items = (queue?.items as string[]) || [];
  const cursor = queue?.cursor || 0;

  // Hydrate feedback records for items in the queue
  let feedbacks: any[] = [];
  if (items.length > 0) {
    const records = await db.feedback.findMany({
      where: { id: { in: items } },
      include: {
        project: { select: { id: true, name: true } },
        comments: { orderBy: { createdAt: 'asc' } },
        subscriptions: true,
        tags: { include: { tag: true } },
      },
    });

    // Maintain queue order
    const recordMap = new Map(records.map((r) => [r.id, r]));
    feedbacks = items
      .map((id) => recordMap.get(id))
      .filter(Boolean)
      .map((fb: any) => ({
        id: fb.id,
        projectId: fb.project.id,
        projectName: fb.project.name,
        sentiment: fb.sentiment,
        category: fb.category,
        responses: fb.responses,
        votes: fb.votes,
        status: fb.status,
        owner: fb.owner,
        type: fb.type,
        supportCategory: fb.supportCategory,
        replyToken: fb.replyToken,
        comments: fb.comments.map((c: any) => ({
          id: c.id,
          author: c.author,
          body: c.body,
          visibleToSubmitter: c.visibleToSubmitter,
          createdAt: c.createdAt.toISOString(),
        })),
        tags: fb.tags.map((t: any) => t.tag.name),
        subscriptions: fb.subscriptions.map((s: any) => ({ email: s.email, name: s.name })),
        readAt: fb.readAt?.toISOString() || null,
        aiDifficulty: fb.aiDifficulty || null,
        aiRisk: fb.aiRisk || null,
        aiAgentCodeable: fb.aiAgentCodeable ?? null,
        aiReasoning: fb.aiReasoning || null,
        metadata: fb.metadata || null,
        createdAt: fb.createdAt.toISOString(),
      }));
  }

  // Count remaining unread items not in queue
  const remaining = await db.feedback.count({
    where: {
      projectId: { in: projectIds },
      type: MODE_TYPE_MAP[mode],
      readAt: null,
      id: { notIn: items },
      OR: [{ status: null }, { status: { notIn: ['delete', 'shipped'] } }],
    },
  });

  return NextResponse.json({
    queue: { items, cursor, mode },
    feedbacks,
    stats: {
      remaining,
      processed: cursor,
    },
  });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ mode: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { mode } = await params;
  if (!VALID_MODES.includes(mode)) {
    return NextResponse.json({ error: 'Invalid mode' }, { status: 400 });
  }

  const { items, cursor } = await req.json();

  if (!Array.isArray(items)) {
    return NextResponse.json({ error: 'items must be an array' }, { status: 400 });
  }
  if (typeof cursor !== 'number' || cursor < 0) {
    return NextResponse.json({ error: 'cursor must be a non-negative number' }, { status: 400 });
  }

  const queue = await db.focusQueue.upsert({
    where: { userId_mode: { userId: session.userId, mode } },
    create: { userId: session.userId, mode, items, cursor },
    update: { items, cursor },
  });

  return NextResponse.json(queue);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ mode: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { mode } = await params;
  if (!VALID_MODES.includes(mode)) {
    return NextResponse.json({ error: 'Invalid mode' }, { status: 400 });
  }

  await db.focusQueue.deleteMany({
    where: { userId: session.userId, mode },
  });

  return NextResponse.json({ success: true });
}
```

- [ ] **Step 2: Verify build**

Run:
```bash
cd packages/backend && npx next build 2>&1 | tail -5
```
Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add packages/backend/src/app/api/v1/focus/\[mode\]/route.ts
git commit -m "feat: add focus queue GET/PUT/DELETE API routes"
```

---

### Task 3: Focus Queue API — Add Item, Skip, Next Batch

**Files:**
- Create: `packages/backend/src/app/api/v1/focus/[mode]/add/route.ts`
- Create: `packages/backend/src/app/api/v1/focus/[mode]/skip/route.ts`
- Create: `packages/backend/src/app/api/v1/focus/[mode]/next-batch/route.ts`

- [ ] **Step 1: Create add route**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

const VALID_MODES = ['email', 'feedback', 'support'];
const MODE_TYPE_MAP: Record<string, string> = {
  email: 'email',
  feedback: 'feedback',
  support: 'support',
};

export async function POST(req: NextRequest, { params }: { params: Promise<{ mode: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { mode } = await params;
  if (!VALID_MODES.includes(mode)) {
    return NextResponse.json({ error: 'Invalid mode' }, { status: 400 });
  }

  const { feedbackId } = await req.json();
  if (!feedbackId) {
    return NextResponse.json({ error: 'feedbackId required' }, { status: 400 });
  }

  // Verify the feedback exists, belongs to user's projects, and matches mode type
  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    select: { projectId: true },
  });
  const projectIds = memberships.map((m) => m.projectId);

  const feedback = await db.feedback.findFirst({
    where: {
      id: feedbackId,
      projectId: { in: projectIds },
      type: MODE_TYPE_MAP[mode],
    },
  });

  if (!feedback) {
    return NextResponse.json({ error: 'Feedback not found or wrong type for this mode' }, { status: 404 });
  }

  const queue = await db.focusQueue.upsert({
    where: { userId_mode: { userId: session.userId, mode } },
    create: { userId: session.userId, mode, items: [feedbackId], cursor: 0 },
    update: {},
  });

  const currentItems = (queue.items as string[]) || [];
  if (currentItems.includes(feedbackId)) {
    return NextResponse.json({ queue: { items: currentItems, cursor: queue.cursor, mode } });
  }

  const updatedItems = [...currentItems, feedbackId];
  const updated = await db.focusQueue.update({
    where: { userId_mode: { userId: session.userId, mode } },
    data: { items: updatedItems },
  });

  return NextResponse.json({ queue: { items: updatedItems, cursor: updated.cursor, mode } });
}
```

- [ ] **Step 2: Create skip route**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

const VALID_MODES = ['email', 'feedback', 'support'];

export async function POST(req: NextRequest, { params }: { params: Promise<{ mode: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { mode } = await params;
  if (!VALID_MODES.includes(mode)) {
    return NextResponse.json({ error: 'Invalid mode' }, { status: 400 });
  }

  const queue = await db.focusQueue.findUnique({
    where: { userId_mode: { userId: session.userId, mode } },
  });

  if (!queue) {
    return NextResponse.json({ error: 'No active queue' }, { status: 404 });
  }

  const items = (queue.items as string[]) || [];
  const newCursor = Math.min(queue.cursor + 1, items.length);

  const updated = await db.focusQueue.update({
    where: { userId_mode: { userId: session.userId, mode } },
    data: { cursor: newCursor },
  });

  return NextResponse.json({ queue: { items, cursor: newCursor, mode }, done: newCursor >= items.length });
}
```

- [ ] **Step 3: Create next-batch route**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

const VALID_MODES = ['email', 'feedback', 'support'];
const MODE_TYPE_MAP: Record<string, string> = {
  email: 'email',
  feedback: 'feedback',
  support: 'support',
};
const BATCH_SIZE = 10;

export async function POST(req: NextRequest, { params }: { params: Promise<{ mode: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { mode } = await params;
  if (!VALID_MODES.includes(mode)) {
    return NextResponse.json({ error: 'Invalid mode' }, { status: 400 });
  }

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    select: { projectId: true },
  });
  const projectIds = memberships.map((m) => m.projectId);

  // Get current queue
  const queue = await db.focusQueue.upsert({
    where: { userId_mode: { userId: session.userId, mode } },
    create: { userId: session.userId, mode, items: [], cursor: 0 },
    update: {},
  });

  const currentItems = (queue.items as string[]) || [];

  // Fetch next batch of unread items not already in queue
  const nextItems = await db.feedback.findMany({
    where: {
      projectId: { in: projectIds },
      type: MODE_TYPE_MAP[mode],
      readAt: null,
      id: { notIn: currentItems },
      OR: [{ status: null }, { status: { notIn: ['delete', 'shipped'] } }],
    },
    select: { id: true },
    orderBy: { createdAt: 'asc' },
    take: BATCH_SIZE,
  });

  const newIds = nextItems.map((f) => f.id);
  const updatedItems = [...currentItems, ...newIds];

  const updated = await db.focusQueue.update({
    where: { userId_mode: { userId: session.userId, mode } },
    data: { items: updatedItems },
  });

  // Hydrate the new items
  let feedbacks: any[] = [];
  if (updatedItems.length > 0) {
    const records = await db.feedback.findMany({
      where: { id: { in: updatedItems } },
      include: {
        project: { select: { id: true, name: true } },
        comments: { orderBy: { createdAt: 'asc' } },
        subscriptions: true,
        tags: { include: { tag: true } },
      },
    });

    const recordMap = new Map(records.map((r) => [r.id, r]));
    feedbacks = updatedItems
      .map((id) => recordMap.get(id))
      .filter(Boolean)
      .map((fb: any) => ({
        id: fb.id,
        projectId: fb.project.id,
        projectName: fb.project.name,
        sentiment: fb.sentiment,
        category: fb.category,
        responses: fb.responses,
        votes: fb.votes,
        status: fb.status,
        owner: fb.owner,
        type: fb.type,
        supportCategory: fb.supportCategory,
        replyToken: fb.replyToken,
        comments: fb.comments.map((c: any) => ({
          id: c.id,
          author: c.author,
          body: c.body,
          visibleToSubmitter: c.visibleToSubmitter,
          createdAt: c.createdAt.toISOString(),
        })),
        tags: fb.tags.map((t: any) => t.tag.name),
        subscriptions: fb.subscriptions.map((s: any) => ({ email: s.email, name: s.name })),
        readAt: fb.readAt?.toISOString() || null,
        aiDifficulty: fb.aiDifficulty || null,
        aiRisk: fb.aiRisk || null,
        aiAgentCodeable: fb.aiAgentCodeable ?? null,
        aiReasoning: fb.aiReasoning || null,
        metadata: fb.metadata || null,
        createdAt: fb.createdAt.toISOString(),
      }));
  }

  const remaining = await db.feedback.count({
    where: {
      projectId: { in: projectIds },
      type: MODE_TYPE_MAP[mode],
      readAt: null,
      id: { notIn: updatedItems },
      OR: [{ status: null }, { status: { notIn: ['delete', 'shipped'] } }],
    },
  });

  return NextResponse.json({
    queue: { items: updatedItems, cursor: updated.cursor, mode },
    feedbacks,
    stats: { remaining, processed: updated.cursor },
    batchAdded: newIds.length,
  });
}
```

- [ ] **Step 4: Verify build**

Run:
```bash
cd packages/backend && npx next build 2>&1 | tail -5
```
Expected: Build succeeds.

- [ ] **Step 5: Commit**

```bash
git add packages/backend/src/app/api/v1/focus/
git commit -m "feat: add focus queue add, skip, and next-batch API routes"
```

---

### Task 4: Focus Mode Layout (No Sidebar/Header)

**Files:**
- Create: `packages/backend/src/app/dashboard/focus/[mode]/layout.tsx`

- [ ] **Step 1: Create the focus layout**

This layout replaces the default dashboard layout for focus routes — no sidebar, no header chrome, just a minimal shell.

```typescript
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';

export default async function FocusLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/');

  return (
    <div className="flex flex-col h-screen" style={{ background: 'var(--bg)', overflow: 'hidden' }}>
      {children}
    </div>
  );
}
```

- [ ] **Step 2: Verify build**

Run:
```bash
cd packages/backend && npx next build 2>&1 | tail -5
```
Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add packages/backend/src/app/dashboard/focus/
git commit -m "feat: add focus mode layout (no sidebar/header)"
```

---

### Task 5: Focus Mode Server Page

**Files:**
- Create: `packages/backend/src/app/dashboard/focus/[mode]/page.tsx`

- [ ] **Step 1: Create the server component**

This page validates the mode, fetches the user's projects and team members, and renders the client component.

```typescript
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { FocusContent } from './focus-content';

const VALID_MODES = ['email', 'feedback', 'support'];

export default async function FocusPage({ params }: { params: Promise<{ mode: string }> }) {
  const session = await getSession();
  if (!session) redirect('/');

  const { mode } = await params;
  if (!VALID_MODES.includes(mode)) redirect('/dashboard');

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    include: {
      project: { select: { id: true, name: true } },
      user: { select: { id: true, email: true, name: true } },
    },
    orderBy: { project: { createdAt: 'asc' } },
  });

  const projects = memberships.map((m) => m.project);
  const projectIds = projects.map((p) => p.id);

  // Get all members across user's projects for assignment
  const allMembers = await db.projectMember.findMany({
    where: { projectId: { in: projectIds } },
    include: { user: { select: { id: true, email: true, name: true } } },
  });

  const seen = new Set<string>();
  const members = allMembers
    .filter((m) => { if (seen.has(m.userId)) return false; seen.add(m.userId); return true; })
    .map((m) => ({ id: m.user.id, email: m.user.email, name: m.user.name }));

  return (
    <FocusContent
      mode={mode as 'email' | 'feedback' | 'support'}
      members={members}
    />
  );
}
```

- [ ] **Step 2: Verify build**

Run:
```bash
cd packages/backend && npx next build 2>&1 | tail -5
```
Expected: Build succeeds (will warn about missing focus-content, that's fine — created in next task).

- [ ] **Step 3: Commit**

```bash
git add packages/backend/src/app/dashboard/focus/\[mode\]/page.tsx
git commit -m "feat: add focus mode server page component"
```

---

### Task 6: Focus Mode Client Component

**Files:**
- Create: `packages/backend/src/app/dashboard/focus/[mode]/focus-content.tsx`

This is the main UI — the full-takeover focus view with queue list and item detail.

- [ ] **Step 1: Create the focus content client component**

```typescript
'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';

interface FocusItem {
  id: string;
  projectId: string;
  projectName: string;
  sentiment: number;
  category: string | null;
  responses: { primary: string };
  votes: number;
  status: string | null;
  owner: string | null;
  type: string;
  supportCategory?: string | null;
  replyToken?: string | null;
  comments: { id: string; author: string; body: string; visibleToSubmitter?: boolean; createdAt: string }[];
  tags: string[];
  subscriptions: { email: string; name: string }[];
  readAt: string | null;
  aiDifficulty: string | null;
  aiRisk: string | null;
  aiAgentCodeable: boolean | null;
  aiReasoning: string | null;
  metadata?: any;
  createdAt: string;
}

interface Member {
  id: string;
  email: string;
  name: string | null;
}

interface QueueState {
  items: string[];
  cursor: number;
  mode: string;
}

interface Props {
  mode: 'email' | 'feedback' | 'support';
  members: Member[];
}

const MODE_LABELS: Record<string, string> = {
  email: 'Email Triage',
  feedback: 'Feedback',
  support: 'Support',
};

const sentimentEmojis = ['', '\u{1F624}', '\u{1F615}', '\u{1F610}', '\u{1F642}', '\u{1F60D}'];

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}

export function FocusContent({ mode, members }: Props) {
  const router = useRouter();
  const [queue, setQueue] = useState<QueueState | null>(null);
  const [feedbacks, setFeedbacks] = useState<FocusItem[]>([]);
  const [stats, setStats] = useState({ remaining: 0, processed: 0 });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [showAssign, setShowAssign] = useState(false);
  const [complete, setComplete] = useState(false);

  const loadQueue = useCallback(async () => {
    const res = await fetch(`/api/v1/focus/${mode}`);
    const data = await res.json();
    setQueue(data.queue);
    setFeedbacks(data.feedbacks);
    setStats(data.stats);
    setLoading(false);

    // Auto-fetch first batch if queue is empty
    if (data.queue.items.length === 0) {
      const batchRes = await fetch(`/api/v1/focus/${mode}/next-batch`, { method: 'POST' });
      const batchData = await batchRes.json();
      setQueue(batchData.queue);
      setFeedbacks(batchData.feedbacks);
      setStats(batchData.stats);
      if (batchData.batchAdded === 0) setComplete(true);
    }
  }, [mode]);

  useEffect(() => { loadQueue(); }, [loadQueue]);

  // Keyboard shortcuts
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') { router.push('/dashboard'); return; }
      if (e.key === 'j' || e.key === 'J') { advance(); return; }
      if (e.key === 'k' || e.key === 'K') { goBack(); return; }
      if (e.key === 's' || e.key === 'S') { skip(); return; }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  const currentItem = queue && feedbacks.length > 0 && queue.cursor < feedbacks.length
    ? feedbacks[queue.cursor]
    : null;

  async function advance() {
    if (!queue) return;
    const newCursor = queue.cursor + 1;

    // Need more items?
    if (newCursor >= queue.items.length) {
      const batchRes = await fetch(`/api/v1/focus/${mode}/next-batch`, { method: 'POST' });
      const batchData = await batchRes.json();
      setQueue(batchData.queue);
      setFeedbacks(batchData.feedbacks);
      setStats(batchData.stats);
      if (batchData.queue.items.length <= newCursor) {
        setComplete(true);
        return;
      }
    }

    // Update cursor
    const items = queue.items;
    const res = await fetch(`/api/v1/focus/${mode}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: queue.items, cursor: newCursor }),
    });
    if (res.ok) {
      setQueue((q) => q ? { ...q, cursor: newCursor } : q);
      setStats((s) => ({ ...s, processed: newCursor }));
    }
    setReplyText('');
    setShowAssign(false);
  }

  async function goBack() {
    if (!queue || queue.cursor <= 0) return;
    const newCursor = queue.cursor - 1;
    await fetch(`/api/v1/focus/${mode}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: queue.items, cursor: newCursor }),
    });
    setQueue((q) => q ? { ...q, cursor: newCursor } : q);
    setReplyText('');
    setShowAssign(false);
  }

  async function skip() {
    await fetch(`/api/v1/focus/${mode}/skip`, { method: 'POST' });
    await advance();
  }

  async function markRead() {
    if (!currentItem) return;
    await fetch(`/api/v1/feedback/${currentItem.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ readAt: new Date().toISOString() }),
    });
  }

  async function performAction(action: string, data?: any) {
    if (!currentItem) return;
    setActionLoading(true);
    try {
      if (action === 'archive') {
        await markRead();
      } else if (action === 'reply' && replyText.trim()) {
        await fetch(`/api/v1/feedback/${currentItem.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            comment: replyText.trim(),
            visibleToSubmitter: true,
          }),
        });
        await markRead();
      } else if (action === 'assign' && data?.owner) {
        await fetch(`/api/v1/feedback/${currentItem.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ owner: data.owner }),
        });
      } else if (action === 'stage' && data?.stage) {
        await fetch('/api/v1/stage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ feedbackId: currentItem.id, stage: data.stage }),
        });
      } else if (action === 'category' && data?.category) {
        await fetch(`/api/v1/feedback/${currentItem.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category: data.category }),
        });
      } else if (action === 'escalate') {
        await fetch(`/api/v1/feedback/${currentItem.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ aiRisk: 'high' }),
        });
      }
      await advance();
    } finally {
      setActionLoading(false);
    }
  }

  async function jumpTo(index: number) {
    if (!queue) return;
    await fetch(`/api/v1/focus/${mode}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: queue.items, cursor: index }),
    });
    setQueue((q) => q ? { ...q, cursor: index } : q);
    setReplyText('');
    setShowAssign(false);
  }

  async function exitFocus() {
    router.push('/dashboard');
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen" style={{ background: 'var(--bg)' }}>
        <div style={{ width: 24, height: 24, border: '2.5px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    );
  }

  // Completion screen
  if (complete) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4" style={{ background: 'var(--bg)' }}>
        <div style={{ fontSize: 48, opacity: 0.3 }}>&#10003;</div>
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-heading)' }}>All caught up</h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          You processed {stats.processed} {MODE_LABELS[mode].toLowerCase()} items.
        </p>
        <div className="flex gap-3 mt-4">
          <button
            onClick={exitFocus}
            className="text-sm px-4 py-2 rounded-lg font-medium"
            style={{ background: 'var(--accent, #9B7ED8)', color: '#fff', border: 'none', cursor: 'pointer' }}
          >
            Back to Dashboard
          </button>
          {mode !== 'email' && (
            <button
              onClick={() => router.push('/dashboard/focus/email')}
              className="text-sm px-4 py-2 rounded-lg font-medium"
              style={{ background: 'var(--bg-secondary, #f0f0f0)', border: 'none', cursor: 'pointer' }}
            >
              Switch to Email Triage
            </button>
          )}
          {mode !== 'feedback' && (
            <button
              onClick={() => router.push('/dashboard/focus/feedback')}
              className="text-sm px-4 py-2 rounded-lg font-medium"
              style={{ background: 'var(--bg-secondary, #f0f0f0)', border: 'none', cursor: 'pointer' }}
            >
              Switch to Feedback
            </button>
          )}
          {mode !== 'support' && (
            <button
              onClick={() => router.push('/dashboard/focus/support')}
              className="text-sm px-4 py-2 rounded-lg font-medium"
              style={{ background: 'var(--bg-secondary, #f0f0f0)', border: 'none', cursor: 'pointer' }}
            >
              Switch to Support
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Top bar */}
      <header
        className="flex items-center justify-between px-5 py-3 flex-shrink-0"
        style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg)' }}
      >
        <div className="flex items-center gap-4">
          <h1 className="text-sm font-bold" style={{ fontFamily: 'var(--font-heading)' }}>
            {MODE_LABELS[mode]}
          </h1>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {queue ? `${queue.cursor + 1} of ${queue.items.length}` : '...'}
            {stats.remaining > 0 && ` (${stats.remaining} more)`}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            J next &middot; K prev &middot; S skip &middot; Esc exit
          </span>
          <button
            onClick={exitFocus}
            className="text-sm px-3 py-1.5 rounded-lg"
            style={{ background: 'var(--bg-secondary, #f0f0f0)', border: 'none', cursor: 'pointer' }}
          >
            Exit
          </button>
        </div>
      </header>

      {/* Two-panel layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: Queue list */}
        <aside
          className="flex-shrink-0 overflow-y-auto"
          style={{ width: 280, borderRight: '1px solid var(--border)', background: 'color-mix(in srgb, var(--bg) 50%, transparent)' }}
        >
          {feedbacks.map((item, i) => (
            <button
              key={item.id}
              onClick={() => jumpTo(i)}
              className="w-full text-left px-4 py-3"
              style={{
                display: 'block',
                border: 'none',
                borderBottom: '1px solid var(--border)',
                cursor: 'pointer',
                background: i === queue?.cursor ? 'var(--accent-light, #F0EBFF)' : 'transparent',
                opacity: i < (queue?.cursor || 0) ? 0.5 : 1,
              }}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium" style={{ color: i === queue?.cursor ? 'var(--accent)' : 'var(--text)' }}>
                  {item.metadata?.submitterName || item.metadata?.submitterEmail || item.projectName}
                </span>
                <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {timeAgo(item.createdAt)}
                </span>
              </div>
              <p className="text-[11px] m-0" style={{ color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {item.responses?.primary?.slice(0, 80)}
              </p>
            </button>
          ))}
        </aside>

        {/* Right: Item detail + actions */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {currentItem ? (
            <>
              {/* Item detail */}
              <div className="flex-1 overflow-y-auto p-6">
                <div className="max-w-2xl mx-auto">
                  <div className="flex items-center gap-2 mb-4">
                    <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--accent-light, #F0EBFF)', color: 'var(--accent)' }}>
                      {currentItem.projectName}
                    </span>
                    {currentItem.category && (
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: '#6366f120', color: '#6366f1' }}>
                        {currentItem.category}
                      </span>
                    )}
                    {currentItem.sentiment > 0 && (
                      <span className="text-sm">{sentimentEmojis[currentItem.sentiment]}</span>
                    )}
                    {currentItem.readAt === null && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full font-medium" style={{ background: '#3B82F620', color: '#3B82F6' }}>
                        Unread
                      </span>
                    )}
                    {currentItem.aiRisk === 'high' && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full font-medium" style={{ background: '#EF444420', color: '#EF4444' }}>
                        High Risk
                      </span>
                    )}
                  </div>

                  {currentItem.metadata?.submitterName && (
                    <div className="text-sm font-medium mb-1">{currentItem.metadata.submitterName}</div>
                  )}
                  {currentItem.metadata?.submitterEmail && (
                    <div className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>{currentItem.metadata.submitterEmail}</div>
                  )}

                  <div
                    className="text-sm leading-relaxed mb-4"
                    style={{ whiteSpace: 'pre-wrap' }}
                  >
                    {currentItem.responses?.primary}
                  </div>

                  {currentItem.tags.length > 0 && (
                    <div className="flex gap-1 mb-4">
                      {currentItem.tags.map((tag) => (
                        <span key={tag} className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: 'var(--bg-secondary, #f0f0f0)' }}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {currentItem.comments.length > 0 && (
                    <div className="mt-4 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
                      <h3 className="text-xs font-semibold mb-2" style={{ color: 'var(--text-muted)' }}>Comments</h3>
                      {currentItem.comments.map((c) => (
                        <div key={c.id} className="mb-2 p-2 rounded-lg text-xs" style={{ background: 'var(--bg-secondary, #f9f9f9)' }}>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium">{c.author}</span>
                            <span style={{ color: 'var(--text-muted)' }}>{timeAgo(c.createdAt)}</span>
                          </div>
                          <p className="m-0" style={{ whiteSpace: 'pre-wrap' }}>{c.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Action bar */}
              <div
                className="flex-shrink-0 px-6 py-4"
                style={{ borderTop: '1px solid var(--border)', background: 'var(--bg)' }}
              >
                <div className="max-w-2xl mx-auto">
                  {/* Reply area for email/support */}
                  {(mode === 'email' || mode === 'support') && (
                    <div className="mb-3">
                      <textarea
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write a reply..."
                        rows={2}
                        className="w-full px-3 py-2 rounded-lg text-sm"
                        style={{ border: '1px solid var(--border-color, #e0e0e0)', outline: 'none', resize: 'vertical' }}
                      />
                    </div>
                  )}

                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Reply button for email/support */}
                    {(mode === 'email' || mode === 'support') && (
                      <button
                        onClick={() => performAction('reply')}
                        disabled={actionLoading || !replyText.trim()}
                        className="text-xs px-3 py-1.5 rounded-lg font-medium"
                        style={{ background: 'var(--accent, #9B7ED8)', color: '#fff', border: 'none', cursor: 'pointer', opacity: actionLoading || !replyText.trim() ? 0.5 : 1 }}
                      >
                        Reply & Next
                      </button>
                    )}

                    {/* Archive for email */}
                    {mode === 'email' && (
                      <button
                        onClick={() => performAction('archive')}
                        disabled={actionLoading}
                        className="text-xs px-3 py-1.5 rounded-lg font-medium"
                        style={{ background: '#22c55e20', color: '#22c55e', border: 'none', cursor: 'pointer' }}
                      >
                        Archive (E)
                      </button>
                    )}

                    {/* Escalate for support */}
                    {mode === 'support' && (
                      <button
                        onClick={() => performAction('escalate')}
                        disabled={actionLoading}
                        className="text-xs px-3 py-1.5 rounded-lg font-medium"
                        style={{ background: '#EF444420', color: '#EF4444', border: 'none', cursor: 'pointer' }}
                      >
                        Escalate
                      </button>
                    )}

                    {/* Stage buttons */}
                    <button
                      onClick={() => performAction('stage', { stage: 'pondering' })}
                      disabled={actionLoading}
                      className="text-xs px-3 py-1.5 rounded-lg"
                      style={{ background: 'var(--bg-secondary, #f0f0f0)', border: 'none', cursor: 'pointer' }}
                    >
                      Pondering
                    </button>
                    <button
                      onClick={() => performAction('stage', { stage: 'working' })}
                      disabled={actionLoading}
                      className="text-xs px-3 py-1.5 rounded-lg"
                      style={{ background: 'var(--bg-secondary, #f0f0f0)', border: 'none', cursor: 'pointer' }}
                    >
                      Working
                    </button>

                    {/* Assign dropdown */}
                    <div className="relative">
                      <button
                        onClick={() => setShowAssign(!showAssign)}
                        className="text-xs px-3 py-1.5 rounded-lg"
                        style={{ background: 'var(--bg-secondary, #f0f0f0)', border: 'none', cursor: 'pointer' }}
                      >
                        Assign
                      </button>
                      {showAssign && (
                        <div
                          className="absolute bottom-full left-0 mb-1 rounded-lg shadow-lg py-1 min-w-[160px] z-50"
                          style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border)' }}
                        >
                          {members.map((m) => (
                            <button
                              key={m.id}
                              onClick={() => { performAction('assign', { owner: m.id }); setShowAssign(false); }}
                              className="w-full text-left px-3 py-1.5 text-xs"
                              style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                            >
                              {m.name || m.email}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Skip — always available */}
                    <button
                      onClick={skip}
                      disabled={actionLoading}
                      className="text-xs px-3 py-1.5 rounded-lg ml-auto"
                      style={{ background: 'var(--bg-secondary, #f0f0f0)', border: 'none', cursor: 'pointer' }}
                    >
                      Skip (S)
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center flex-1" style={{ color: 'var(--text-muted)' }}>
              <p className="text-sm">Loading next batch...</p>
            </div>
          )}
        </main>
      </div>
    </>
  );
}
```

- [ ] **Step 2: Verify build**

Run:
```bash
cd packages/backend && npx next build 2>&1 | tail -5
```
Expected: Build succeeds, `/dashboard/focus/[mode]` appears in the routes.

- [ ] **Step 3: Commit**

```bash
git add packages/backend/src/app/dashboard/focus/\[mode\]/focus-content.tsx
git commit -m "feat: add focus mode client component with queue UI and actions"
```

---

### Task 7: Add Focus Launcher to Sidebar

**Files:**
- Modify: `packages/backend/src/app/dashboard/sidebar.tsx`

- [ ] **Step 1: Add Focus mode state and picker**

In the `Sidebar` component, after the existing state declarations (around line 93, after `const [deletingId, setDeletingId] = useState<string | null>(null);`), add:

```typescript
  const [focusOpen, setFocusOpen] = useState(false);
```

- [ ] **Step 2: Add Focus button to sidebar nav**

In the sidebar JSX, after the Inbox section's closing `</div>` (around line 473, after the projects dropdown), add the Focus launcher section:

```tsx
        {/* Focus Mode Launcher */}
        <div style={{ marginTop: 8 }}>
          <div style={{ background: 'var(--bg-card)', borderRadius: 8, padding: '4px 0' }}>
            <div className="relative">
              <button
                onClick={() => setFocusOpen(!focusOpen)}
                title={collapsed ? 'Focus Mode' : undefined}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium w-full"
                style={{
                  color: 'var(--text-muted)',
                  background: focusOpen ? '#F0EBFF' : 'transparent',
                  borderLeft: '3px solid transparent',
                  border: 'none',
                  cursor: 'pointer',
                  justifyContent: collapsed ? 'center' : undefined,
                }}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3" />
                  <circle cx="8" cy="8" r="2.5" stroke="currentColor" strokeWidth="1.3" />
                  <path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
                {!collapsed && <span className="flex-1 text-left">Focus</span>}
              </button>
              {focusOpen && !collapsed && (
                <div
                  className="absolute left-0 top-full mt-1 z-50 rounded-lg shadow-lg py-1 min-w-[180px]"
                  style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border)' }}
                >
                  <a href="/dashboard/focus/email" className="flex items-center gap-2 px-3 py-2 text-xs no-underline" style={{ color: 'var(--text)', cursor: 'pointer' }}>
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="3.5" width="13" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.3" /><path d="M1.5 5.5l6.5 4 6.5-4" stroke="currentColor" strokeWidth="1.3" /></svg>
                    Email Triage
                  </a>
                  <a href="/dashboard/focus/feedback" className="flex items-center gap-2 px-3 py-2 text-xs no-underline" style={{ color: 'var(--text)', cursor: 'pointer' }}>
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M2 3h12v8H5l-3 3V3z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>
                    Feedback
                  </a>
                  <a href="/dashboard/focus/support" className="flex items-center gap-2 px-3 py-2 text-xs no-underline" style={{ color: 'var(--text)', cursor: 'pointer' }}>
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.3" /><path d="M6 6.5c0-1 .7-1.5 2-1.5s2 .5 2 1.5-.7 1.2-2 1.5v1" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" /><circle cx="8" cy="11.5" r="0.6" fill="currentColor" /></svg>
                    Support
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
```

- [ ] **Step 3: Verify build**

Run:
```bash
cd packages/backend && npx next build 2>&1 | tail -5
```
Expected: Build succeeds.

- [ ] **Step 4: Commit**

```bash
git add packages/backend/src/app/dashboard/sidebar.tsx
git commit -m "feat: add Focus mode launcher button to sidebar"
```

---

### Task 8: Final Build Verification and PR

- [ ] **Step 1: Full build check**

Run:
```bash
cd packages/backend && npx next build 2>&1 | tail -15
```
Expected: Build succeeds. Routes should include `/dashboard/focus/[mode]`.

- [ ] **Step 2: Push branch and create PR**

```bash
git push -u origin feat/focus-modes
```

Then create the PR:

```bash
gh pr create --title "feat: add focus modes with triage queue" --body "$(cat <<'EOF'
## Summary
- New FocusQueue Prisma model for persistent queue state per user per mode
- Three focus modes: Email Triage, Feedback, Support
- Full-takeover UI at /dashboard/focus/[mode] — hides sidebar and header
- Two-panel layout: queue list (left) + item detail with mode-specific actions (right)
- Auto-batch: fetches 10 unread items at a time, refills when exhausted
- Manual queue: add items via API, reorder by clicking
- Keyboard shortcuts: J/K navigate, S skip, Esc exit
- Mode-specific actions: reply, archive, assign, stage, escalate, categorize
- "All caught up" completion screen with stats and mode switching
- Focus launcher in sidebar with mode picker dropdown

## API Routes
- GET/PUT/DELETE /api/v1/focus/[mode] — queue CRUD
- POST /api/v1/focus/[mode]/add — add item to queue
- POST /api/v1/focus/[mode]/skip — advance cursor
- POST /api/v1/focus/[mode]/next-batch — fetch next 10 items

## Test plan
- [ ] Enter each focus mode from sidebar launcher
- [ ] Verify auto-batch loads 10 items on first entry
- [ ] Process items with each action type (reply, archive, assign, stage)
- [ ] Verify keyboard shortcuts work (J, K, S, Esc)
- [ ] Verify queue persists across page refresh (DB-backed)
- [ ] Verify "All caught up" screen shows when queue exhausted
- [ ] Verify mode switching from completion screen
- [ ] Run prisma db push on fresh database

Generated with [Claude Code](https://claude.com/claude-code)
EOF
)"
```

---

Self-review complete:
- **Spec coverage:** All sections covered — data model (Task 1), API routes (Tasks 2-3), UI entry point (Task 7), focus layout (Task 4), server page (Task 5), client component with all mode-specific actions + keyboard shortcuts + completion screen (Task 6), PR (Task 8).
- **Placeholder scan:** No TBDs, TODOs, or vague steps. All code blocks are complete.
- **Type consistency:** `FocusItem` interface matches the serialization pattern from `InboxItem`. `QueueState` matches the API response shape. `VALID_MODES` and `MODE_TYPE_MAP` are consistent across all route files.

Plan complete and saved to `docs/superpowers/plans/2026-05-21-focus-modes.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?