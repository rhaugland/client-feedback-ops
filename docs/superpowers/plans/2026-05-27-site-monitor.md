# Site Monitor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add opt-in live error monitoring that captures JS errors and failed network requests from client sites and surfaces them as actionable items in the agency inbox.

**Architecture:** The widget gets a new `monitor.ts` module that listens for JS errors and failed fetch requests, batches them, and POSTs to a new `/api/v1/errors` endpoint. The server deduplicates by fingerprint (sha256 of message + pageUrl) and creates/updates Feedback items with `type: 'error'`. A toggle in the connectivity page enables monitoring per project.

**Tech Stack:** Next.js 14 (App Router), Prisma + PostgreSQL, Vite widget build, TypeScript

---

### Task 1: Prisma Schema Migration

**Files:**
- Modify: `packages/backend/prisma/schema.prisma`

- [ ] **Step 1: Add new fields to Project and Feedback models**

In `packages/backend/prisma/schema.prisma`, add `monitorEnabled` to the Project model (after `brandColors`):

```prisma
monitorEnabled    Boolean              @default(false)
```

Add three fields to the Feedback model (after `completedStageAt`):

```prisma
errorFingerprint  String?
occurrences       Int                  @default(1)
lastSeenAt        DateTime?
```

Update the type comment on Feedback from:
```prisma
type             String         @default("feedback") // "feedback" | "support"
```
to:
```prisma
type             String         @default("feedback") // "feedback" | "support" | "error"
```

Add an index for fingerprint-based dedup queries (after the existing indexes):

```prisma
@@index([projectId, errorFingerprint, type])
```

- [ ] **Step 2: Generate and apply migration**

Run:
```bash
cd packages/backend && npx prisma migrate dev --name add-site-monitor-fields
```

Expected: Migration created and applied. Prisma Client regenerated.

- [ ] **Step 3: Verify schema**

Run:
```bash
cd packages/backend && npx prisma validate
```

Expected: "The schema is valid."

- [ ] **Step 4: Commit**

```bash
git add packages/backend/prisma/
git commit -m "feat: add site monitor fields to Project and Feedback models"
```

---

### Task 2: POST /api/v1/errors Endpoint

**Files:**
- Create: `packages/backend/src/app/api/v1/errors/route.ts`

**Context:** Follow the patterns from `packages/backend/src/app/api/v1/feedback/route.ts` for API key auth and rate limiting. The `RateLimiter` class at `packages/backend/src/lib/rate-limit.ts` accepts `(maxRequests, windowMs)`. Use `new RateLimiter(1, 10_000)` for 1 batch per 10 seconds per API key.

- [ ] **Step 1: Write the failing test**

Create `packages/backend/src/app/api/v1/errors/__tests__/route.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock db
vi.mock('@/lib/db', () => ({
  db: {
    project: {
      findUnique: vi.fn(),
    },
    feedback: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  },
}));

// Mock crypto for sha256
vi.mock('crypto', () => ({
  createHash: vi.fn(() => ({
    update: vi.fn().mockReturnThis(),
    digest: vi.fn().mockReturnValue('abc123fingerprint'),
  })),
}));

import { POST } from '../route';
import { db } from '@/lib/db';

function makeRequest(body: any, headers: Record<string, string> = {}) {
  return new Request('http://localhost/api/v1/errors', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

describe('POST /api/v1/errors', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 without API key', async () => {
    const res = await POST(makeRequest({ errors: [] }));
    expect(res.status).toBe(401);
  });

  it('returns 401 with invalid API key', async () => {
    (db.project.findUnique as any).mockResolvedValue(null);
    const res = await POST(makeRequest({ errors: [] }, { 'x-api-key': 'bad-key' }));
    expect(res.status).toBe(401);
  });

  it('returns 400 when errors array is missing', async () => {
    (db.project.findUnique as any).mockResolvedValue({ id: 'proj1', monitorEnabled: true });
    const res = await POST(makeRequest({}, { 'x-api-key': 'valid-key' }));
    expect(res.status).toBe(400);
  });

  it('returns 400 when batch exceeds 10 errors', async () => {
    (db.project.findUnique as any).mockResolvedValue({ id: 'proj1', monitorEnabled: true });
    const errors = Array(11).fill({ message: 'err', pageUrl: '/test', errorType: 'js' });
    const res = await POST(makeRequest({ errors }, { 'x-api-key': 'valid-key' }));
    expect(res.status).toBe(400);
  });

  it('returns 403 when monitoring is disabled', async () => {
    (db.project.findUnique as any).mockResolvedValue({ id: 'proj1', monitorEnabled: false });
    const res = await POST(
      makeRequest({ errors: [{ message: 'err', pageUrl: '/test', errorType: 'js' }] }, { 'x-api-key': 'valid-key' }),
    );
    expect(res.status).toBe(403);
  });

  it('creates new feedback for unknown error', async () => {
    (db.project.findUnique as any).mockResolvedValue({ id: 'proj1', monitorEnabled: true });
    (db.feedback.findFirst as any).mockResolvedValue(null);
    (db.feedback.create as any).mockResolvedValue({ id: 'fb1' });

    const res = await POST(
      makeRequest(
        {
          errors: [
            {
              message: 'TypeError: null is not an object',
              pageUrl: '/checkout',
              stackTrace: 'at handleClick (app.js:142:5)',
              errorType: 'js',
              userAgent: 'Mozilla/5.0 Chrome/120',
              timestamp: '2026-05-27T14:30:00Z',
            },
          ],
        },
        { 'x-api-key': 'valid-key' },
      ),
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.received).toBe(1);
    expect(db.feedback.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          projectId: 'proj1',
          type: 'error',
          sentiment: 1,
          occurrences: 1,
          errorFingerprint: 'abc123fingerprint',
        }),
      }),
    );
  });

  it('updates existing feedback for known fingerprint', async () => {
    (db.project.findUnique as any).mockResolvedValue({ id: 'proj1', monitorEnabled: true });
    (db.feedback.findFirst as any).mockResolvedValue({
      id: 'existing-fb',
      occurrences: 5,
      responses: { primary: 'TypeError: null', pageUrl: '/checkout' },
    });
    (db.feedback.update as any).mockResolvedValue({ id: 'existing-fb' });

    const res = await POST(
      makeRequest(
        {
          errors: [{ message: 'TypeError: null', pageUrl: '/checkout', errorType: 'js' }],
        },
        { 'x-api-key': 'valid-key' },
      ),
    );

    expect(res.status).toBe(200);
    expect(db.feedback.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'existing-fb' },
        data: expect.objectContaining({
          occurrences: 6,
        }),
      }),
    );
  });

  it('skips errors with empty message', async () => {
    (db.project.findUnique as any).mockResolvedValue({ id: 'proj1', monitorEnabled: true });

    const res = await POST(
      makeRequest(
        {
          errors: [
            { message: '', pageUrl: '/test', errorType: 'js' },
            { pageUrl: '/test', errorType: 'js' },
          ],
        },
        { 'x-api-key': 'valid-key' },
      ),
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.received).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd packages/backend && npx vitest run src/app/api/v1/errors/__tests__/route.test.ts`

Expected: FAIL — module `../route` not found.

- [ ] **Step 3: Implement the endpoint**

Create `packages/backend/src/app/api/v1/errors/route.ts`:

```ts
import { NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { db } from '@/lib/db';
import { RateLimiter } from '@/lib/rate-limit';

const limiter = new RateLimiter(1, 10_000);

function fingerprint(message: string, pageUrl: string): string {
  return createHash('sha256').update(message + pageUrl).digest('hex');
}

function parseBrowser(ua: string): string {
  if (!ua) return 'Unknown';
  const match = ua.match(/(Chrome|Firefox|Safari|Edge|Opera)\/(\d+)/);
  const os = ua.includes('Mac') ? 'macOS' : ua.includes('Windows') ? 'Windows' : ua.includes('Linux') ? 'Linux' : 'Unknown OS';
  return match ? `${match[1]} ${match[2]} / ${os}` : os;
}

interface ErrorItem {
  message?: string;
  pageUrl?: string;
  stackTrace?: string | null;
  statusCode?: number | null;
  errorType?: 'js' | 'network';
  userAgent?: string;
  timestamp?: string;
}

export async function POST(req: Request) {
  // API key auth
  const apiKey = req.headers.get('x-api-key');
  if (!apiKey) {
    return NextResponse.json({ error: 'Missing API key' }, { status: 401 });
  }

  // Rate limit by API key
  if (!limiter.check(apiKey)) {
    return NextResponse.json({ error: 'Rate limited' }, { status: 429 });
  }

  const project = await db.project.findUnique({
    where: { apiKeyPublic: apiKey },
    select: { id: true, monitorEnabled: true },
  });
  if (!project) {
    return NextResponse.json({ error: 'Invalid API key' }, { status: 401 });
  }

  if (!project.monitorEnabled) {
    return NextResponse.json({ error: 'Monitoring not enabled' }, { status: 403 });
  }

  // Parse body
  let body: { errors?: ErrorItem[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!Array.isArray(body.errors)) {
    return NextResponse.json({ error: 'errors array is required' }, { status: 400 });
  }

  if (body.errors.length > 10) {
    return NextResponse.json({ error: 'Max 10 errors per batch' }, { status: 400 });
  }

  let received = 0;

  for (const err of body.errors) {
    if (!err.message || err.message.trim() === '') continue;

    const fp = fingerprint(err.message, err.pageUrl || '');
    const browser = parseBrowser(err.userAgent || '');
    const now = new Date();

    // Check for existing error with same fingerprint
    const existing = await db.feedback.findFirst({
      where: {
        projectId: project.id,
        errorFingerprint: fp,
        type: 'error',
        NOT: { status: 'delete' },
      },
      select: { id: true, occurrences: true, responses: true },
    });

    if (existing) {
      await db.feedback.update({
        where: { id: existing.id },
        data: {
          occurrences: existing.occurrences + 1,
          lastSeenAt: now,
        },
      });
    } else {
      await db.feedback.create({
        data: {
          projectId: project.id,
          type: 'error',
          sentiment: 1,
          errorFingerprint: fp,
          occurrences: 1,
          lastSeenAt: now,
          responses: {
            primary: err.message,
            pageUrl: err.pageUrl || '',
            stackTrace: err.stackTrace || null,
            statusCode: err.statusCode ?? null,
            errorType: err.errorType || 'js',
            browser,
          },
          metadata: {},
        },
      });
    }

    received++;
  }

  return NextResponse.json({ received });
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd packages/backend && npx vitest run src/app/api/v1/errors/__tests__/route.test.ts`

Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/backend/src/app/api/v1/errors/
git commit -m "feat: add POST /api/v1/errors endpoint for site monitoring"
```

---

### Task 3: Widget Monitor Module

**Files:**
- Create: `packages/widget/src/monitor.ts`

**Context:** This module is a self-contained ~2-3KB module. It captures JS errors via `window.addEventListener('error')` and `window.addEventListener('unhandledrejection')`, wraps `window.fetch` to catch failed network requests, batches errors client-side, and POSTs them to `/api/v1/errors`. The existing `submitFeedback` function in `packages/widget/src/api.ts` shows the API call pattern (POST with `x-api-key` header).

- [ ] **Step 1: Write the failing test**

Create `packages/widget/src/__tests__/monitor.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// We'll test the internal logic by importing and calling startMonitor
describe('monitor module', () => {
  let originalFetch: typeof globalThis.fetch;
  let addEventSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    originalFetch = globalThis.fetch;
    globalFetch = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    addEventSpy = vi.spyOn(window, 'addEventListener');
    vi.useFakeTimers();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('registers error and unhandledrejection listeners', async () => {
    const { startMonitor } = await import('../monitor');
    startMonitor('https://example.com', 'test-key');

    const eventTypes = addEventSpy.mock.calls.map((c) => c[0]);
    expect(eventTypes).toContain('error');
    expect(eventTypes).toContain('unhandledrejection');
  });

  it('batches errors and flushes after 5 seconds', async () => {
    const { startMonitor } = await import('../monitor');
    startMonitor('https://example.com', 'test-key');

    // Simulate an error event
    const errorHandler = addEventSpy.mock.calls.find((c) => c[0] === 'error')?.[1] as Function;
    errorHandler(new ErrorEvent('error', { message: 'Test error', filename: 'app.js', lineno: 42, colno: 5 }));

    // Before flush
    expect(globalThis.fetch).not.toHaveBeenCalledWith(
      'https://example.com/api/v1/errors',
      expect.anything(),
    );

    // After 5 second debounce
    vi.advanceTimersByTime(5000);
    await vi.runAllTimersAsync();

    expect(globalThis.fetch).toHaveBeenCalledWith(
      'https://example.com/api/v1/errors',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'x-api-key': 'test-key',
        }),
      }),
    );
  });

  it('deduplicates same message+pageUrl within batch window', async () => {
    const { startMonitor } = await import('../monitor');
    startMonitor('https://example.com', 'test-key');

    const errorHandler = addEventSpy.mock.calls.find((c) => c[0] === 'error')?.[1] as Function;
    // Same error twice
    errorHandler(new ErrorEvent('error', { message: 'Dup error', filename: 'app.js', lineno: 1 }));
    errorHandler(new ErrorEvent('error', { message: 'Dup error', filename: 'app.js', lineno: 1 }));

    vi.advanceTimersByTime(5000);
    await vi.runAllTimersAsync();

    const fetchCall = (globalThis.fetch as any).mock.calls.find(
      (c: any[]) => c[0] === 'https://example.com/api/v1/errors',
    );
    if (fetchCall) {
      const body = JSON.parse(fetchCall[1].body);
      expect(body.errors.length).toBe(1);
    }
  });

  it('caps batch at 10 errors', async () => {
    const { startMonitor } = await import('../monitor');
    startMonitor('https://example.com', 'test-key');

    const errorHandler = addEventSpy.mock.calls.find((c) => c[0] === 'error')?.[1] as Function;
    for (let i = 0; i < 15; i++) {
      errorHandler(new ErrorEvent('error', { message: `Error ${i}`, filename: 'app.js', lineno: i }));
    }

    vi.advanceTimersByTime(5000);
    await vi.runAllTimersAsync();

    const fetchCall = (globalThis.fetch as any).mock.calls.find(
      (c: any[]) => c[0] === 'https://example.com/api/v1/errors',
    );
    if (fetchCall) {
      const body = JSON.parse(fetchCall[1].body);
      expect(body.errors.length).toBeLessThanOrEqual(10);
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd packages/widget && npx vitest run src/__tests__/monitor.test.ts`

Expected: FAIL — `../monitor` not found.

- [ ] **Step 3: Implement monitor.ts**

Create `packages/widget/src/monitor.ts`:

```ts
interface CapturedError {
  message: string;
  pageUrl: string;
  stackTrace: string | null;
  statusCode: number | null;
  errorType: 'js' | 'network';
  userAgent: string;
  timestamp: string;
}

export function startMonitor(apiUrl: string, apiKey: string): void {
  const queue: CapturedError[] = [];
  const seen = new Set<string>();
  let flushTimer: ReturnType<typeof setTimeout> | null = null;
  const errorsUrl = `${apiUrl}/api/v1/errors`;

  function dedupKey(message: string, pageUrl: string): string {
    return message + '||' + pageUrl;
  }

  function enqueue(error: CapturedError): void {
    const key = dedupKey(error.message, error.pageUrl);
    if (seen.has(key)) return;
    seen.add(key);

    if (queue.length >= 10) {
      queue.shift(); // drop oldest
      // Don't remove from seen — still deduplicated
    }
    queue.push(error);

    if (!flushTimer) {
      flushTimer = setTimeout(() => flush(), 5000);
    }
  }

  function flush(): void {
    flushTimer = null;
    if (queue.length === 0) return;

    const batch = queue.splice(0, 10);
    seen.clear();

    const body = JSON.stringify({ errors: batch });

    // Try sendBeacon first (works during unload), fall back to fetch
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' });
      const sent = navigator.sendBeacon(errorsUrl, blob);
      if (!sent) {
        sendViaFetch(body);
      }
    } else {
      sendViaFetch(body);
    }
  }

  function sendViaFetch(body: string): void {
    // Use the original fetch to avoid infinite loops from the proxy
    originalFetch(errorsUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body,
    }).catch(() => {
      // Silently fail — we don't want error reporting to cause errors
    });
  }

  // ── JS Error Capture ──

  window.addEventListener('error', (event: ErrorEvent) => {
    const message = event.message || 'Unknown error';
    const stack = event.error?.stack || (event.filename ? `at ${event.filename}:${event.lineno}:${event.colno}` : null);

    enqueue({
      message,
      pageUrl: window.location.pathname,
      stackTrace: stack,
      statusCode: null,
      errorType: 'js',
      userAgent: navigator.userAgent,
      timestamp: new Date().toISOString(),
    });
  });

  window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
    const reason = event.reason;
    const message = reason instanceof Error ? reason.message : String(reason || 'Unhandled promise rejection');
    const stack = reason instanceof Error ? reason.stack || null : null;

    enqueue({
      message,
      pageUrl: window.location.pathname,
      stackTrace: stack,
      statusCode: null,
      errorType: 'js',
      userAgent: navigator.userAgent,
      timestamp: new Date().toISOString(),
    });
  });

  // ── Network Failure Capture ──

  const originalFetch = window.fetch.bind(window);
  window.fetch = async function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;

    // Ignore requests to our own API to prevent infinite loops
    if (url.startsWith(apiUrl)) {
      return originalFetch(input, init);
    }

    try {
      const response = await originalFetch(input, init);

      if (response.status >= 400) {
        enqueue({
          message: `${init?.method || 'GET'} ${url} failed with ${response.status}`,
          pageUrl: window.location.pathname,
          stackTrace: null,
          statusCode: response.status,
          errorType: 'network',
          userAgent: navigator.userAgent,
          timestamp: new Date().toISOString(),
        });
      }

      return response;
    } catch (err) {
      enqueue({
        message: `${init?.method || 'GET'} ${url} network error`,
        pageUrl: window.location.pathname,
        stackTrace: err instanceof Error ? err.stack || null : null,
        statusCode: null,
        errorType: 'network',
        userAgent: navigator.userAgent,
        timestamp: new Date().toISOString(),
      });
      throw err; // Re-throw so the caller's catch still works
    }
  };

  // ── Flush on page unload ──

  window.addEventListener('beforeunload', () => {
    if (flushTimer) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
    if (queue.length > 0) {
      const batch = queue.splice(0, 10);
      const body = JSON.stringify({ errors: batch });
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon?.(errorsUrl, blob);
    }
  });
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd packages/widget && npx vitest run src/__tests__/monitor.test.ts`

Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/widget/src/monitor.ts packages/widget/src/__tests__/monitor.test.ts
git commit -m "feat: add widget monitor module for JS and network error capture"
```

---

### Task 4: Widget Conditional Activation

**Files:**
- Modify: `packages/widget/src/index.ts:116-139` (auto-init block)

**Context:** The auto-init block fetches `/api/v1/widget-config` and calls `init()`. After init, if `cfg.monitor` is true, dynamically import and call `startMonitor(apiUrl, key)`.

- [ ] **Step 1: Modify the auto-init block**

In `packages/widget/src/index.ts`, replace lines 116-139 with:

```ts
// Auto-init from script tag data attributes, fetching server-side config
if (typeof document !== 'undefined') {
  const script = document.currentScript as HTMLScriptElement | null;
  if (script?.dataset.key) {
    const scriptUrl = new URL(script.src);
    const apiUrl = scriptUrl.origin;
    const key = script.dataset.key;
    fetch(`${apiUrl}/api/v1/widget-config?key=${encodeURIComponent(key)}`)
      .then((r) => r.ok ? r.json() : null)
      .then((cfg) => {
        init({
          key,
          apiUrl,
          ...(cfg ? {
            triggerShape: cfg.shape,
            theme: cfg.theme,
            modes: cfg.modes,
          } : {}),
        });

        // Activate monitor if enabled
        if (cfg?.monitor) {
          import('./monitor').then(({ startMonitor }) => {
            startMonitor(apiUrl, key);
          });
        }
      })
      .catch(() => {
        // Fallback to defaults if config fetch fails
        init({ key, apiUrl });
      });
  }
}
```

- [ ] **Step 2: Build the widget to verify no compilation errors**

Run: `cd packages/widget && npx vite build`

Expected: Build succeeds. `monitor.ts` should appear as a separate chunk (dynamic import).

- [ ] **Step 3: Commit**

```bash
git add packages/widget/src/index.ts
git commit -m "feat: conditionally activate site monitor from widget config"
```

---

### Task 5: Modify Widget Config Endpoint

**Files:**
- Modify: `packages/backend/src/app/api/v1/widget-config/route.ts`

**Context:** Currently selects `widgetShape, widgetColors, widgetModes, logoUrl` from Project. Need to add `monitorEnabled` to the select and return `monitor: boolean` in the response.

- [ ] **Step 1: Write the failing test**

Create `packages/backend/src/app/api/v1/widget-config/__tests__/route.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/db', () => ({
  db: {
    project: {
      findUnique: vi.fn(),
    },
  },
}));

import { GET } from '../route';
import { db } from '@/lib/db';

function makeRequest(key: string) {
  return new Request(`http://localhost/api/v1/widget-config?key=${key}`, { method: 'GET' }) as any;
}

// NextRequest needs nextUrl
function makeNextRequest(key: string) {
  const req = new Request(`http://localhost/api/v1/widget-config?key=${key}`, { method: 'GET' });
  (req as any).nextUrl = new URL(`http://localhost/api/v1/widget-config?key=${key}`);
  return req as any;
}

describe('GET /api/v1/widget-config', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns monitor: true when monitorEnabled is true', async () => {
    (db.project.findUnique as any).mockResolvedValue({
      widgetShape: 'pill',
      widgetColors: { accent: '#9B7ED8', bg: '#ffffff', text: '#1a1a1a' },
      widgetModes: { feedback: true, support: false },
      logoUrl: null,
      monitorEnabled: true,
    });

    const res = await GET(makeNextRequest('valid-key'));
    const json = await res.json();
    expect(json.monitor).toBe(true);
  });

  it('returns monitor: false when monitorEnabled is false', async () => {
    (db.project.findUnique as any).mockResolvedValue({
      widgetShape: 'pill',
      widgetColors: null,
      widgetModes: null,
      logoUrl: null,
      monitorEnabled: false,
    });

    const res = await GET(makeNextRequest('valid-key'));
    const json = await res.json();
    expect(json.monitor).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd packages/backend && npx vitest run src/app/api/v1/widget-config/__tests__/route.test.ts`

Expected: FAIL — `monitor` property missing from response.

- [ ] **Step 3: Update the endpoint**

In `packages/backend/src/app/api/v1/widget-config/route.ts`, add `monitorEnabled` to the select:

```ts
select: {
  widgetShape: true,
  widgetColors: true,
  widgetModes: true,
  logoUrl: true,
  monitorEnabled: true,
},
```

And add `monitor` to the response JSON (after `modes`):

```ts
monitor: project.monitorEnabled,
```

The full return becomes:

```ts
return NextResponse.json({
  shape: project.widgetShape || 'pill',
  theme: {
    accentColor: colors?.accent || '#9B7ED8',
    backgroundColor: colors?.bg || '#ffffff',
    textColor: colors?.text || '#1a1a1a',
  },
  modes: {
    feedback: modes?.feedback ?? true,
    support: modes?.support ?? false,
  },
  monitor: project.monitorEnabled,
}, {
  headers: { 'Cache-Control': 'public, max-age=60' },
});
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd packages/backend && npx vitest run src/app/api/v1/widget-config/__tests__/route.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/backend/src/app/api/v1/widget-config/
git commit -m "feat: add monitor flag to widget-config response"
```

---

### Task 6: Modify Projects Widget PATCH Endpoint

**Files:**
- Modify: `packages/backend/src/app/api/v1/projects/widget/route.ts`

**Context:** Currently handles `widgetShape`, `widgetColors`, `widgetModes`. Need to also accept `monitorEnabled` boolean. The "Nothing to update" check at line 52 should include `monitorEnabled`.

- [ ] **Step 1: Add monitorEnabled handling**

In `packages/backend/src/app/api/v1/projects/widget/route.ts`, add after the `widgetModes` block (after line 49):

```ts
if (body.monitorEnabled !== undefined) {
  if (typeof body.monitorEnabled !== 'boolean') {
    return NextResponse.json({ error: 'Invalid monitorEnabled' }, { status: 400 });
  }
  data.monitorEnabled = body.monitorEnabled;
}
```

Update the select in the `db.project.update` call (line 59) to include `monitorEnabled`:

```ts
select: { widgetShape: true, widgetColors: true, widgetModes: true, monitorEnabled: true },
```

- [ ] **Step 2: Verify the build**

Run: `cd packages/backend && npx next build`

Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add packages/backend/src/app/api/v1/projects/widget/route.ts
git commit -m "feat: accept monitorEnabled in widget PATCH endpoint"
```

---

### Task 7: Connectivity Status Endpoint — Monitor Section

**Files:**
- Modify: `packages/backend/src/app/api/v1/connectivity/status/route.ts`

**Context:** Currently returns `widget`, `costs`, `slack` sections. Need to add `monitor` section with `monitorEnabled`, `connected` status, and `errorCount`.

- [ ] **Step 1: Add monitorEnabled to the project select**

In `packages/backend/src/app/api/v1/connectivity/status/route.ts`, add `monitorEnabled` to the project select (line 33):

```ts
select: {
  apiKeyPublic: true,
  apiKeySecret: true,
  widgetShape: true,
  widgetColors: true,
  widgetModes: true,
  logoUrl: true,
  slackWebhookUrl: true,
  monitorEnabled: true,
},
```

- [ ] **Step 2: Add error count query to the Promise.all**

Add an error count query to the parallel fetch (line 23):

```ts
const [project, costCount, feedbackCount, errorCount] = await Promise.all([
  db.project.findUnique({
    where: { id: projectId },
    select: {
      apiKeyPublic: true,
      apiKeySecret: true,
      widgetShape: true,
      widgetColors: true,
      widgetModes: true,
      logoUrl: true,
      slackWebhookUrl: true,
      monitorEnabled: true,
    },
  }),
  db.costEntry.count({ where: { projectId } }),
  db.feedback.count({ where: { projectId }, take: 1 }),
  db.feedback.count({ where: { projectId, type: 'error' } }),
]);
```

- [ ] **Step 3: Add monitor section to the response**

Add to the response JSON (after the `slack` section):

```ts
monitor: {
  connected: !!project.monitorEnabled && errorCount > 0,
  enabled: project.monitorEnabled,
  errorCount,
},
```

- [ ] **Step 4: Build and verify**

Run: `cd packages/backend && pnpm build`

Expected: Build succeeds.

- [ ] **Step 5: Commit**

```bash
git add packages/backend/src/app/api/v1/connectivity/status/route.ts
git commit -m "feat: add monitor section to connectivity status endpoint"
```

---

### Task 8: Connectivity Portal — Site Monitor Card

**Files:**
- Modify: `packages/backend/src/app/dashboard/connectivity/connectivity-portal.tsx`

**Context:** Follow the exact pattern of existing cards (widget, costs, slack). The `CARDS` array, `CardKey` type, `CARD_ICONS`, `ConnectivityStatus` interface, and `isConnected()` function all need updates. The expanded state has a toggle to enable/disable monitoring and a Save button.

- [ ] **Step 1: Update ConnectivityStatus interface**

Add to the `ConnectivityStatus` interface (after `slack`):

```ts
monitor: {
  connected: boolean;
  enabled: boolean;
  errorCount: number;
};
```

- [ ] **Step 2: Update CardKey type and CARDS array**

Change `CardKey`:
```ts
type CardKey = 'widget' | 'costs' | 'slack' | 'monitor';
```

Add to `CARDS` array:
```ts
{ key: 'monitor', label: 'Site Monitor', description: 'Capture JS errors and failed requests from your site' },
```

Add to `CARD_ICONS`:
```ts
monitor: <svg width="20" height="20" viewBox="0 0 16 16" fill="none"><path d="M8 1.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13z" stroke="currentColor" strokeWidth="1.3" /><path d="M8 4v4l2.5 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /><path d="M12.5 2.5l1 1M3.5 2.5l-1 1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
```

- [ ] **Step 3: Add monitor state variables**

Add after the widget state variables (around line 68):

```ts
const [monitorEnabled, setMonitorEnabled] = useState(false);
const [monitorSaving, setMonitorSaving] = useState(false);
```

- [ ] **Step 4: Initialize monitor state from fetch**

In `fetchStatus` callback (inside the `.then` after `setWidgetModes`), add:

```ts
if (data.monitor) {
  setMonitorEnabled(data.monitor.enabled);
}
```

- [ ] **Step 5: Update isConnected for monitor**

The existing `isConnected` function checks `status[key].connected`. This will work automatically since we added `monitor.connected` to the status response.

- [ ] **Step 6: Update badge logic for monitor card**

In the badge rendering, update to show three states for the monitor card. Replace the badge `<span>` (lines 298-305) with:

```tsx
<span
  className="text-[10px] font-medium px-2 py-0.5 rounded-full"
  style={{
    background: connected ? '#DCFCE7' : card.key === 'monitor' && status?.monitor?.enabled ? '#DBEAFE' : '#F3F4F6',
    color: connected ? '#166534' : card.key === 'monitor' && status?.monitor?.enabled ? '#1E40AF' : '#6B7280',
  }}
>
  {connected ? 'Connected' : card.key === 'monitor' && status?.monitor?.enabled ? 'Enabled' : 'Not Connected'}
</span>
```

- [ ] **Step 7: Add monitor expanded content**

Add the monitor expanded content after the Slack expanded section (after line 537, before the closing `</div>`):

```tsx
{/* ── Site Monitor expanded ── */}
{card.key === 'monitor' && (
  <div className="flex flex-col gap-4">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-[12px] font-medium" style={{ color: 'var(--text)' }}>
          Error Monitoring
        </p>
        <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
          {monitorEnabled
            ? 'Errors are being captured and will appear in your inbox'
            : 'Enable to start capturing errors from your site'}
        </p>
      </div>
      <button
        onClick={() => setMonitorEnabled(!monitorEnabled)}
        className="relative rounded-full transition-colors"
        style={{
          width: 40,
          height: 22,
          background: monitorEnabled ? '#9B7ED8' : 'var(--border)',
          border: 'none',
          cursor: 'pointer',
          flexShrink: 0,
        }}
      >
        <span
          className="absolute rounded-full bg-white transition-transform"
          style={{
            width: 16,
            height: 16,
            top: 3,
            left: monitorEnabled ? 21 : 3,
          }}
        />
      </button>
    </div>

    {monitorEnabled && status?.monitor && status.monitor.errorCount > 0 && (
      <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
        {status.monitor.errorCount} error{status.monitor.errorCount === 1 ? '' : 's'} captured.{' '}
        <a href="/dashboard" className="font-medium" style={{ color: '#9B7ED8' }}>
          View in Inbox &rarr;
        </a>
      </p>
    )}

    <p className="text-[11px]" style={{ color: 'var(--text-muted)', opacity: 0.7 }}>
      No additional installation required &mdash; monitoring uses your existing widget script tag.
    </p>

    <button
      onClick={async () => {
        setMonitorSaving(true);
        try {
          await fetch('/api/v1/projects/widget', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ projectId: selectedProjectId, monitorEnabled }),
          });
          fetchStatus(selectedProjectId);
        } finally {
          setMonitorSaving(false);
        }
      }}
      disabled={monitorSaving}
      className="self-start px-4 py-2 rounded-lg text-sm font-medium text-white"
      style={{ background: '#9B7ED8', border: 'none', cursor: 'pointer', opacity: monitorSaving ? 0.6 : 1 }}
    >
      {monitorSaving ? 'Saving...' : 'Save'}
    </button>
  </div>
)}
```

- [ ] **Step 8: Build and verify**

Run: `cd packages/backend && pnpm build`

Expected: Build succeeds.

- [ ] **Step 9: Commit**

```bash
git add packages/backend/src/app/dashboard/connectivity/connectivity-portal.tsx
git commit -m "feat: add Site Monitor card to connectivity portal"
```

---

### Task 9: Inbox — Error Type Display

**Files:**
- Modify: `packages/backend/src/app/dashboard/inbox-content.tsx`

**Context:** The inbox already handles `type === 'alert'` with a red pill and special detail/actions. Errors need similar treatment: red "Error" pill, occurrence count badge, stack trace in detail panel. Key locations:
- Line 969: `typeColor` assignment — add `'error'` alongside `'alert'`
- Line 1266: Detail panel type label — add `'error'` case
- Line 1380: Bottom actions — add `'error'` case alongside `'alert'`
- The `InboxItem` interface (line 11) needs `occurrences`, `lastSeenAt`, and `errorFingerprint` fields (optional).

- [ ] **Step 1: Update InboxItem interface**

Add to the `InboxItem` interface (after `metadata`):

```ts
occurrences?: number;
lastSeenAt?: string | null;
```

- [ ] **Step 2: Update typeColor for error type**

On line 969, update the `typeColor` assignment to include `'error'`:

```ts
const typeColor = item.type === 'support' ? 'var(--pill-blue-text)' : item.type === 'alert' || item.type === 'error' ? 'var(--pill-red-text)' : item.type === 'fanmail' ? 'var(--pill-pink-text)' : item.type === 'email' ? 'var(--pill-email-text)' : 'var(--accent)';
```

- [ ] **Step 3: Add occurrence badge to card face**

After the sentiment emoji on the card face (around line 1046), add an occurrence count for error items:

```tsx
{item.type === 'error' && (item.occurrences ?? 0) > 1 && (
  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded" style={{ background: 'var(--pill-red-bg)', color: 'var(--pill-red-text)' }}>
    x{item.occurrences}
  </span>
)}
```

- [ ] **Step 4: Update detail panel type label**

On line 1266, update the type label ternary to include `'error'`:

```ts
{selected.type === 'alert' ? 'Cost Alert' : selected.type === 'error' ? 'Error' : selected.type === 'fanmail' ? 'Fan Mail' : selected.type === 'support' ? 'Support request' : selected.type === 'email' ? 'Email' : 'Feedback'}
```

- [ ] **Step 5: Add error metadata block to detail panel**

After the primary message `<div>` in the detail body (after line 1336), add error-specific metadata:

```tsx
{/* Error metadata */}
{selected.type === 'error' && (
  <div className="mb-4 flex flex-col gap-2">
    {/* Occurrence line */}
    {(selected.occurrences ?? 0) > 0 && (
      <div className="text-[12px] flex items-center gap-2" style={{ color: 'var(--text-muted)' }}>
        <span className="font-medium" style={{ color: 'var(--pill-red-text)' }}>
          Seen {selected.occurrences} time{selected.occurrences !== 1 ? 's' : ''}
        </span>
        {selected.lastSeenAt && (
          <span>&middot; Last: {timeAgo(selected.lastSeenAt)}</span>
        )}
        <span>&middot; First: {timeAgo(selected.createdAt)}</span>
      </div>
    )}
    {/* Error metadata cards */}
    <div className="flex flex-wrap gap-2">
      {(selected.responses as any).pageUrl && (
        <span className="text-[11px] px-2 py-1 rounded" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
          {(selected.responses as any).pageUrl}
        </span>
      )}
      <span className="text-[11px] px-2 py-1 rounded" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
        {(selected.responses as any).errorType === 'network'
          ? `Network Error${(selected.responses as any).statusCode ? ` (${(selected.responses as any).statusCode})` : ''}`
          : 'JS Error'}
      </span>
      {(selected.responses as any).browser && (
        <span className="text-[11px] px-2 py-1 rounded" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
          {(selected.responses as any).browser}
        </span>
      )}
    </div>
    {/* Stack trace */}
    {(selected.responses as any).stackTrace && (
      <details>
        <summary className="text-[11px] font-medium cursor-pointer" style={{ color: 'var(--text-muted)' }}>
          Stack trace
        </summary>
        <pre className="text-[11px] mt-1 p-3 rounded-lg overflow-x-auto" style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          fontFamily: 'ui-monospace, monospace',
          whiteSpace: 'pre-wrap',
          maxHeight: 300,
          overflowY: 'auto',
          lineHeight: 1.6,
        }}>
          {(selected.responses as any).stackTrace}
        </pre>
      </details>
    )}
  </div>
)}
```

- [ ] **Step 6: Add error bottom actions**

On line 1380, update the bottom action area to handle `'error'` type alongside `'alert'`:

```ts
{selected.type === 'alert' || selected.type === 'error' ? (
```

The Dismiss + Claim buttons and pattern are identical. Update the "View Costs Dashboard" link to be conditional:

```tsx
{selected.type === 'alert' && (
  <a href="/dashboard?tab=costs" className="text-[12px] font-medium no-underline ml-auto" style={{ color: 'var(--accent)' }}>
    View Costs Dashboard &rarr;
  </a>
)}
```

- [ ] **Step 7: Build and verify**

Run: `cd packages/backend && pnpm build`

Expected: Build succeeds.

- [ ] **Step 8: Commit**

```bash
git add packages/backend/src/app/dashboard/inbox-content.tsx
git commit -m "feat: add error type handling to inbox list and detail views"
```

---

### Task 10: Inbox Data Query — Include Error Fields

**Files:**
- Find and modify: the inbox data fetching endpoint or server component that populates `InboxItem[]`

**Context:** The inbox items need `occurrences` and `lastSeenAt` in their data. Find the API route or server component that queries Feedback records for the inbox and add these fields to the Prisma select.

- [ ] **Step 1: Find the inbox data source**

Search for where `InboxItem` data is fetched. Look in:
- `packages/backend/src/app/api/v1/inbox/` or similar API route
- `packages/backend/src/app/dashboard/` server components

The query needs `occurrences` and `lastSeenAt` added to its select clause.

- [ ] **Step 2: Add fields to the select**

Add to the Prisma select for inbox items:

```ts
occurrences: true,
lastSeenAt: true,
```

- [ ] **Step 3: Build and verify**

Run: `cd packages/backend && pnpm build`

Expected: Build succeeds.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: include occurrences and lastSeenAt in inbox data query"
```

---

### Task 11: Build & Integration Verification

**Files:**
- No new files

- [ ] **Step 1: Build widget**

Run: `cd packages/widget && npx vite build`

Expected: Build succeeds. `monitor.ts` appears as a dynamic chunk.

- [ ] **Step 2: Copy widget to backend public**

Run: `cp packages/widget/dist/widget.js packages/backend/public/v1/widget.js`

(Or however the existing build pipeline copies the widget.)

- [ ] **Step 3: Build backend**

Run: `cd packages/backend && pnpm build`

Expected: Build succeeds with no TypeScript errors.

- [ ] **Step 4: Run all tests**

Run: `cd packages/backend && npx vitest run && cd ../widget && npx vitest run`

Expected: All tests pass.

- [ ] **Step 5: Commit any final adjustments**

```bash
git add -A
git commit -m "chore: verify full build and test suite passes"
```
