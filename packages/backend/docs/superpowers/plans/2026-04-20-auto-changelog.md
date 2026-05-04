# Auto-Changelog Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** When feedback is marked "shipped", auto-generate a changelog entry via AI, email the end user, and publish to a public changelog page.

**Architecture:** New `ChangelogEntry` Prisma model + `submitterEmail`/`submitterName` on Feedback. AI generates changelog text on status change. Widget captures end-user email (via identify API or optional post-submit prompt) and links to public changelog. Resend sends one-time "we shipped it" emails.

**Tech Stack:** Next.js 14 App Router, Prisma/PostgreSQL, Anthropic Claude Haiku, Resend, Vite widget (vanilla JS/Shadow DOM)

---

## File Structure

### New files
- `prisma/schema.prisma` — add ChangelogEntry model, submitterEmail/Name on Feedback, changelog relation on Project
- `src/lib/ai/changelog.ts` — AI changelog generation function
- `src/app/api/v1/changelog/[projectId]/route.ts` — public GET for changelog entries
- `src/app/api/v1/changelog/[projectId]/exists/route.ts` — public GET for widget check
- `src/app/api/v1/feedback/[id]/email/route.ts` — public PATCH for widget email prompt
- `src/app/changelog/[projectId]/page.tsx` — public changelog page

### Modified files
- `src/app/api/v1/feedback/route.ts` — accept submitterEmail/Name in POST body
- `src/app/api/v1/feedback/[id]/route.ts` — add "shipped" status, trigger changelog + email
- `src/lib/email.ts` — add sendShippedEmail function
- `src/app/dashboard/feedback-list.tsx` — add "Shipped" to status options/colors
- `packages/widget/src/config.ts` — add user field to config types
- `packages/widget/src/api.ts` — include submitterEmail/Name in payload, add addEmail function
- `packages/widget/src/panel.ts` — add email prompt after thank-you
- `packages/widget/src/styles.ts` — add email prompt + changelog link styles
- `packages/widget/src/index.ts` — wire up user config, email prompt, changelog link

---

### Task 1: Schema — Add ChangelogEntry model and Feedback fields

**Files:**
- Modify: `prisma/schema.prisma`

- [ ] **Step 1: Add ChangelogEntry model and update Feedback + Project**

In `prisma/schema.prisma`, add to the `Project` model:

```prisma
  changelog      ChangelogEntry[]
```

Add to the `Feedback` model (after the `owner` field):

```prisma
  submitterEmail String?
  submitterName  String?
```

Update the Feedback status comment:

```prisma
  status         String?       // "in_dev", "waiting", "shipped", "delete"
```

Add the new model at the end of the file:

```prisma
model ChangelogEntry {
  id          String   @id @default(cuid())
  projectId   String
  title       String
  body        String
  feedbackIds Json     @default("[]")
  createdAt   DateTime @default(now())
  project     Project  @relation(fields: [projectId], references: [id])

  @@index([projectId, createdAt])
}
```

- [ ] **Step 2: Push schema to database**

Run: `npx prisma db push`
Expected: "Your database is now in sync with your Prisma schema."

- [ ] **Step 3: Commit**

```bash
git add prisma/schema.prisma
git commit -m "feat: add ChangelogEntry model and submitter fields to Feedback"
```

---

### Task 2: AI changelog generation function

**Files:**
- Create: `src/lib/ai/changelog.ts`

- [ ] **Step 1: Create the changelog generation function**

Create `src/lib/ai/changelog.ts`:

```typescript
import Anthropic from '@anthropic-ai/sdk';

interface ChangelogResult {
  title: string;
  body: string;
}

export async function generateChangelog(
  feedbackText: string,
  comments: { author: string; body: string }[],
): Promise<ChangelogResult> {
  // Fallback if no API key
  if (!process.env.ANTHROPIC_API_KEY) {
    return {
      title: 'Improvement shipped',
      body: `Based on user feedback: "${feedbackText.slice(0, 100)}"`,
    };
  }

  const commentContext = comments.length > 0
    ? `\n\nTeam discussion:\n${comments.map((c) => `- ${c.author}: ${c.body}`).join('\n')}`
    : '';

  try {
    const client = new Anthropic();
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 200,
      messages: [
        {
          role: 'user',
          content: `Based on this user feedback and team discussion, write a changelog entry for end users.

User feedback: "${feedbackText}"${commentContext}

Return ONLY valid JSON in this exact format, no other text:
{"title": "max 8 words describing what was built", "body": "2-3 sentences explaining the improvement in a friendly, user-facing tone"}`,
        },
      ],
    });

    const text = (response.content[0] as { text: string }).text.trim();
    const parsed = JSON.parse(text);
    return {
      title: parsed.title || 'Improvement shipped',
      body: parsed.body || `Based on user feedback: "${feedbackText.slice(0, 100)}"`,
    };
  } catch (err) {
    console.error('AI changelog generation failed:', err);
    return {
      title: 'Improvement shipped',
      body: `Based on user feedback: "${feedbackText.slice(0, 100)}"`,
    };
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/ai/changelog.ts
git commit -m "feat: add AI changelog generation function"
```

---

### Task 3: "We shipped it" email function

**Files:**
- Modify: `src/lib/email.ts`

- [ ] **Step 1: Add sendShippedEmail and update sendStatusChangeEmail**

At the end of `src/lib/email.ts`, add:

```typescript
export async function sendShippedEmail(
  recipients: { email: string; name?: string | null; feedbackText: string }[],
  changelogTitle: string,
  changelogBody: string,
  projectId: string,
  projectName: string,
) {
  if (!resend || recipients.length === 0) return;

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://two-cents-xi.vercel.app';
  const changelogUrl = `${appUrl}/changelog/${projectId}`;

  await Promise.allSettled(
    recipients.map((r) =>
      resend.emails.send({
        from: FROM,
        to: r.email,
        subject: 'Your feedback led to a change!',
        html: `
          <div style="font-family: system-ui, sans-serif; max-width: 480px; color: #2D2A26;">
            <p style="margin: 0 0 12px; font-size: 15px;">Hey ${r.name || 'there'},</p>
            <p style="margin: 0 0 16px; font-size: 14px;">
              Remember when you told us:
            </p>
            <p style="margin: 0 0 16px; font-size: 14px; padding: 12px; background: #FAF8F5; border-radius: 8px; border: 1px solid #EDE9E4; font-style: italic;">
              "${r.feedbackText}"
            </p>
            <p style="margin: 0 0 12px; font-size: 14px;">
              We listened. Here's what we built:
            </p>
            <div style="margin: 0 0 16px; padding: 16px; background: #E8F5E9; border-radius: 8px;">
              <p style="margin: 0 0 6px; font-size: 15px; font-weight: 600;">✅ ${changelogTitle}</p>
              <p style="margin: 0; font-size: 14px; color: #2E7D32;">${changelogBody}</p>
            </div>
            <a href="${changelogUrl}" style="display: inline-block; margin: 0 0 16px; font-size: 14px; color: #1A7F6D; font-weight: 500;">
              See the full changelog →
            </a>
            <hr style="border: none; border-top: 1px solid #EDE9E4; margin: 20px 0;" />
            <p style="margin: 0; font-size: 11px; color: #8A8580;">
              You're getting this because you left feedback on ${projectName}. This is a one-time email.
            </p>
          </div>
        `,
      })
    ),
  );
}
```

Also update `sendStatusChangeEmail` — add "shipped" to the `statusMessages` map. Find the `statusMessages` object and add after the `waiting` entry:

```typescript
    shipped: {
      emoji: '✅',
      headline: 'Your feedback has been shipped!',
      body: 'The team has built and shipped this. Check the changelog for details.',
    },
```

And update the background color logic in the same function's HTML template, replacing:

```typescript
background: ${newStatus === 'in_dev' ? '#E8F5E9' : '#FFF8E1'}
```

with:

```typescript
background: ${newStatus === 'in_dev' ? '#E8F5E9' : newStatus === 'shipped' ? '#E8F5E9' : '#FFF8E1'}
```

And replacing:

```typescript
${newStatus === 'in_dev' ? 'In Development' : 'Under Review'}
```

with:

```typescript
${newStatus === 'in_dev' ? 'In Development' : newStatus === 'shipped' ? 'Shipped' : 'Under Review'}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/email.ts
git commit -m "feat: add sendShippedEmail and shipped status to status change emails"
```

---

### Task 4: Shipped status processing in PATCH endpoint

**Files:**
- Modify: `src/app/api/v1/feedback/[id]/route.ts`

- [ ] **Step 1: Add "shipped" to valid statuses and trigger changelog + email**

In `src/app/api/v1/feedback/[id]/route.ts`:

Update the import line to add the new functions:

```typescript
import { notifySubscribers, sendSubscribedEmail, sendUnsubscribedEmail, sendStatusChangeEmail, sendShippedEmail } from '@/lib/email';
```

Add a new import for the changelog generator:

```typescript
import { generateChangelog } from '@/lib/ai/changelog';
```

Update the valid status array from:

```typescript
    const valid = [null, 'in_dev', 'waiting', 'delete'];
```

to:

```typescript
    const valid = [null, 'in_dev', 'waiting', 'shipped', 'delete'];
```

After the existing status change notification block (the `sendStatusChangeEmail` call), add the shipped processing. Find:

```typescript
  // Notify subscribers on status change (only those who opted in)
  if (body.status !== undefined && body.status !== feedback.status) {
    const statusSubs = feedback.subscriptions.filter((s) => s.notifyOn.includes('status'));
    sendStatusChangeEmail(statusSubs, feedbackText, body.status).catch((err) =>
      console.error('Status change email failed:', err)
    );
  }
```

Replace with:

```typescript
  // Notify subscribers on status change (only those who opted in)
  if (body.status !== undefined && body.status !== feedback.status) {
    const statusSubs = feedback.subscriptions.filter((s) => s.notifyOn.includes('status'));
    sendStatusChangeEmail(statusSubs, feedbackText, body.status).catch((err) =>
      console.error('Status change email failed:', err)
    );

    // Shipped: generate changelog + notify end users
    if (body.status === 'shipped') {
      processShipped(feedback.id, feedback.projectId, feedback.clusterId).catch((err) =>
        console.error('Shipped processing failed:', err)
      );
    }
  }
```

Add the `processShipped` function at the bottom of the file (after the GET handler):

```typescript
async function processShipped(feedbackId: string, projectId: string, clusterId: string | null) {
  const feedback = await db.feedback.findUnique({
    where: { id: feedbackId },
    include: { comments: { orderBy: { createdAt: 'asc' } }, project: true },
  });
  if (!feedback) return;

  const feedbackText = (feedback.responses as any)?.primary || '';
  const comments = feedback.comments.map((c) => ({ author: c.author, body: c.body }));

  // Check if a changelog entry already exists for this cluster
  let existingEntry = null;
  if (clusterId) {
    const clusterFeedback = await db.feedback.findMany({
      where: { clusterId },
      select: { id: true },
    });
    const clusterIds = clusterFeedback.map((f) => f.id);

    const entries = await db.changelogEntry.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
    });

    existingEntry = entries.find((e) => {
      const ids = (e.feedbackIds as string[]) || [];
      return ids.some((id) => clusterIds.includes(id));
    });
  }

  let changelogTitle: string;
  let changelogBody: string;

  if (existingEntry) {
    // Append to existing entry
    const existingIds = (existingEntry.feedbackIds as string[]) || [];
    if (!existingIds.includes(feedbackId)) {
      await db.changelogEntry.update({
        where: { id: existingEntry.id },
        data: { feedbackIds: [...existingIds, feedbackId] },
      });
    }
    changelogTitle = existingEntry.title;
    changelogBody = existingEntry.body;
  } else {
    // Generate new changelog entry
    const result = await generateChangelog(feedbackText, comments);
    changelogTitle = result.title;
    changelogBody = result.body;

    await db.changelogEntry.create({
      data: {
        projectId,
        title: changelogTitle,
        body: changelogBody,
        feedbackIds: [feedbackId],
      },
    });
  }

  // Collect all submitter emails (this feedback + cluster siblings)
  const feedbackToNotify = clusterId
    ? await db.feedback.findMany({
        where: { clusterId, submitterEmail: { not: null }, status: 'shipped' },
        select: { submitterEmail: true, submitterName: true, responses: true },
      })
    : feedback.submitterEmail
      ? [{ submitterEmail: feedback.submitterEmail, submitterName: feedback.submitterName, responses: feedback.responses }]
      : [];

  const recipients = feedbackToNotify
    .filter((f) => f.submitterEmail)
    .map((f) => ({
      email: f.submitterEmail!,
      name: f.submitterName,
      feedbackText: (f.responses as any)?.primary || '',
    }));

  if (recipients.length > 0) {
    await sendShippedEmail(recipients, changelogTitle, changelogBody, projectId, feedback.project.name);
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/v1/feedback/[id]/route.ts
git commit -m "feat: process shipped status with changelog generation and end-user email"
```

---

### Task 5: Public email endpoint for widget

**Files:**
- Create: `src/app/api/v1/feedback/[id]/email/route.ts`

- [ ] **Step 1: Create the public email PATCH endpoint**

Create `src/app/api/v1/feedback/[id]/email/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RateLimiter } from '@/lib/rate-limit';

const limiter = new RateLimiter(5, 60_000);

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const ip = req.headers.get('x-forwarded-for') ?? 'unknown';
  if (!limiter.check(ip)) {
    return NextResponse.json(null, { status: 429 });
  }

  const { id } = params;
  const body = await req.json();
  const email = (body.email || '').trim();

  if (!email || !email.includes('@')) {
    return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
  }

  const feedback = await db.feedback.findUnique({ where: { id } });
  if (!feedback) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  await db.feedback.update({
    where: { id },
    data: { submitterEmail: email },
  });

  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/v1/feedback/[id]/email/route.ts
git commit -m "feat: add public endpoint for widget to set submitter email"
```

---

### Task 6: Changelog API endpoints

**Files:**
- Create: `src/app/api/v1/changelog/[projectId]/route.ts`
- Create: `src/app/api/v1/changelog/[projectId]/exists/route.ts`

- [ ] **Step 1: Create changelog list endpoint**

Create `src/app/api/v1/changelog/[projectId]/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(req: NextRequest, { params }: { params: { projectId: string } }) {
  const { projectId } = params;

  const project = await db.project.findUnique({ where: { id: projectId } });
  if (!project) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const entries = await db.changelogEntry.findMany({
    where: { projectId },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  const result = entries.map((e) => ({
    id: e.id,
    title: e.title,
    body: e.body,
    reportCount: ((e.feedbackIds as string[]) || []).length,
    createdAt: e.createdAt.toISOString(),
  }));

  return NextResponse.json(result, {
    headers: { 'Access-Control-Allow-Origin': '*' },
  });
}
```

- [ ] **Step 2: Create changelog exists endpoint**

Create `src/app/api/v1/changelog/[projectId]/exists/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(req: NextRequest, { params }: { params: { projectId: string } }) {
  const { projectId } = params;

  const entry = await db.changelogEntry.findFirst({
    where: { projectId },
    select: { id: true },
  });

  return NextResponse.json(
    { hasEntries: !!entry },
    { headers: { 'Access-Control-Allow-Origin': '*' } },
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/api/v1/changelog/
git commit -m "feat: add public changelog API endpoints"
```

---

### Task 7: Accept submitterEmail/Name in feedback POST

**Files:**
- Modify: `src/app/api/v1/feedback/route.ts`

- [ ] **Step 1: Add submitter fields to feedback creation**

In `src/app/api/v1/feedback/route.ts`, find the `db.feedback.create` call:

```typescript
  const feedback = await db.feedback.create({
    data: {
      projectId: project.id,
      sentiment: body.sentiment,
      responses: body.responses,
      metadata: body.metadata ?? {},
      screenshotUrl: body.screenshotUrl,
      idempotencyKey,
    },
  });
```

Replace with:

```typescript
  const feedback = await db.feedback.create({
    data: {
      projectId: project.id,
      sentiment: body.sentiment,
      responses: body.responses,
      metadata: body.metadata ?? {},
      screenshotUrl: body.screenshotUrl,
      idempotencyKey,
      submitterEmail: body.submitterEmail || null,
      submitterName: body.submitterName || null,
    },
  });
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/v1/feedback/route.ts
git commit -m "feat: accept submitterEmail and submitterName in feedback POST"
```

---

### Task 8: Public changelog page

**Files:**
- Create: `src/app/changelog/[projectId]/page.tsx`

- [ ] **Step 1: Create the public changelog page**

Create `src/app/changelog/[projectId]/page.tsx`:

```typescript
import { db } from '@/lib/db';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

interface Props {
  params: { projectId: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await db.project.findUnique({ where: { id: params.projectId } });
  if (!project) return { title: 'Not Found' };
  return {
    title: `${project.name} Changelog — Two Cents`,
    description: `See what the ${project.name} team has shipped based on user feedback.`,
    openGraph: {
      title: `${project.name} Changelog`,
      description: `See what the ${project.name} team has shipped based on user feedback.`,
    },
  };
}

function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

export default async function ChangelogPage({ params }: Props) {
  const project = await db.project.findUnique({ where: { id: params.projectId } });
  if (!project) notFound();

  const entries = await db.changelogEntry.findMany({
    where: { projectId: params.projectId },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  return (
    <main
      className="min-h-screen px-6 py-16"
      style={{ background: 'var(--bg)', color: 'var(--text)' }}
    >
      <div className="max-w-xl mx-auto">
        <header className="mb-12">
          <h1
            className="text-3xl font-bold mb-1"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            {project.name}
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Changelog — what we've shipped based on your feedback.
          </p>
        </header>

        {entries.length === 0 ? (
          <div
            className="rounded-lg px-6 py-12 text-center"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
          >
            <div className="text-4xl mb-4">📋</div>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              No updates yet. This team is collecting feedback and will post updates here as they ship.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {entries.map((entry) => {
              const reportCount = ((entry.feedbackIds as string[]) || []).length;
              return (
                <article
                  key={entry.id}
                  className="rounded-lg p-6"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h2 className="text-base font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>
                      ✅ {entry.title}
                    </h2>
                    <span className="text-xs flex-shrink-0 ml-3" style={{ color: 'var(--text-muted)' }}>
                      {timeAgo(entry.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm mb-3" style={{ color: 'var(--text)' }}>
                    {entry.body}
                  </p>
                  {reportCount > 0 && (
                    <span
                      className="text-xs px-2 py-0.5 rounded-full"
                      style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
                    >
                      Based on {reportCount} report{reportCount !== 1 ? 's' : ''}
                    </span>
                  )}
                </article>
              );
            })}
          </div>
        )}

        <footer className="mt-16 text-center">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Powered by <span style={{ fontWeight: 600 }}>Two Cents</span>
          </p>
        </footer>
      </div>
    </main>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/changelog/
git commit -m "feat: add public changelog page"
```

---

### Task 9: Dashboard — add "Shipped" to status pill

**Files:**
- Modify: `src/app/dashboard/feedback-list.tsx`

- [ ] **Step 1: Add shipped status option and color**

In `src/app/dashboard/feedback-list.tsx`, find the `statusOptions` array:

```typescript
const statusOptions = [
  { value: null, label: 'None' },
  { value: 'waiting', label: 'Waiting' },
  { value: 'in_dev', label: 'In Dev' },
  { value: 'delete', label: 'Delete' },
];
```

Replace with:

```typescript
const statusOptions = [
  { value: null, label: 'None' },
  { value: 'waiting', label: 'Waiting' },
  { value: 'in_dev', label: 'In Dev' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delete', label: 'Delete' },
];
```

Find the `statusColors` object:

```typescript
const statusColors: Record<string, { bg: string; color: string }> = {
  waiting: { bg: '#FEF3E2', color: '#B8860B' },
  in_dev: { bg: '#E8F5F2', color: '#1A7F6D' },
  delete: { bg: '#FEE2E2', color: '#DC2626' },
};
```

Replace with:

```typescript
const statusColors: Record<string, { bg: string; color: string }> = {
  waiting: { bg: '#FEF3E2', color: '#B8860B' },
  in_dev: { bg: '#E8F5F2', color: '#1A7F6D' },
  shipped: { bg: '#E8F5E9', color: '#2E7D32' },
  delete: { bg: '#FEE2E2', color: '#DC2626' },
};
```

- [ ] **Step 2: Commit**

```bash
git add src/app/dashboard/feedback-list.tsx
git commit -m "feat: add Shipped status to dashboard feedback list"
```

---

### Task 10: Widget — add user config and submitter fields

**Files:**
- Modify: `packages/widget/src/config.ts`
- Modify: `packages/widget/src/api.ts`

- [ ] **Step 1: Add user to widget config types**

In `packages/widget/src/config.ts`, add to the `TwoCentsConfig` interface (after `apiUrl`):

```typescript
  user?: { email: string; name?: string };
```

Add the same field to `TwoCentsUserConfig` (after `apiUrl?`):

```typescript
  user?: { email: string; name?: string };
```

- [ ] **Step 2: Update API payload to include submitter fields**

In `packages/widget/src/api.ts`, add to the `FeedbackPayload` interface:

```typescript
  submitterEmail?: string;
  submitterName?: string;
```

Add a new function for the email prompt:

```typescript
export async function addSubmitterEmail(
  apiUrl: string,
  feedbackId: string,
  email: string,
): Promise<void> {
  await fetch(`${apiUrl}/api/v1/feedback/${feedbackId}/email`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
}
```

Update `submitFeedback` to return the feedback ID. Change the return type and add the return:

```typescript
export async function submitFeedback(
  apiUrl: string,
  apiKey: string,
  payload: FeedbackPayload,
): Promise<string | null> {
  const res = await fetch(`${apiUrl}/api/v1/feedback`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'x-idempotency-key': payload.idempotencyKey,
    },
    body: JSON.stringify(payload),
  });
  if (res.ok) {
    const data = await res.json();
    return data.id || null;
  }
  return null;
}
```

- [ ] **Step 3: Commit**

```bash
git add packages/widget/src/config.ts packages/widget/src/api.ts
git commit -m "feat: add user config and submitter fields to widget"
```

---

### Task 11: Widget — email prompt and changelog link

**Files:**
- Modify: `packages/widget/src/styles.ts`
- Modify: `packages/widget/src/index.ts`

- [ ] **Step 1: Add styles for email prompt and changelog link**

In `packages/widget/src/styles.ts`, add before the closing backtick of the template string (before `\`;`):

```css
    .tc-email-prompt { text-align: center; padding: 8px 0; }
    .tc-email-prompt p { font-size: 13px; margin-bottom: 10px; color: ${theme.textColor}; opacity: 0.7; }
    .tc-email-input {
      width: 100%; padding: 8px 10px; border: 1px solid #ddd;
      border-radius: 6px; font-family: ${theme.fontFamily}; font-size: 13px;
      margin-bottom: 8px;
    }
    .tc-email-input:focus { outline: none; border-color: ${theme.accentColor}; }
    .tc-email-btn {
      width: 100%; padding: 8px; background: ${theme.accentColor}; color: #fff;
      border: none; border-radius: 6px; font-size: 13px; cursor: pointer; font-weight: 500;
    }
    .tc-email-btn:hover { opacity: 0.9; }
    .tc-email-skip {
      display: block; margin-top: 8px; font-size: 12px;
      color: ${theme.textColor}; opacity: 0.5; background: none;
      border: none; cursor: pointer; text-align: center; width: 100%;
    }
    .tc-changelog-link {
      display: block; text-align: center; margin-top: 12px; padding-top: 12px;
      border-top: 1px solid #eee; font-size: 12px; color: ${theme.accentColor};
      text-decoration: none; font-weight: 500;
    }
    .tc-changelog-link:hover { opacity: 0.8; }
```

- [ ] **Step 2: Update index.ts to wire up email prompt and changelog link**

Replace the entire content of `packages/widget/src/index.ts` with:

```typescript
import { resolveConfig, type TwoCentsUserConfig, type TwoCentsConfig } from './config';
import { detectHostTheme } from './theme';
import { createContainer, destroyContainer } from './container';
import { buildStyles } from './styles';
import { renderTrigger } from './trigger';
import { renderPanel, type FeedbackData } from './panel';
import { collectMetadata } from './metadata';
import { submitFeedback, addSubmitterEmail } from './api';

export interface TwoCentsInstance {
  open: () => void;
  close: () => void;
  destroy: () => void;
  setUser: (user: Record<string, string>) => void;
}

export function init(options: TwoCentsUserConfig): TwoCentsInstance {
  const detected = detectHostTheme();
  const config: TwoCentsConfig = resolveConfig({
    ...options,
    theme: { ...detected, ...options.theme },
  });

  const { shadowRoot } = createContainer();
  const style = document.createElement('style');
  style.textContent = buildStyles(config.theme);
  shadowRoot.appendChild(style);

  const root = document.createElement('div');
  shadowRoot.appendChild(root);

  let customMeta: Record<string, string> = {};
  const dnt = config.respectDNT && navigator.doNotTrack === '1';

  // Check for changelog entries and add link if they exist
  checkChangelog(config.apiUrl, config.key, root);

  const panel = renderPanel(root, config, async (data: FeedbackData) => {
    const metadata = collectMetadata(dnt);
    const idempotencyKey = crypto.randomUUID();
    const feedbackId = await submitFeedback(config.apiUrl, config.key, {
      sentiment: data.sentiment,
      responses: data.responses,
      metadata: { ...metadata, ...customMeta },
      idempotencyKey,
      customMetadata: config.metadata,
      submitterEmail: config.user?.email,
      submitterName: config.user?.name,
    });
    config.onSubmit?.(data);
    panel.close();
    isOpen = false;

    if (config.user?.email || !feedbackId) {
      // User already identified or submission failed — just show thank you
      showThankYou(root);
    } else {
      // Anonymous user — show email prompt
      showEmailPrompt(root, config.apiUrl, feedbackId);
    }
  });

  let isOpen = false;
  renderTrigger(root, config, () => {
    if (isOpen) { panel.close(); isOpen = false; }
    else { panel.open(); isOpen = true; }
  });

  return {
    open: () => panel.open(),
    close: () => panel.close(),
    destroy: () => destroyContainer(),
    setUser: (user) => { customMeta = { ...customMeta, ...user }; },
  };
}

function showThankYou(root: HTMLElement): void {
  const panel = root.querySelector('.tc-panel');
  if (!panel) return;
  panel.innerHTML = '<div class="tc-thank-you">Thanks for your feedback!</div>';
  setTimeout(() => panel.classList.remove('open'), 2000);
}

function showEmailPrompt(root: HTMLElement, apiUrl: string, feedbackId: string): void {
  const panel = root.querySelector('.tc-panel');
  if (!panel) return;

  panel.innerHTML = `
    <div class="tc-email-prompt">
      <p>Want to know when we act on this?</p>
      <input type="email" class="tc-email-input" placeholder="your@email.com" />
      <button class="tc-email-btn">Notify me</button>
      <button class="tc-email-skip">Skip</button>
    </div>
  `;

  const input = panel.querySelector('.tc-email-input') as HTMLInputElement;
  const btn = panel.querySelector('.tc-email-btn') as HTMLButtonElement;
  const skip = panel.querySelector('.tc-email-skip') as HTMLButtonElement;

  btn.addEventListener('click', async () => {
    const email = input.value.trim();
    if (!email || !email.includes('@')) return;
    btn.textContent = '...';
    await addSubmitterEmail(apiUrl, feedbackId, email);
    panel.innerHTML = '<div class="tc-thank-you">You\'ll hear from us! ✉️</div>';
    setTimeout(() => panel.classList.remove('open'), 2000);
  });

  skip.addEventListener('click', () => {
    panel.innerHTML = '<div class="tc-thank-you">Thanks for your feedback!</div>';
    setTimeout(() => panel.classList.remove('open'), 2000);
  });
}

async function checkChangelog(apiUrl: string, apiKey: string, root: HTMLElement): Promise<void> {
  try {
    // We need the projectId — get it by looking up from the API key
    // The exists endpoint needs projectId, but the widget only has the API key.
    // We'll add a query param to look up by key instead.
    const res = await fetch(`${apiUrl}/api/v1/changelog/check?key=${encodeURIComponent(apiKey)}`);
    if (!res.ok) return;
    const data = await res.json();
    if (data.hasEntries && data.projectId) {
      // Wait for panel to be rendered, then append link
      const observer = new MutationObserver(() => {
        const panel = root.querySelector('.tc-panel');
        if (panel && !panel.querySelector('.tc-changelog-link')) {
          const link = document.createElement('a');
          link.className = 'tc-changelog-link';
          link.href = `${apiUrl}/changelog/${data.projectId}`;
          link.target = '_blank';
          link.textContent = 'See what we\'ve shipped →';
          panel.appendChild(link);
          observer.disconnect();
        }
      });
      observer.observe(root, { childList: true, subtree: true });
    }
  } catch {
    // Silent fail — changelog link is optional
  }
}

// Re-export key types for consumers
export type { TwoCentsUserConfig, TwoCentsConfig, ThemeConfig } from './config';
export type { FeedbackData } from './panel';
export type { FeedbackPayload } from './api';
export type { Metadata } from './metadata';

// Auto-init from script tag data attributes
if (typeof document !== 'undefined') {
  const script = document.currentScript as HTMLScriptElement | null;
  if (script?.dataset.key) {
    const scriptUrl = new URL(script.src);
    const apiUrl = scriptUrl.origin;
    init({ key: script.dataset.key, apiUrl });
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add packages/widget/src/styles.ts packages/widget/src/index.ts
git commit -m "feat: add email prompt and changelog link to widget"
```

---

### Task 12: Changelog check endpoint (by API key)

The widget only knows the public API key, not the projectId. We need an endpoint that looks up by key.

**Files:**
- Create: `src/app/api/v1/changelog/check/route.ts`

- [ ] **Step 1: Create the check endpoint**

Create `src/app/api/v1/changelog/check/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get('key');
  if (!key) {
    return NextResponse.json({ hasEntries: false }, {
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  }

  const project = await db.project.findUnique({ where: { apiKeyPublic: key } });
  if (!project) {
    return NextResponse.json({ hasEntries: false }, {
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  }

  const entry = await db.changelogEntry.findFirst({
    where: { projectId: project.id },
    select: { id: true },
  });

  return NextResponse.json(
    { hasEntries: !!entry, projectId: project.id },
    { headers: { 'Access-Control-Allow-Origin': '*' } },
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/v1/changelog/check/route.ts
git commit -m "feat: add changelog check endpoint for widget (lookup by API key)"
```

---

### Task 13: Build widget and deploy

**Files:**
- Build: `packages/widget`
- Deploy: Vercel production

- [ ] **Step 1: Build the widget**

Run: `cd /Users/ryanhaugland/two-cents/packages/widget && npx vite build`
Expected: Build succeeds, outputs to `dist/`

- [ ] **Step 2: Copy widget build to backend public folder**

Run: `cp /Users/ryanhaugland/two-cents/packages/widget/dist/widget.js /Users/ryanhaugland/two-cents/packages/backend/public/v1/widget.js`

- [ ] **Step 3: Deploy to Vercel**

Run: `cd /Users/ryanhaugland/two-cents/packages/backend && npx vercel --prod`
Expected: Deployment succeeds

- [ ] **Step 4: Commit**

```bash
git add public/v1/widget.js
git commit -m "feat: build and deploy widget with email prompt and changelog link"
```

---

## Self-Review

**Spec coverage check:**
- ✅ ChangelogEntry model — Task 1
- ✅ submitterEmail/Name on Feedback — Task 1
- ✅ "shipped" status — Tasks 4, 9
- ✅ AI changelog generation — Task 2
- ✅ Cluster dedup for changelog — Task 4 (processShipped)
- ✅ End-user "we shipped it" email — Tasks 3, 4
- ✅ Identify API (user config) — Task 10
- ✅ Optional email prompt — Task 11
- ✅ Changelog link in widget — Tasks 11, 12
- ✅ Public changelog page — Task 8
- ✅ Changelog API endpoints — Tasks 6, 12
- ✅ Public email PATCH endpoint — Task 5
- ✅ Accept submitter fields in POST — Task 7
- ✅ Shipped in status change emails — Task 3
- ✅ Shipped in dashboard status pill — Task 9
- ✅ Widget build + deploy — Task 13

**Placeholder scan:** No TBDs, TODOs, or vague instructions found. All code blocks are complete.

**Type consistency:** `generateChangelog` returns `{ title, body }` — matches usage in Task 4. `sendShippedEmail` signature matches call in Task 4. `addSubmitterEmail` signature matches call in Task 11. `FeedbackPayload` additions match usage in Task 11.
