# Cost Alerts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add cost threshold alerts that trigger when spending exceeds configured limits, appearing in the inbox as a new red/coral item type.

**Architecture:** New `CostAlert` and `CostAlertEvent` Prisma models. Alert evaluation runs inline in the existing `POST /api/v1/costs` route after inserting entries. Alert events surface in the inbox via a new `'alert'` item type with red/coral styling. Alert CRUD lives in a new `/api/v1/alerts` route. Alert management UI is a collapsible section in the costs dashboard.

**Tech Stack:** Next.js 14 App Router, Prisma/PostgreSQL, React client components

---

## File Structure

| File | Action | Responsibility |
|------|--------|---------------|
| `prisma/schema.prisma` | Modify | Add CostAlert and CostAlertEvent models |
| `src/app/api/v1/costs/route.ts` | Modify | Add alert evaluation after cost entry creation |
| `src/app/api/v1/alerts/route.ts` | Create | CRUD for alert configurations |
| `src/app/api/v1/alerts/dismiss/route.ts` | Create | Dismiss alert events (set readAt) |
| `src/app/dashboard/page.tsx` | Modify | Fetch alert events in InboxTab, pass alerts to CostsTab |
| `src/app/dashboard/inbox-content.tsx` | Modify | Add 'alert' type, filter tab, red/coral styling, dismiss button |
| `src/app/dashboard/costs-content.tsx` | Modify | Add alerts management section |
| `src/app/dashboard/stage-content.tsx` | Modify | Handle alert items in stage views |
| `src/app/dashboard/layout.tsx` | Modify | Add alert count to inbox badge |

---

### Task 1: Prisma Schema — Add CostAlert and CostAlertEvent models

**Files:**
- Modify: `prisma/schema.prisma`

- [ ] **Step 1: Add CostAlert model to schema**

Add after the `CostEntry` model block (after line 217):

```prisma
model CostAlert {
  id              String           @id @default(cuid())
  projectId       String
  name            String
  scope           String           // "provider" | "project" | "entry"
  provider        String?          // only used when scope = "provider"
  threshold       Float
  enabled         Boolean          @default(true)
  lastTriggeredAt DateTime?
  createdAt       DateTime         @default(now())
  project         Project          @relation(fields: [projectId], references: [id])
  events          CostAlertEvent[]

  @@index([projectId, enabled])
}

model CostAlertEvent {
  id           String    @id @default(cuid())
  alertId      String
  projectId    String
  currentSpend Float
  threshold    Float
  message      String
  readAt       DateTime?
  createdAt    DateTime  @default(now())
  alert        CostAlert @relation(fields: [alertId], references: [id])
  project      Project   @relation(fields: [projectId], references: [id])

  @@index([projectId, readAt])
  @@index([alertId])
}
```

- [ ] **Step 2: Add relations to Project model**

In the `Project` model, add these two relation fields after the `tasks` line:

```prisma
  costAlerts       CostAlert[]
  costAlertEvents  CostAlertEvent[]
```

- [ ] **Step 3: Run migration**

Run: `npx prisma migrate dev --name add-cost-alerts`
Expected: Migration created and applied successfully, Prisma client regenerated.

- [ ] **Step 4: Commit**

```bash
cd /Users/ryanhaugland/two-cents
git add packages/backend/prisma/schema.prisma packages/backend/prisma/migrations/
git commit -m "feat: add CostAlert and CostAlertEvent models"
```

---

### Task 2: Alerts CRUD API

**Files:**
- Create: `src/app/api/v1/alerts/route.ts`

- [ ] **Step 1: Create the alerts CRUD route**

Create `src/app/api/v1/alerts/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

// GET — list alerts for user's projects
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    select: { projectId: true },
  });
  const projectIds = memberships.map((m) => m.projectId);

  const alerts = await db.costAlert.findMany({
    where: { projectId: { in: projectIds } },
    include: { project: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(alerts.map((a) => ({
    id: a.id,
    projectId: a.projectId,
    projectName: a.project.name,
    name: a.name,
    scope: a.scope,
    provider: a.provider,
    threshold: a.threshold,
    enabled: a.enabled,
    lastTriggeredAt: a.lastTriggeredAt?.toISOString() || null,
    createdAt: a.createdAt.toISOString(),
  })));
}

// POST — create a new alert
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { projectId, name, scope, provider, threshold } = await req.json();

  if (!projectId || !name?.trim() || !scope || typeof threshold !== 'number' || threshold <= 0) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  const validScopes = ['provider', 'project', 'entry'];
  if (!validScopes.includes(scope)) {
    return NextResponse.json({ error: 'Invalid scope' }, { status: 400 });
  }

  if (scope === 'provider' && !provider?.trim()) {
    return NextResponse.json({ error: 'Provider required for provider scope' }, { status: 400 });
  }

  // Verify membership
  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: session.userId } },
  });
  if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

  const alert = await db.costAlert.create({
    data: {
      projectId,
      name: name.trim(),
      scope,
      provider: scope === 'provider' ? provider.trim() : null,
      threshold,
    },
  });

  return NextResponse.json(alert);
}

// PATCH — update alert (toggle enabled, edit threshold)
export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id, enabled, threshold, name } = await req.json();
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const alert = await db.costAlert.findUnique({ where: { id }, select: { projectId: true } });
  if (!alert) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId: alert.projectId, userId: session.userId } },
  });
  if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

  const data: any = {};
  if (typeof enabled === 'boolean') data.enabled = enabled;
  if (typeof threshold === 'number' && threshold > 0) data.threshold = threshold;
  if (name?.trim()) data.name = name.trim();

  const updated = await db.costAlert.update({ where: { id }, data });
  return NextResponse.json(updated);
}

// DELETE — remove an alert
export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await req.json();
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const alert = await db.costAlert.findUnique({ where: { id }, select: { projectId: true } });
  if (!alert) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId: alert.projectId, userId: session.userId } },
  });
  if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

  // Delete events first, then the alert
  await db.costAlertEvent.deleteMany({ where: { alertId: id } });
  await db.costAlert.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/ryanhaugland/two-cents
git add packages/backend/src/app/api/v1/alerts/route.ts
git commit -m "feat: add alerts CRUD API"
```

---

### Task 3: Alert Dismiss API

**Files:**
- Create: `src/app/api/v1/alerts/dismiss/route.ts`

- [ ] **Step 1: Create the dismiss route**

Create `src/app/api/v1/alerts/dismiss/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { eventId } = await req.json();
  if (!eventId) return NextResponse.json({ error: 'eventId required' }, { status: 400 });

  const event = await db.costAlertEvent.findUnique({
    where: { id: eventId },
    select: { projectId: true },
  });
  if (!event) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId: event.projectId, userId: session.userId } },
  });
  if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

  await db.costAlertEvent.update({
    where: { id: eventId },
    data: { readAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/ryanhaugland/two-cents
git add packages/backend/src/app/api/v1/alerts/dismiss/route.ts
git commit -m "feat: add alert dismiss endpoint"
```

---

### Task 4: Alert Evaluation in Costs Route

**Files:**
- Modify: `src/app/api/v1/costs/route.ts`

- [ ] **Step 1: Add alert evaluation function**

Add this function at the bottom of `src/app/api/v1/costs/route.ts` (after the GET handler):

```typescript
async function evaluateAlerts(projectId: string, newEntry: { provider: string; cost: number }) {
  const alerts = await db.costAlert.findMany({
    where: { projectId, enabled: true },
  });

  if (alerts.length === 0) return;

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  for (const alert of alerts) {
    // Skip if already triggered within the last 30 days
    if (alert.lastTriggeredAt && alert.lastTriggeredAt > thirtyDaysAgo) continue;

    let currentSpend = 0;
    let message = '';

    if (alert.scope === 'entry') {
      if (newEntry.cost <= alert.threshold) continue;
      currentSpend = newEntry.cost;
      message = `Single cost entry of $${newEntry.cost.toFixed(2)} from ${newEntry.provider} exceeded $${alert.threshold.toFixed(2)} limit`;
    } else if (alert.scope === 'provider') {
      if (!alert.provider) continue;
      const result = await db.costEntry.aggregate({
        where: { projectId, provider: alert.provider, createdAt: { gte: thirtyDaysAgo } },
        _sum: { cost: true },
      });
      currentSpend = result._sum.cost || 0;
      if (currentSpend <= alert.threshold) continue;
      message = `${alert.provider} spend reached $${currentSpend.toFixed(2)} in the last 30 days, exceeding $${alert.threshold.toFixed(2)} limit`;
    } else if (alert.scope === 'project') {
      const result = await db.costEntry.aggregate({
        where: { projectId, createdAt: { gte: thirtyDaysAgo } },
        _sum: { cost: true },
      });
      currentSpend = result._sum.cost || 0;
      if (currentSpend <= alert.threshold) continue;
      message = `Total project spend reached $${currentSpend.toFixed(2)} in the last 30 days, exceeding $${alert.threshold.toFixed(2)} limit`;
    }

    // Threshold exceeded — create event and update alert
    await db.$transaction([
      db.costAlertEvent.create({
        data: {
          alertId: alert.id,
          projectId,
          currentSpend,
          threshold: alert.threshold,
          message,
        },
      }),
      db.costAlert.update({
        where: { id: alert.id },
        data: { lastTriggeredAt: new Date() },
      }),
    ]);
  }
}
```

- [ ] **Step 2: Call evaluateAlerts after entry creation**

In the POST handler, after the `createMany` call (line 60) and before the return statement (line 62), add:

```typescript
  // Evaluate cost alerts for affected projects
  const affectedProjectIds = [...new Set(validEntries.map((e) => e.projectId))];
  for (const pid of affectedProjectIds) {
    const lastEntry = validEntries.filter((e) => e.projectId === pid).pop()!;
    await evaluateAlerts(pid, { provider: lastEntry.provider, cost: lastEntry.cost });
  }
```

- [ ] **Step 3: Commit**

```bash
cd /Users/ryanhaugland/two-cents
git add packages/backend/src/app/api/v1/costs/route.ts
git commit -m "feat: evaluate cost alerts on new cost entries"
```

---

### Task 5: Inbox Integration — Fetch Alert Events

**Files:**
- Modify: `src/app/dashboard/page.tsx`
- Modify: `src/app/dashboard/layout.tsx`

- [ ] **Step 1: Update InboxTab to fetch alert events**

In `src/app/dashboard/page.tsx`, in the `InboxTab` function, after the feedback query and serialization (after the `const serialized = feedback.map(...)` block, before `const membersWithProject`), add:

```typescript
  // Fetch unread cost alert events
  const alertEvents = await db.costAlertEvent.findMany({
    where: {
      projectId: { in: projectIds },
      readAt: null,
    },
    include: {
      project: { select: { id: true, name: true } },
      alert: { select: { name: true, scope: true, provider: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  const serializedAlerts = alertEvents.map((e) => ({
    id: `alert-${e.id}`,
    projectId: e.project.id,
    projectName: e.project.name,
    sentiment: 0,
    category: e.alert.scope === 'provider' ? 'Provider Alert' : e.alert.scope === 'project' ? 'Project Alert' : 'Spike Alert',
    responses: { primary: e.message },
    votes: 0,
    status: null,
    owner: null,
    type: 'alert',
    supportCategory: null,
    replyToken: null,
    cluster: null,
    comments: [],
    tags: [],
    subscriptions: [],
    createdAt: e.createdAt.toISOString(),
  }));
```

- [ ] **Step 2: Pass alert items to InboxContent**

Update the `items` prop passed to `InboxContent` to merge alerts:

Change:
```typescript
        items={serialized}
```
To:
```typescript
        items={[...serialized, ...serializedAlerts]}
```

- [ ] **Step 3: Update layout.tsx to include alert count in inbox badge**

In `src/app/dashboard/layout.tsx`, add an alert count query to the `Promise.all` array. Change the destructuring from:

```typescript
  const [feedbackCount, supportCount, ponderingCount, askingCount, workingCount, completedCount] = await Promise.all([
```

To:

```typescript
  const [feedbackCount, supportCount, ponderingCount, askingCount, workingCount, completedCount, alertCount] = await Promise.all([
```

And add this as the last item in the Promise.all array:

```typescript
    db.costAlertEvent.count({ where: { projectId: { in: projectIds }, readAt: null } }),
```

Then update the `inboxCount` calculation from:
```typescript
  const inboxCount = feedbackCount + supportCount;
```
To:
```typescript
  const inboxCount = feedbackCount + supportCount + alertCount;
```

- [ ] **Step 4: Commit**

```bash
cd /Users/ryanhaugland/two-cents
git add packages/backend/src/app/dashboard/page.tsx packages/backend/src/app/dashboard/layout.tsx
git commit -m "feat: fetch cost alert events in inbox and count in badge"
```

---

### Task 6: Inbox UI — Alert Type, Filter Tab, Styling, Dismiss

**Files:**
- Modify: `src/app/dashboard/inbox-content.tsx`

- [ ] **Step 1: Add 'alert' to filter type**

Change the `filterType` state type from:
```typescript
  const [filterType, setFilterType] = useState<'all' | 'feedback' | 'support'>('all');
```
To:
```typescript
  const [filterType, setFilterType] = useState<'all' | 'feedback' | 'support' | 'alert'>('all');
```

- [ ] **Step 2: Add Alerts filter tab**

In the filter tabs JSX, change the array from:
```typescript
            {([['all', 'All'], ['feedback', 'Feedback'], ['support', 'Support']] as const).map(([key, label]) => (
```
To:
```typescript
            {([['all', 'All'], ['feedback', 'Feedback'], ['support', 'Support'], ['alert', 'Alerts']] as const).map(([key, label]) => (
```

- [ ] **Step 3: Update type color for alerts**

Change the `typeColor` variable from:
```typescript
              const typeColor = item.type === 'support' ? '#D97706' : 'var(--accent)';
```
To:
```typescript
              const typeColor = item.type === 'support' ? '#D97706' : item.type === 'alert' ? '#DC2626' : 'var(--accent)';
```

- [ ] **Step 4: Add alert category pill in list items**

After the support category pill block (the `{item.type === 'support' && item.supportCategory && (` block), add:

```tsx
                      {item.type === 'alert' && item.category && (
                        <span
                          className="text-[10px] font-medium px-2 py-0.5 rounded-full inline-block mb-1"
                          style={{ background: '#FEE2E2', color: '#DC2626' }}
                        >
                          {item.category}
                        </span>
                      )}
```

- [ ] **Step 5: Update type label in list items**

Change the type label text from:
```typescript
                          {item.type === 'support' ? 'Support' : 'Feedback'}
```
To:
```typescript
                          {item.type === 'alert' ? 'Cost Alert' : item.type === 'support' ? 'Support' : 'Feedback'}
```

- [ ] **Step 6: Update detail panel header type label**

Change:
```typescript
                  {selected.type === 'support' ? 'Support request' : 'Feedback'} &middot;
```
To:
```typescript
                  {selected.type === 'alert' ? 'Cost Alert' : selected.type === 'support' ? 'Support request' : 'Feedback'} &middot;
```

- [ ] **Step 7: Add dismiss state and function**

After the `emailSent` state, add:

```typescript
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());
```

After the `sendComment` function, add:

```typescript
  async function dismissAlert(alertItemId: string) {
    const eventId = alertItemId.replace('alert-', '');
    const res = await fetch('/api/v1/alerts/dismiss', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId }),
    });
    if (res.ok) {
      setDismissedIds((prev) => new Set([...prev, alertItemId]));
      if (selectedId === alertItemId) setSelectedId(null);
    }
  }
```

- [ ] **Step 8: Filter out dismissed alerts**

In the `notStaged` filter, change from:
```typescript
  const notStaged = filtered.filter((item) => !stagedIds.has(item.id));
```
To:
```typescript
  const notStaged = filtered.filter((item) => !stagedIds.has(item.id) && !dismissedIds.has(item.id));
```

- [ ] **Step 9: Update bottom action area for alerts**

Replace the current bottom action area (the `<div style={{ padding: '12px 24px' }}>` block with the Claim button) with a conditional that handles alerts separately:

Change the bottom action area from:
```tsx
              <div style={{ padding: '12px 24px' }}>
                <button
                  onClick={() => setStage(selected.id, 'pondering')}
                  ...
```

To:
```tsx
              {selected.type === 'alert' ? (
                <div style={{ padding: '12px 24px' }} className="flex items-center gap-3">
                  <button
                    onClick={() => dismissAlert(selected.id)}
                    className="px-5 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2"
                    style={{
                      background: '#FEE2E2',
                      color: '#DC2626',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.3" />
                      <path d="M4.5 7.5L6 9L9.5 5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Dismiss
                  </button>
                  <button
                    onClick={() => setStage(selected.id, 'pondering')}
                    disabled={stagingId === selected.id}
                    className="px-5 py-2.5 rounded-lg text-sm font-medium text-white flex items-center gap-2"
                    style={{
                      background: 'var(--accent)',
                      border: 'none',
                      cursor: 'pointer',
                      opacity: stagingId === selected.id ? 0.5 : 1,
                    }}
                  >
                    {stagingId === selected.id ? 'Claiming...' : 'Claim'}
                  </button>
                  <a
                    href="/dashboard?tab=costs"
                    className="text-[12px] font-medium no-underline ml-auto"
                    style={{ color: 'var(--accent)' }}
                  >
                    View Costs Dashboard &rarr;
                  </a>
                </div>
              ) : (
                <div style={{ padding: '12px 24px' }}>
                  <button
                    onClick={() => setStage(selected.id, 'pondering')}
                    disabled={stagingId === selected.id}
                    className="px-5 py-2.5 rounded-lg text-sm font-medium text-white flex items-center gap-2"
                    style={{
                      background: 'var(--accent)',
                      border: 'none',
                      cursor: 'pointer',
                      opacity: stagingId === selected.id ? 0.5 : 1,
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M7 1v5M4.5 3.5L7 6l2.5-2.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M2 8v3a1 1 0 001 1h8a1 1 0 001-1V8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                    </svg>
                    {stagingId === selected.id ? 'Claiming...' : 'Claim'}
                  </button>
                  <p className="text-[11px] mt-1.5" style={{ color: 'var(--text-muted)' }}>
                    Moves this item into your Pondering stage
                  </p>
                </div>
              )}
```

- [ ] **Step 10: Commit**

```bash
cd /Users/ryanhaugland/two-cents
git add packages/backend/src/app/dashboard/inbox-content.tsx
git commit -m "feat: add alert type to inbox with red/coral styling and dismiss"
```

---

### Task 7: Costs Dashboard — Alert Management UI

**Files:**
- Modify: `src/app/dashboard/costs-content.tsx`
- Modify: `src/app/dashboard/page.tsx`

- [ ] **Step 1: Update CostsContent props to accept alerts**

In `src/app/dashboard/costs-content.tsx`, add an `AlertConfig` interface and update the component props:

After the `Project` interface, add:

```typescript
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
```

Update the component signature from:
```typescript
export function CostsContent({
  entries,
  summary,
  projects,
}: {
  entries: CostEntry[];
  summary: Summary;
  projects: Project[];
}) {
```
To:
```typescript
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
```

- [ ] **Step 2: Add alert management state**

After the `saving` state variable, add:

```typescript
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
```

- [ ] **Step 3: Add alerts management section JSX**

In the JSX, after the closing `</div>` of the `{addingEntry && (...)}` block and before the `{/* Summary cards */}` comment, add:

```tsx
      {/* Alerts */}
      <div className="mb-6">
        <button
          onClick={() => setShowAlerts(!showAlerts)}
          className="flex items-center gap-2 text-sm font-medium px-3 py-2 rounded-lg"
          style={{ background: showAlerts ? '#DC2626' : 'var(--card-bg, #FAF8F5)', border: '1px solid var(--border)', cursor: 'pointer', color: showAlerts ? '#fff' : 'var(--foreground)' }}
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
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full" style={{ background: '#FEE2E2', color: '#DC2626' }}>
                          {a.scope === 'provider' ? `Provider: ${a.provider}` : a.scope === 'project' ? 'Project total' : 'Per entry'}
                        </span>
                        <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          Threshold: ${a.threshold.toFixed(2)}
                        </span>
                        {a.lastTriggeredAt && (
                          <span className="text-[10px]" style={{ color: '#DC2626' }}>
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
                      style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)', outline: 'none' }}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>Project</label>
                    <select
                      value={alertProject}
                      onChange={(e) => setAlertProject(e.target.value)}
                      className="w-full text-sm rounded-lg px-3 py-2"
                      style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)' }}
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
                      style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)' }}
                    >
                      <option value="provider">Per Provider (30-day rolling)</option>
                      <option value="project">Per Project (30-day rolling)</option>
                      <option value="entry">Per Entry (single spike)</option>
                    </select>
                  </div>
                  {alertScope === 'provider' && (
                    <div>
                      <label className="text-[11px] font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>Provider</label>
                      <input
                        value={alertProvider}
                        onChange={(e) => setAlertProvider(e.target.value)}
                        placeholder="e.g. OpenAI, Anthropic"
                        className="w-full text-sm rounded-lg px-3 py-2"
                        style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)', outline: 'none' }}
                      />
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
                      style={{ border: '1px solid var(--border)', background: 'var(--card-bg, #fff)', outline: 'none' }}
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
```

- [ ] **Step 4: Update CostsTab in page.tsx to fetch and pass alerts**

In `src/app/dashboard/page.tsx`, in the `CostsTab` function, after the `const projects = memberships.map(...)` line, add:

```typescript
  const alerts = await db.costAlert.findMany({
    where: { projectId: { in: projectIds } },
    include: { project: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  });

  const serializedAlerts = alerts.map((a) => ({
    id: a.id,
    projectId: a.projectId,
    projectName: a.project.name,
    name: a.name,
    scope: a.scope,
    provider: a.provider,
    threshold: a.threshold,
    enabled: a.enabled,
    lastTriggeredAt: a.lastTriggeredAt?.toISOString() || null,
  }));
```

Then update the `CostsContent` JSX to pass the alerts prop:

```tsx
    <CostsContent
      entries={serialized}
      summary={summary}
      projects={projects}
      alerts={serializedAlerts}
    />
```

- [ ] **Step 5: Commit**

```bash
cd /Users/ryanhaugland/two-cents
git add packages/backend/src/app/dashboard/costs-content.tsx packages/backend/src/app/dashboard/page.tsx
git commit -m "feat: add alert management UI to costs dashboard"
```

---

### Task 8: Stage Content — Handle Alert Items

**Files:**
- Modify: `src/app/dashboard/stage-content.tsx`

- [ ] **Step 1: Update alert type color in stage cards**

In the `typeColor` assignment inside the items map, it currently reads:
```typescript
            const typeColor = item.type === 'support' ? '#D97706' : 'var(--accent)';
```

Change to:
```typescript
            const typeColor = item.type === 'support' ? '#D97706' : item.type === 'alert' ? '#DC2626' : 'var(--accent)';
```

- [ ] **Step 2: Update type badge colors in stage cards**

In the type badge span, change:
```typescript
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: item.type === 'support' ? '#FEF3C7' : '#F3F4F6', color: item.type === 'support' ? '#D97706' : '#6B7280' }}>
                      {item.type === 'support' ? 'Support' : 'Feedback'}
```

To:
```typescript
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: item.type === 'alert' ? '#FEE2E2' : item.type === 'support' ? '#FEF3C7' : '#F3F4F6', color: item.type === 'alert' ? '#DC2626' : item.type === 'support' ? '#D97706' : '#6B7280' }}>
                      {item.type === 'alert' ? 'Cost Alert' : item.type === 'support' ? 'Support' : 'Feedback'}
```

- [ ] **Step 3: Commit**

```bash
cd /Users/ryanhaugland/two-cents
git add packages/backend/src/app/dashboard/stage-content.tsx
git commit -m "feat: handle alert items in stage views"
```

---

### Task 9: Deploy and Verify

- [ ] **Step 1: Run TypeScript check**

Run: `npx tsc --noEmit`
Expected: No errors

- [ ] **Step 2: Deploy to Vercel**

Run: `cd /Users/ryanhaugland/two-cents/packages/backend && npx vercel --prod --yes`
Expected: Deployment succeeds

- [ ] **Step 3: Verify end-to-end**

1. Go to `/dashboard?tab=costs`, click "Alerts", create a test alert (e.g. scope=entry, threshold=$0.01)
2. Log a cost entry above the threshold
3. Check inbox — alert should appear with red/coral border
4. Open the alert, verify dismiss and claim buttons work
5. Verify the Alerts filter tab works

- [ ] **Step 4: Final commit**

```bash
cd /Users/ryanhaugland/two-cents
git add -A
git commit -m "feat: cost alerts with inbox integration"
```
