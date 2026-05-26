# Dashboard Portal Mirror Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the kanban-style "Client Portals" dashboard tab with the same week-by-week PortalBook view that clients see, so dashboard users get a 1-1 mirror.

**Architecture:** Rewrite `ClientPortalTab` server function to pass project metadata (including `createdAt`, `logoUrl`, `brandColors`) instead of staged items. Rewrite `ClientPortalContent` client component to render a project selector + share link + embedded `PortalBook`.

**Tech Stack:** Next.js 14 App Router, React, TypeScript, Prisma

---

### Task 1: Update `ClientPortalTab` server function

**Files:**
- Modify: `packages/backend/src/app/dashboard/page.tsx` (lines 252-304, the `ClientPortalTab` function)

- [ ] **Step 1: Replace the `ClientPortalTab` function**

The current function queries staged feedback items. Replace it to query project metadata needed for the book view instead.

In `packages/backend/src/app/dashboard/page.tsx`, replace lines 252-304 with:

```tsx
async function ClientPortalTab({ userId, appUrl }: { userId: string; appUrl: string }) {
  const memberships = await db.projectMember.findMany({
    where: { userId },
    include: {
      project: {
        select: {
          id: true,
          name: true,
          apiKeyPublic: true,
          logoUrl: true,
          brandColors: true,
          createdAt: true,
        },
      },
    },
    orderBy: { project: { createdAt: 'asc' } },
  });

  const projects = memberships.map((m) => ({
    id: m.project.id,
    name: m.project.name,
    apiKeyPublic: m.project.apiKeyPublic,
    logoUrl: m.project.logoUrl,
    brandColors: m.project.brandColors as { primary?: string } | null,
    createdAt: m.project.createdAt.toISOString(),
  }));

  return <ClientPortalContent projects={projects} appUrl={appUrl} />;
}
```

- [ ] **Step 2: Verify build**

Run: `cd packages/backend && pnpm build`

This will fail because `ClientPortalContent` still expects the old props shape. That's expected — Task 2 fixes it.

- [ ] **Step 3: Commit**

```bash
git add packages/backend/src/app/dashboard/page.tsx
git commit -m "feat(dashboard): update ClientPortalTab to pass project metadata for book view"
```

---

### Task 2: Rewrite `ClientPortalContent` to embed PortalBook

**Files:**
- Modify: `packages/backend/src/app/dashboard/client-portal-content.tsx` (full rewrite)

- [ ] **Step 1: Rewrite `client-portal-content.tsx`**

Replace the entire file with a component that renders: project selector, share link, and the embedded PortalBook.

Write this to `packages/backend/src/app/dashboard/client-portal-content.tsx`:

```tsx
'use client';

import { useState } from 'react';
import { PortalBook } from '@/app/my/[key]/portal-book';

interface PortalProject {
  id: string;
  name: string;
  apiKeyPublic: string;
  logoUrl: string | null;
  brandColors: { primary?: string } | null;
  createdAt: string;
}

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getUTCDay();
  const diff = day === 0 ? 6 : day - 1;
  d.setUTCDate(d.getUTCDate() - diff);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

function formatMonday(date: Date): string {
  return date.toISOString().split('T')[0];
}

function generateWeeks(createdAt: string): string[] {
  const now = new Date();
  const currentMonday = getMonday(now);
  const firstMonday = getMonday(new Date(createdAt));

  const weeks: string[] = [];
  const cursor = new Date(currentMonday);
  while (cursor >= firstMonday) {
    weeks.push(formatMonday(cursor));
    cursor.setUTCDate(cursor.getUTCDate() - 7);
  }

  return weeks; // newest first
}

export function ClientPortalContent({
  projects,
  appUrl,
}: {
  projects: PortalProject[];
  appUrl: string;
}) {
  const [selectedId, setSelectedId] = useState(projects[0]?.id || '');
  const selected = projects.find((p) => p.id === selectedId) || projects[0];

  if (!selected) return null;

  const portalUrl = `${appUrl}/my/${selected.apiKeyPublic}`;
  const accent = selected.brandColors?.primary || '#1A7F6D';
  const weeks = generateWeeks(selected.createdAt);

  return (
    <>
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
          Client Portal
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          This is exactly what your clients see. Share the link below to give them access.
        </p>
      </div>

      {/* Share link */}
      <ShareLink url={portalUrl} />

      {/* Project selector */}
      {projects.length > 1 && (
        <div
          className="flex gap-1 mb-6 p-1 rounded-lg"
          style={{
            background: 'var(--card-bg, #FAF8F5)',
            border: '1px solid var(--border)',
            width: 'fit-content',
          }}
        >
          {projects.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedId(p.id)}
              className="px-4 py-2 rounded-md text-[13px] font-medium transition-all"
              style={{
                background: selectedId === p.id ? '#fff' : 'transparent',
                color: selectedId === p.id ? 'var(--accent)' : 'var(--text-muted)',
                border: 'none',
                cursor: 'pointer',
                boxShadow: selectedId === p.id ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}

      {/* Embedded PortalBook — key forces remount on project switch */}
      <div
        style={{
          borderRadius: 12,
          border: '1px solid var(--border)',
          overflow: 'hidden',
          background: '#FAF8F5',
        }}
      >
        <PortalBook
          key={selected.id}
          project={{ name: selected.name, logoUrl: selected.logoUrl }}
          accent={accent}
          apiKey={selected.apiKeyPublic}
          trackToken={null}
          weeks={weeks}
        />
      </div>
    </>
  );
}

function ShareLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="card p-4 mb-6">
      <label className="text-xs font-semibold mb-2 block" style={{ color: 'var(--text-muted)' }}>
        Share this link with your clients — they will see exactly what you see below
      </label>
      <div className="flex items-center gap-2">
        <code
          className="text-xs flex-1 p-2 rounded"
          style={{ background: 'var(--bg)', border: '1px solid var(--border)', wordBreak: 'break-all' }}
        >
          {url}
        </code>
        <button
          onClick={() => {
            navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
          className="px-3 py-2 rounded-lg text-[11px] font-semibold whitespace-nowrap flex-shrink-0"
          style={{
            background: copied ? '#D1FAE5' : 'var(--accent)',
            color: copied ? '#065F46' : '#fff',
            border: 'none',
            cursor: 'pointer',
            transition: 'all 0.15s',
          }}
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify build passes**

Run: `cd packages/backend && pnpm build`
Expected: Build succeeds with no errors.

- [ ] **Step 3: Manual smoke test**

1. Start dev server: `cd packages/backend && pnpm dev`
2. Navigate to `http://localhost:3000/dashboard?tab=client`
3. Verify:
   - Share link card appears with correct URL (`{appUrl}/my/{apiKeyPublic}`)
   - Copy button works
   - Project selector appears if multiple projects exist
   - PortalBook renders with week navigation (arrows, keyboard)
   - Switching projects reloads the book with the new project's weeks
   - Weekly summaries stream in when viewing a week
   - No ticket banner shows (trackToken is null)
4. Open the client-facing URL in another tab to confirm they match

- [ ] **Step 4: Commit**

```bash
git add packages/backend/src/app/dashboard/client-portal-content.tsx
git commit -m "feat(dashboard): replace kanban client portal with embedded PortalBook mirror"
```
