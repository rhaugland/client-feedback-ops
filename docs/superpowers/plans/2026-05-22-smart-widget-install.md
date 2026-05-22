# Smart Widget Install — Phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add website URL input during onboarding, auto-detect the user's website platform, and present platform-specific installation guides that make widget setup trivially easy for non-technical users.

**Architecture:** New `detect-platform` lib function fetches a URL server-side and pattern-matches HTML/headers against known CMS signatures. A new API route exposes this. The onboarding flow collects a website URL during project creation, detects the platform, and replaces the generic widget install step with a platform-aware guided install (visual walkthroughs for Squarespace/Webflow, plugin links for WordPress/Shopify/Wix, email-to-dev fallback for unknown).

**Tech Stack:** Next.js 14 App Router, Prisma/PostgreSQL, Vitest, Tailwind CSS

**Spec:** `docs/superpowers/specs/2026-05-22-smart-widget-install-design.md`

---

### Task 1: Prisma Schema Migration

**Files:**
- Modify: `packages/backend/prisma/schema.prisma:27-56`

- [ ] **Step 1: Add websiteUrl and detectedPlatform fields to Project model**

In `packages/backend/prisma/schema.prisma`, add two fields to the `Project` model after line 36 (`slackWebhookUrl`):

```prisma
  websiteUrl          String?
  detectedPlatform    String?   // "wordpress" | "shopify" | "squarespace" | "wix" | "webflow" | null
```

- [ ] **Step 2: Run the migration**

```bash
cd packages/backend && pnpm db:migrate --name add-website-url-and-platform
```

Expected: Migration created and applied. Two new nullable columns on `Project` table.

- [ ] **Step 3: Verify schema generation**

```bash
cd packages/backend && pnpm db:generate
```

Expected: Prisma client regenerated with `websiteUrl` and `detectedPlatform` on the Project type.

- [ ] **Step 4: Commit**

```bash
git add packages/backend/prisma/
git commit -m "feat: add websiteUrl and detectedPlatform to Project schema"
```

---

### Task 2: Platform Detection Library

**Files:**
- Create: `packages/backend/src/lib/detect-platform.ts`
- Create: `packages/backend/tests/lib/detect-platform.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `packages/backend/tests/lib/detect-platform.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { detectPlatform, type PlatformResult } from '../../src/lib/detect-platform';

describe('detectPlatform', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('detects WordPress from wp-content in HTML', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve('<html><link rel="stylesheet" href="/wp-content/themes/flavor/style.css"></html>'),
      headers: new Headers(),
    });
    const result = await detectPlatform('https://example.com');
    expect(result.platform).toBe('wordpress');
    expect(result.confidence).toBe('high');
  });

  it('detects Shopify from cdn.shopify.com in HTML', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve('<html><script src="https://cdn.shopify.com/s/files/1/shop.js"></script></html>'),
      headers: new Headers(),
    });
    const result = await detectPlatform('https://example.com');
    expect(result.platform).toBe('shopify');
    expect(result.confidence).toBe('high');
  });

  it('detects Squarespace from static.squarespace.com in HTML', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve('<html><script src="https://static.squarespace.com/assets/v1/foo.js"></script></html>'),
      headers: new Headers(),
    });
    const result = await detectPlatform('https://example.com');
    expect(result.platform).toBe('squarespace');
    expect(result.confidence).toBe('high');
  });

  it('detects Wix from static.wixstatic.com in HTML', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve('<html><img src="https://static.wixstatic.com/media/abc.jpg"></html>'),
      headers: new Headers(),
    });
    const result = await detectPlatform('https://example.com');
    expect(result.platform).toBe('wix');
    expect(result.confidence).toBe('high');
  });

  it('detects Webflow from assets.website-files.com in HTML', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve('<html><script src="https://assets.website-files.com/abc/webflow.js"></script></html>'),
      headers: new Headers(),
    });
    const result = await detectPlatform('https://example.com');
    expect(result.platform).toBe('webflow');
    expect(result.confidence).toBe('high');
  });

  it('detects WordPress from X-Powered-By header', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve('<html><body>Hello</body></html>'),
      headers: new Headers({ 'x-powered-by': 'WordPress' }),
    });
    const result = await detectPlatform('https://example.com');
    expect(result.platform).toBe('wordpress');
    expect(result.confidence).toBe('high');
  });

  it('detects Squarespace from X-ServedBy header', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve('<html><body>Hello</body></html>'),
      headers: new Headers({ 'x-servedby': 'squarespace' }),
    });
    const result = await detectPlatform('https://example.com');
    expect(result.platform).toBe('squarespace');
    expect(result.confidence).toBe('high');
  });

  it('returns null platform for unknown sites', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve('<html><body>Custom site</body></html>'),
      headers: new Headers(),
    });
    const result = await detectPlatform('https://example.com');
    expect(result.platform).toBeNull();
    expect(result.confidence).toBe('low');
  });

  it('returns null platform on fetch error', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));
    const result = await detectPlatform('https://example.com');
    expect(result.platform).toBeNull();
    expect(result.confidence).toBe('low');
  });

  it('returns null platform on non-ok response', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      text: () => Promise.resolve('Not found'),
      headers: new Headers(),
    });
    const result = await detectPlatform('https://example.com');
    expect(result.platform).toBeNull();
    expect(result.confidence).toBe('low');
  });

  it('prepends https:// if missing', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve('<html><body>Hello</body></html>'),
      headers: new Headers(),
    });
    await detectPlatform('example.com');
    expect(global.fetch).toHaveBeenCalledWith(
      'https://example.com',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('rejects private/internal URLs', async () => {
    const result = await detectPlatform('http://192.168.1.1');
    expect(result.platform).toBeNull();
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd packages/backend && pnpm test -- tests/lib/detect-platform.test.ts
```

Expected: FAIL — module `../../src/lib/detect-platform` not found.

- [ ] **Step 3: Implement the detect-platform library**

Create `packages/backend/src/lib/detect-platform.ts`:

```typescript
export interface PlatformResult {
  platform: 'wordpress' | 'shopify' | 'squarespace' | 'wix' | 'webflow' | null;
  confidence: 'high' | 'low';
}

const BLOCKED_PATTERNS = [
  /^https?:\/\/(localhost|127\.|10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/i,
  /^https?:\/\/\[?::1\]?/i,
];

interface PlatformSignature {
  name: PlatformResult['platform'] & string;
  htmlPatterns: RegExp[];
  headerChecks: (headers: Headers) => boolean;
}

const SIGNATURES: PlatformSignature[] = [
  {
    name: 'wordpress',
    htmlPatterns: [/wp-content\//i, /wp-includes\//i],
    headerChecks: (h) => (h.get('x-powered-by') || '').toLowerCase().includes('wordpress'),
  },
  {
    name: 'shopify',
    htmlPatterns: [/cdn\.shopify\.com/i, /shopify\.com\/s\//i],
    headerChecks: (h) => !!h.get('x-shopid'),
  },
  {
    name: 'squarespace',
    htmlPatterns: [/static\.squarespace\.com/i, /squarespace\.com\/assets/i],
    headerChecks: (h) => (h.get('x-servedby') || '').toLowerCase().includes('squarespace'),
  },
  {
    name: 'wix',
    htmlPatterns: [/static\.wixstatic\.com/i, /wix\.com\/dfdb/i],
    headerChecks: (h) => !!h.get('x-wix-request-id'),
  },
  {
    name: 'webflow',
    htmlPatterns: [/assets\.website-files\.com/i, /webflow\.com/i],
    headerChecks: (h) => (h.get('x-powered-by') || '').toLowerCase().includes('webflow'),
  },
];

function normalizeUrl(url: string): string {
  let u = url.trim();
  if (!/^https?:\/\//i.test(u)) {
    u = `https://${u}`;
  }
  return u;
}

function isBlockedUrl(url: string): boolean {
  return BLOCKED_PATTERNS.some((p) => p.test(url));
}

export async function detectPlatform(rawUrl: string): Promise<PlatformResult> {
  const url = normalizeUrl(rawUrl);

  if (isBlockedUrl(url)) {
    return { platform: null, confidence: 'low' };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'TwoCentsPlatformDetector/1.0' },
      redirect: 'follow',
    });

    clearTimeout(timeout);

    if (!res.ok) {
      return { platform: null, confidence: 'low' };
    }

    const html = await res.text();
    const headers = res.headers;

    for (const sig of SIGNATURES) {
      const headerMatch = sig.headerChecks(headers);
      const htmlMatch = sig.htmlPatterns.some((p) => p.test(html));

      if (headerMatch || htmlMatch) {
        return { platform: sig.name, confidence: 'high' };
      }
    }

    return { platform: null, confidence: 'low' };
  } catch {
    return { platform: null, confidence: 'low' };
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd packages/backend && pnpm test -- tests/lib/detect-platform.test.ts
```

Expected: All 12 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/backend/src/lib/detect-platform.ts packages/backend/tests/lib/detect-platform.test.ts
git commit -m "feat: add platform detection library with tests"
```

---

### Task 3: Detect Platform API Route

**Files:**
- Create: `packages/backend/src/app/api/v1/detect-platform/route.ts`

- [ ] **Step 1: Create the API route**

Create `packages/backend/src/app/api/v1/detect-platform/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { detectPlatform } from '@/lib/detect-platform';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const { url } = body as { url?: string };

  if (!url || typeof url !== 'string' || !url.trim()) {
    return NextResponse.json({ error: 'URL is required' }, { status: 400 });
  }

  const result = await detectPlatform(url.trim());

  return NextResponse.json(result);
}
```

- [ ] **Step 2: Verify build passes**

```bash
cd packages/backend && pnpm build
```

Expected: Build succeeds with no errors.

- [ ] **Step 3: Commit**

```bash
git add packages/backend/src/app/api/v1/detect-platform/route.ts
git commit -m "feat: add POST /api/v1/detect-platform route"
```

---

### Task 4: Update Onboarding Project API to Accept websiteUrl

**Files:**
- Modify: `packages/backend/src/app/api/v1/onboarding/project/route.ts`

- [ ] **Step 1: Add websiteUrl to the project creation route**

In `packages/backend/src/app/api/v1/onboarding/project/route.ts`, update the body destructuring on line 11 and the project creation on lines 17-22.

Replace the current body destructuring (line 11):

```typescript
  const { name, invites, websiteUrl } = body as {
    name: string;
    websiteUrl?: string;
    invites?: { firstName: string; lastName: string; email: string }[];
  };
```

Replace the project creation block (lines 17-22):

```typescript
  const projectData: Record<string, any> = {
    name: name.trim(),
    members: { create: { userId: session.userId, role: 'owner' } },
  };

  if (websiteUrl && typeof websiteUrl === 'string' && websiteUrl.trim()) {
    projectData.websiteUrl = websiteUrl.trim();
  }

  const project = await db.project.create({ data: projectData });
```

Update the response (lines 57-62) to include websiteUrl:

```typescript
  return NextResponse.json({
    id: project.id,
    name: project.name,
    apiKeyPublic: project.apiKeyPublic,
    apiKeySecret: project.apiKeySecret,
    websiteUrl: project.websiteUrl,
  });
```

- [ ] **Step 2: Verify build passes**

```bash
cd packages/backend && pnpm build
```

Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add packages/backend/src/app/api/v1/onboarding/project/route.ts
git commit -m "feat: accept websiteUrl in onboarding project creation"
```

---

### Task 5: Update Widget Settings API to Accept websiteUrl

**Files:**
- Modify: `packages/backend/src/app/api/v1/projects/widget/route.ts`

- [ ] **Step 1: Add websiteUrl handling to the PATCH route**

In `packages/backend/src/app/api/v1/projects/widget/route.ts`, add the following block after the `widgetModes` validation block (after line 42, before the `Object.keys(data).length === 0` check):

```typescript
  if (body.websiteUrl !== undefined) {
    if (body.websiteUrl !== null && typeof body.websiteUrl !== 'string') {
      return NextResponse.json({ error: 'Invalid websiteUrl' }, { status: 400 });
    }
    data.websiteUrl = body.websiteUrl ? body.websiteUrl.trim() : null;
  }

  if (body.detectedPlatform !== undefined) {
    const validPlatforms = ['wordpress', 'shopify', 'squarespace', 'wix', 'webflow', null];
    if (!validPlatforms.includes(body.detectedPlatform)) {
      return NextResponse.json({ error: 'Invalid platform' }, { status: 400 });
    }
    data.detectedPlatform = body.detectedPlatform;
  }
```

Update the `select` on line 51 to include the new fields:

```typescript
    select: { widgetShape: true, widgetColors: true, widgetModes: true, websiteUrl: true, detectedPlatform: true },
```

- [ ] **Step 2: Verify build passes**

```bash
cd packages/backend && pnpm build
```

Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add packages/backend/src/app/api/v1/projects/widget/route.ts
git commit -m "feat: accept websiteUrl and detectedPlatform in widget settings PATCH"
```

---

### Task 6: Update Onboarding Flow UI — Add Website URL Field

**Files:**
- Modify: `packages/backend/src/app/onboarding/onboarding-flow.tsx`

- [ ] **Step 1: Add websiteUrl state variable**

In `packages/backend/src/app/onboarding/onboarding-flow.tsx`, add a new state variable after the `projectName` state (line 65):

```typescript
  const [websiteUrl, setWebsiteUrl] = useState('');
```

- [ ] **Step 2: Add website URL input field to the "create" step**

In the "create" step JSX (after the Project Name input block ending on line 308, before the Invites section starting on line 311), add:

```tsx
          {/* Website URL */}
          <div className="mb-6">
            <label className="text-xs font-semibold uppercase tracking-wider block mb-2" style={{ color: 'var(--text-muted, #9B9690)' }}>
              Website URL
            </label>
            <input
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="e.g. mycompany.com"
              className="w-full px-4 py-3 rounded-xl text-sm"
              style={{
                border: '1px solid var(--border, #E5E1DB)',
                background: 'var(--card-bg, #fff)',
                outline: 'none',
                fontFamily: 'inherit',
              }}
            />
            <p className="text-[11px] mt-1.5" style={{ color: 'var(--text-muted, #9B9690)' }}>
              We'll detect your platform and show you the easiest way to install.
            </p>
          </div>
```

- [ ] **Step 3: Send websiteUrl in the createProject function**

In the `createProject` function (line 117-136), update the `body` in `JSON.stringify` on line 125 to include the website URL:

```typescript
        body: JSON.stringify({
          name: projectName.trim(),
          invites: validInvites,
          websiteUrl: websiteUrl.trim() || undefined,
        }),
```

- [ ] **Step 4: Verify build passes**

```bash
cd packages/backend && pnpm build
```

Expected: Build succeeds.

- [ ] **Step 5: Commit**

```bash
git add packages/backend/src/app/onboarding/onboarding-flow.tsx
git commit -m "feat: add website URL input to onboarding project creation step"
```

---

### Task 7: Update Onboarding Flow UI — Platform-Aware Widget Install Step

**Files:**
- Modify: `packages/backend/src/app/onboarding/onboarding-flow.tsx`

This is the largest UI task. It replaces the generic widget install step with a platform-aware guided install.

- [ ] **Step 1: Add platform detection state and logic**

Add new state variables after the `websiteUrl` state (added in Task 6):

```typescript
  const [detectedPlatform, setDetectedPlatform] = useState<string | null>(null);
  const [detecting, setDetecting] = useState(false);
  const [manualPlatform, setManualPlatform] = useState<string | null>(null);
```

Add a computed value for the active platform:

```typescript
  const activePlatform = manualPlatform || detectedPlatform;
```

- [ ] **Step 2: Add platform detection call after project creation**

Update the `createProject` function. After `setCreatedProject(data)` on line 129, add platform detection:

```typescript
        setCreatedProject(data);
        setWidgetProjectId(data.id);

        // Detect platform if URL was provided
        if (websiteUrl.trim()) {
          setDetecting(true);
          try {
            const detectRes = await fetch('/api/v1/detect-platform', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ url: websiteUrl.trim() }),
            });
            if (detectRes.ok) {
              const detectData = await detectRes.json();
              setDetectedPlatform(detectData.platform);
              // Save to project
              if (detectData.platform) {
                fetch('/api/v1/projects/widget', {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ detectedPlatform: detectData.platform }),
                }).catch(() => {});
              }
            }
          } catch {
            // Detection failed silently — will show fallback
          } finally {
            setDetecting(false);
          }
        }

        nextStep();
```

Remove the existing `nextStep()` call that was on its own line after `setWidgetProjectId(data.id)`.

- [ ] **Step 3: Replace the widget install step JSX**

Replace the entire `{currentStep === 'widgets' && (...)}` block (starting around line 394) with the new platform-aware version. The new block should replace everything from `{currentStep === 'widgets' && (` through its closing `)}`.

```tsx
      {currentStep === 'widgets' && (
        <div>
          <h1
            className="text-2xl font-bold mb-2"
            style={{ fontFamily: 'var(--font-heading)', color: '#6B6560' }}
          >
            Install your widget
          </h1>

          {/* Platform detection result */}
          {detecting ? (
            <div className="flex items-center gap-2 mb-6 p-4 rounded-xl" style={{ background: '#F0EBFF', border: '1px solid #DDD5F3' }}>
              <div className="w-4 h-4 border-2 border-[#9B7ED8] border-t-transparent rounded-full animate-spin" />
              <p className="text-sm" style={{ color: '#6B6560' }}>Detecting your platform...</p>
            </div>
          ) : activePlatform ? (
            <div className="flex items-center gap-3 mb-4 p-4 rounded-xl" style={{ background: '#F0EBFF', border: '1px solid #DDD5F3' }}>
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-lg" style={{ background: '#fff' }}>
                {activePlatform === 'wordpress' && '🔵'}
                {activePlatform === 'shopify' && '🟢'}
                {activePlatform === 'squarespace' && '⬛'}
                {activePlatform === 'wix' && '🟡'}
                {activePlatform === 'webflow' && '🔷'}
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold" style={{ color: '#6B6560' }}>
                  We detected you're using {activePlatform.charAt(0).toUpperCase() + activePlatform.slice(1)}!
                </p>
                <p className="text-[11px]" style={{ color: 'var(--text-muted, #9B9690)' }}>
                  Here's the easiest way to install for your platform.
                </p>
              </div>
            </div>
          ) : websiteUrl.trim() ? (
            <p className="text-sm mb-4" style={{ color: 'var(--text-muted, #9B9690)' }}>
              We couldn't detect your platform automatically. Choose it below or send instructions to your web developer.
            </p>
          ) : (
            <p className="text-sm mb-4" style={{ color: 'var(--text-muted, #9B9690)' }}>
              Choose your platform below, or send these instructions to whoever manages your website.
            </p>
          )}

          {/* Manual platform override */}
          <div className="flex gap-1.5 mb-6 flex-wrap">
            {[
              { id: 'wordpress', label: 'WordPress', icon: '🔵' },
              { id: 'shopify', label: 'Shopify', icon: '🟢' },
              { id: 'squarespace', label: 'Squarespace', icon: '⬛' },
              { id: 'wix', label: 'Wix', icon: '🟡' },
              { id: 'webflow', label: 'Webflow', icon: '🔷' },
              { id: 'other', label: 'Other', icon: '🔧' },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setManualPlatform(p.id === 'other' ? null : p.id)}
                className="text-[11px] font-medium px-3 py-1.5 rounded-lg transition-all flex items-center gap-1"
                style={{
                  border: 'none',
                  background: (manualPlatform || detectedPlatform) === p.id ? '#9B7ED8' : 'var(--card-bg, #fff)',
                  color: (manualPlatform || detectedPlatform) === p.id ? '#fff' : 'var(--text-muted, #9B9690)',
                  cursor: 'pointer',
                  boxShadow: (manualPlatform || detectedPlatform) === p.id ? 'none' : 'inset 0 0 0 1px var(--border, #E5E1DB)',
                }}
              >
                <span>{p.icon}</span> {p.label}
              </button>
            ))}
          </div>

          {selectedWidgetProject && (
            <div className="flex flex-col gap-4 mb-6">

              {/* WordPress guide */}
              {activePlatform === 'wordpress' && (
                <div className="rounded-xl p-5" style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border, #E5E1DB)' }}>
                  <h3 className="text-sm font-bold mb-3" style={{ color: '#6B6560' }}>Install via WordPress Plugin</h3>
                  <ol className="text-[12px] leading-relaxed flex flex-col gap-3" style={{ color: 'var(--text-muted, #9B9690)' }}>
                    <li className="flex gap-2">
                      <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0" style={{ background: '#F0EBFF', color: '#9B7ED8' }}>1</span>
                      <span>In your WordPress admin, go to <strong style={{ color: '#6B6560' }}>Plugins &rarr; Add New</strong></span>
                    </li>
                    <li className="flex gap-2">
                      <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0" style={{ background: '#F0EBFF', color: '#9B7ED8' }}>2</span>
                      <span>Search for <strong style={{ color: '#6B6560' }}>"Insert Headers and Footers"</strong> by WPCode and install it</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0" style={{ background: '#F0EBFF', color: '#9B7ED8' }}>3</span>
                      <span>Go to <strong style={{ color: '#6B6560' }}>Code Snippets &rarr; Header & Footer</strong></span>
                    </li>
                    <li className="flex gap-2">
                      <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0" style={{ background: '#F0EBFF', color: '#9B7ED8' }}>4</span>
                      <span>Paste this in the <strong style={{ color: '#6B6560' }}>Footer</strong> section:</span>
                    </li>
                  </ol>
                  <div className="mt-3 relative">
                    <pre className="text-[11px] p-3 rounded-lg overflow-x-auto" style={{ background: 'var(--bg, #FAF8F5)', border: '1px solid var(--border, #E5E1DB)', fontFamily: 'monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                      {snippetCode}
                    </pre>
                    <button
                      onClick={() => copyCode(snippetCode, 'platform-snippet')}
                      className="absolute top-2 right-2 text-[10px] font-medium px-2 py-1 rounded-lg"
                      style={{ background: copiedField === 'platform-snippet' ? '#F0EBFF' : '#fff', border: '1px solid var(--border, #E5E1DB)', cursor: 'pointer', color: copiedField === 'platform-snippet' ? '#9B7ED8' : 'var(--text-muted, #9B9690)' }}
                    >
                      {copiedField === 'platform-snippet' ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-[11px] mt-3" style={{ color: 'var(--text-muted, #9B9690)' }}>
                    Click <strong style={{ color: '#6B6560' }}>Save Changes</strong> and you're done!
                  </p>
                </div>
              )}

              {/* Shopify guide */}
              {activePlatform === 'shopify' && (
                <div className="rounded-xl p-5" style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border, #E5E1DB)' }}>
                  <h3 className="text-sm font-bold mb-3" style={{ color: '#6B6560' }}>Install on Shopify</h3>
                  <ol className="text-[12px] leading-relaxed flex flex-col gap-3" style={{ color: 'var(--text-muted, #9B9690)' }}>
                    <li className="flex gap-2">
                      <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0" style={{ background: '#F0EBFF', color: '#9B7ED8' }}>1</span>
                      <span>In your Shopify admin, go to <strong style={{ color: '#6B6560' }}>Online Store &rarr; Themes</strong></span>
                    </li>
                    <li className="flex gap-2">
                      <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0" style={{ background: '#F0EBFF', color: '#9B7ED8' }}>2</span>
                      <span>Click <strong style={{ color: '#6B6560' }}>Actions &rarr; Edit Code</strong></span>
                    </li>
                    <li className="flex gap-2">
                      <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0" style={{ background: '#F0EBFF', color: '#9B7ED8' }}>3</span>
                      <span>Open <strong style={{ color: '#6B6560' }}>theme.liquid</strong> and paste this just before <code>&lt;/body&gt;</code>:</span>
                    </li>
                  </ol>
                  <div className="mt-3 relative">
                    <pre className="text-[11px] p-3 rounded-lg overflow-x-auto" style={{ background: 'var(--bg, #FAF8F5)', border: '1px solid var(--border, #E5E1DB)', fontFamily: 'monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                      {snippetCode}
                    </pre>
                    <button
                      onClick={() => copyCode(snippetCode, 'platform-snippet')}
                      className="absolute top-2 right-2 text-[10px] font-medium px-2 py-1 rounded-lg"
                      style={{ background: copiedField === 'platform-snippet' ? '#F0EBFF' : '#fff', border: '1px solid var(--border, #E5E1DB)', cursor: 'pointer', color: copiedField === 'platform-snippet' ? '#9B7ED8' : 'var(--text-muted, #9B9690)' }}
                    >
                      {copiedField === 'platform-snippet' ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-[11px] mt-3" style={{ color: 'var(--text-muted, #9B9690)' }}>
                    Click <strong style={{ color: '#6B6560' }}>Save</strong> and the widget will appear on your store.
                  </p>
                </div>
              )}

              {/* Squarespace guide */}
              {activePlatform === 'squarespace' && (
                <div className="rounded-xl p-5" style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border, #E5E1DB)' }}>
                  <h3 className="text-sm font-bold mb-3" style={{ color: '#6B6560' }}>Install on Squarespace</h3>
                  <ol className="text-[12px] leading-relaxed flex flex-col gap-3" style={{ color: 'var(--text-muted, #9B9690)' }}>
                    <li className="flex gap-2">
                      <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0" style={{ background: '#F0EBFF', color: '#9B7ED8' }}>1</span>
                      <span>In your Squarespace dashboard, go to <strong style={{ color: '#6B6560' }}>Settings &rarr; Advanced &rarr; Code Injection</strong></span>
                    </li>
                    <li className="flex gap-2">
                      <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0" style={{ background: '#F0EBFF', color: '#9B7ED8' }}>2</span>
                      <span>Scroll down to the <strong style={{ color: '#6B6560' }}>Footer</strong> section and paste this:</span>
                    </li>
                  </ol>
                  <div className="mt-3 relative">
                    <pre className="text-[11px] p-3 rounded-lg overflow-x-auto" style={{ background: 'var(--bg, #FAF8F5)', border: '1px solid var(--border, #E5E1DB)', fontFamily: 'monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                      {snippetCode}
                    </pre>
                    <button
                      onClick={() => copyCode(snippetCode, 'platform-snippet')}
                      className="absolute top-2 right-2 text-[10px] font-medium px-2 py-1 rounded-lg"
                      style={{ background: copiedField === 'platform-snippet' ? '#F0EBFF' : '#fff', border: '1px solid var(--border, #E5E1DB)', cursor: 'pointer', color: copiedField === 'platform-snippet' ? '#9B7ED8' : 'var(--text-muted, #9B9690)' }}
                    >
                      {copiedField === 'platform-snippet' ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-[11px] mt-3" style={{ color: 'var(--text-muted, #9B9690)' }}>
                    Click <strong style={{ color: '#6B6560' }}>Save</strong> and you're done! Just 2 steps.
                  </p>
                </div>
              )}

              {/* Wix guide */}
              {activePlatform === 'wix' && (
                <div className="rounded-xl p-5" style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border, #E5E1DB)' }}>
                  <h3 className="text-sm font-bold mb-3" style={{ color: '#6B6560' }}>Install on Wix</h3>
                  <ol className="text-[12px] leading-relaxed flex flex-col gap-3" style={{ color: 'var(--text-muted, #9B9690)' }}>
                    <li className="flex gap-2">
                      <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0" style={{ background: '#F0EBFF', color: '#9B7ED8' }}>1</span>
                      <span>In your Wix dashboard, go to <strong style={{ color: '#6B6560' }}>Settings &rarr; Custom Code</strong> (under Advanced)</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0" style={{ background: '#F0EBFF', color: '#9B7ED8' }}>2</span>
                      <span>Click <strong style={{ color: '#6B6560' }}>+ Add Custom Code</strong></span>
                    </li>
                    <li className="flex gap-2">
                      <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0" style={{ background: '#F0EBFF', color: '#9B7ED8' }}>3</span>
                      <span>Paste the code below, set placement to <strong style={{ color: '#6B6560' }}>Body - end</strong>, and apply to <strong style={{ color: '#6B6560' }}>All pages</strong>:</span>
                    </li>
                  </ol>
                  <div className="mt-3 relative">
                    <pre className="text-[11px] p-3 rounded-lg overflow-x-auto" style={{ background: 'var(--bg, #FAF8F5)', border: '1px solid var(--border, #E5E1DB)', fontFamily: 'monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                      {snippetCode}
                    </pre>
                    <button
                      onClick={() => copyCode(snippetCode, 'platform-snippet')}
                      className="absolute top-2 right-2 text-[10px] font-medium px-2 py-1 rounded-lg"
                      style={{ background: copiedField === 'platform-snippet' ? '#F0EBFF' : '#fff', border: '1px solid var(--border, #E5E1DB)', cursor: 'pointer', color: copiedField === 'platform-snippet' ? '#9B7ED8' : 'var(--text-muted, #9B9690)' }}
                    >
                      {copiedField === 'platform-snippet' ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-[11px] mt-3" style={{ color: 'var(--text-muted, #9B9690)' }}>
                    Click <strong style={{ color: '#6B6560' }}>Apply</strong> and the widget will appear on every page.
                  </p>
                </div>
              )}

              {/* Webflow guide */}
              {activePlatform === 'webflow' && (
                <div className="rounded-xl p-5" style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border, #E5E1DB)' }}>
                  <h3 className="text-sm font-bold mb-3" style={{ color: '#6B6560' }}>Install on Webflow</h3>
                  <ol className="text-[12px] leading-relaxed flex flex-col gap-3" style={{ color: 'var(--text-muted, #9B9690)' }}>
                    <li className="flex gap-2">
                      <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0" style={{ background: '#F0EBFF', color: '#9B7ED8' }}>1</span>
                      <span>In your Webflow project, go to <strong style={{ color: '#6B6560' }}>Project Settings &rarr; Custom Code</strong></span>
                    </li>
                    <li className="flex gap-2">
                      <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0" style={{ background: '#F0EBFF', color: '#9B7ED8' }}>2</span>
                      <span>Paste this in the <strong style={{ color: '#6B6560' }}>Footer Code</strong> section:</span>
                    </li>
                  </ol>
                  <div className="mt-3 relative">
                    <pre className="text-[11px] p-3 rounded-lg overflow-x-auto" style={{ background: 'var(--bg, #FAF8F5)', border: '1px solid var(--border, #E5E1DB)', fontFamily: 'monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                      {snippetCode}
                    </pre>
                    <button
                      onClick={() => copyCode(snippetCode, 'platform-snippet')}
                      className="absolute top-2 right-2 text-[10px] font-medium px-2 py-1 rounded-lg"
                      style={{ background: copiedField === 'platform-snippet' ? '#F0EBFF' : '#fff', border: '1px solid var(--border, #E5E1DB)', cursor: 'pointer', color: copiedField === 'platform-snippet' ? '#9B7ED8' : 'var(--text-muted, #9B9690)' }}
                    >
                      {copiedField === 'platform-snippet' ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-[11px] mt-3" style={{ color: 'var(--text-muted, #9B9690)' }}>
                    Click <strong style={{ color: '#6B6560' }}>Save</strong> then <strong style={{ color: '#6B6560' }}>Publish</strong>. That's it!
                  </p>
                </div>
              )}

              {/* Unknown / Other / No platform — fallback */}
              {!activePlatform && (
                <div className="rounded-xl p-5" style={{ background: 'var(--card-bg, #fff)', border: '1px solid var(--border, #E5E1DB)' }}>
                  <h3 className="text-sm font-bold mb-3" style={{ color: '#6B6560' }}>Add to your website</h3>
                  <p className="text-[12px] mb-3" style={{ color: 'var(--text-muted, #9B9690)' }}>
                    Paste this one line anywhere in your site's HTML, just before <code>&lt;/body&gt;</code>:
                  </p>
                  <div className="relative">
                    <pre className="text-[11px] p-3 rounded-lg overflow-x-auto" style={{ background: 'var(--bg, #FAF8F5)', border: '1px solid var(--border, #E5E1DB)', fontFamily: 'monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                      {snippetCode}
                    </pre>
                    <button
                      onClick={() => copyCode(snippetCode, 'platform-snippet')}
                      className="absolute top-2 right-2 text-[10px] font-medium px-2 py-1 rounded-lg"
                      style={{ background: copiedField === 'platform-snippet' ? '#F0EBFF' : '#fff', border: '1px solid var(--border, #E5E1DB)', cursor: 'pointer', color: copiedField === 'platform-snippet' ? '#9B7ED8' : 'var(--text-muted, #9B9690)' }}
                    >
                      {copiedField === 'platform-snippet' ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                </div>
              )}

              {/* Send to IT / web developer — always visible */}
              <div
                className="rounded-xl p-4"
                style={{ background: '#F0EBFF', border: '1px solid #DDD5F3' }}
              >
                <p className="text-[13px] font-medium mb-3" style={{ color: '#6B6560' }}>
                  Not sure how? Send these instructions to whoever manages your website.
                </p>
                {itSent ? (
                  <p className="text-[12px] font-medium" style={{ color: '#9B7ED8' }}>
                    Setup instructions sent!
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
            </div>
          )}

          {/* Navigation */}
          <div className="flex gap-3 mt-2">
            <button
              onClick={nextStep}
              className="flex-1 py-3 rounded-xl text-sm font-semibold"
              style={{
                background: 'var(--card-bg, #fff)',
                border: '1px solid var(--border, #E5E1DB)',
                cursor: 'pointer',
                color: 'var(--text-muted, #9B9690)',
              }}
            >
              I'll do this later
            </button>
            <button
              onClick={nextStep}
              className="flex-1 py-3 rounded-xl text-sm font-semibold text-white"
              style={{ background: '#9B7ED8', border: 'none', cursor: 'pointer' }}
            >
              Continue
            </button>
          </div>
        </div>
      )}
```

- [ ] **Step 4: Remove old widget step content that was replaced**

Make sure the old `{currentStep === 'widgets' && (...)}` block is fully replaced — not duplicated. The old block includes the Cost Tracking section, Harness API section, and detailed framework-specific instructions. All of that moves to the dashboard only (it's already in `widget-content.tsx`). The onboarding step should only show the simplified platform-specific guide.

- [ ] **Step 5: Verify build passes**

```bash
cd packages/backend && pnpm build
```

Expected: Build succeeds.

- [ ] **Step 6: Commit**

```bash
git add packages/backend/src/app/onboarding/onboarding-flow.tsx
git commit -m "feat: replace generic widget install with platform-aware guided install"
```

---

### Task 8: Final Verification

- [ ] **Step 1: Run all tests**

```bash
cd packages/backend && pnpm test
```

Expected: All tests pass, including the new detect-platform tests.

- [ ] **Step 2: Run build**

```bash
cd packages/backend && pnpm build
```

Expected: Build succeeds with no type errors.

- [ ] **Step 3: Manual smoke test checklist**

Start the dev server (`pnpm dev` from root) and verify:

1. Sign up as a new user
2. On the "Create your own project" step, confirm the new "Website URL" field appears below project name
3. Enter a project name and a website URL (e.g., `example.squarespace.com`), create the project
4. On the widget install step, confirm platform detection runs and shows the detected platform
5. Confirm clicking a different platform in the selector switches the guide
6. Confirm the "Send to IT" email form still works
7. Confirm "I'll do this later" and "Continue" both advance to the next step
8. Confirm the sample inbox tour step still works
9. Confirm onboarding completes and redirects to dashboard

- [ ] **Step 4: Verify the detect-platform API directly**

```bash
curl -X POST http://localhost:3000/api/v1/detect-platform \
  -H "Content-Type: application/json" \
  -H "Cookie: <session-cookie>" \
  -d '{"url": "https://wordpress.org"}'
```

Expected: `{"platform":"wordpress","confidence":"high"}`
