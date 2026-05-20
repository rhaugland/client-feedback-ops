# Microsoft Outlook (365) Email Integration — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Microsoft 365 / Outlook as a second email provider alongside Gmail, with shared inbox and provider-aware replies.

**Architecture:** New `OutlookAccount` Prisma model + `lib/outlook/` library mirroring the Gmail pattern. Unified Email settings page shows both providers. Cron sync loops through both account types. Replies route through the originating provider.

**Tech Stack:** Next.js 14 App Router, Prisma, Microsoft Graph API v1.0, Microsoft Identity Platform OAuth2, AES-256-GCM token encryption.

---

## File Structure

**Create:**
- `packages/backend/src/lib/outlook/client.ts` — Microsoft Graph API wrapper
- `packages/backend/src/lib/outlook/parse.ts` — Graph message → ParsedEmail converter
- `packages/backend/src/lib/outlook/sync.ts` — Outlook sync logic (import + push state)
- `packages/backend/src/app/api/v1/outlook/auth/route.ts` — OAuth initiation
- `packages/backend/src/app/api/v1/outlook/callback/route.ts` — OAuth callback
- `packages/backend/src/app/api/v1/outlook/disconnect/route.ts` — Disconnect account
- `packages/backend/src/app/api/v1/outlook/sync/route.ts` — Manual sync trigger
- `packages/backend/src/app/api/v1/outlook/send/route.ts` — Send reply via Outlook

**Modify:**
- `packages/backend/prisma/schema.prisma` — Add `OutlookAccount` model, modify `EmailMessage`
- `packages/backend/src/app/dashboard/settings/gmail/page.tsx` — Fetch both accounts
- `packages/backend/src/app/dashboard/settings/gmail/gmail-settings.tsx` — Rename to `email-settings.tsx`, show both provider cards
- `packages/backend/src/app/api/cron/gmail-sync/route.ts` — Add Outlook sync loop
- `packages/backend/src/app/dashboard/inbox-content.tsx` — Provider-aware reply routing
- `packages/backend/src/lib/gmail/sync.ts` — Add `provider: 'gmail'` to metadata
- `turbo.json` — Add `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` to env array

---

### Task 1: Database Schema Changes

**Files:**
- Modify: `packages/backend/prisma/schema.prisma`

- [ ] **Step 1: Add OutlookAccount model to Prisma schema**

Open `packages/backend/prisma/schema.prisma`. Add after the `GmailAccount` model (around line 325):

```prisma
model OutlookAccount {
  id           String         @id @default(cuid())
  userId       String         @unique
  email        String
  accessToken  String
  refreshToken String
  expiresAt    DateTime
  lastSyncAt   DateTime?
  connected    Boolean        @default(true)
  createdAt    DateTime       @default(now())
  user         User           @relation(fields: [userId], references: [id])
  messages     EmailMessage[]
}
```

Also add to the `User` model (find the existing `gmailAccount GmailAccount?` line and add below it):

```prisma
outlookAccount OutlookAccount?
```

- [ ] **Step 2: Modify EmailMessage model for multi-provider support**

Replace the existing `EmailMessage` model with:

```prisma
model EmailMessage {
  id                String          @id @default(cuid())
  gmailAccountId    String?
  gmailMessageId    String?         @unique
  gmailThreadId     String?
  outlookAccountId  String?
  outlookMessageId  String?         @unique
  outlookThreadId   String?
  feedbackId        String
  direction         String
  createdAt         DateTime        @default(now())
  gmailAccount      GmailAccount?   @relation(fields: [gmailAccountId], references: [id])
  outlookAccount    OutlookAccount? @relation(fields: [outlookAccountId], references: [id])
  feedback          Feedback        @relation(fields: [feedbackId], references: [id])

  @@index([gmailThreadId])
  @@index([outlookThreadId])
  @@index([feedbackId])
}
```

- [ ] **Step 3: Run prisma format and validate**

Run: `cd packages/backend && npx prisma format && npx prisma validate`
Expected: "✔ Your Prisma schema is valid."

- [ ] **Step 4: Generate Prisma client**

Run: `cd packages/backend && npx prisma generate`
Expected: "✔ Generated Prisma Client"

- [ ] **Step 5: Commit**

```bash
git add packages/backend/prisma/schema.prisma
git commit -m "feat: add OutlookAccount model and multi-provider EmailMessage schema"
```

---

### Task 2: Outlook Graph API Client

**Files:**
- Create: `packages/backend/src/lib/outlook/client.ts`

- [ ] **Step 1: Create the Outlook API client**

Create `packages/backend/src/lib/outlook/client.ts`:

```typescript
const GRAPH_API = 'https://graph.microsoft.com/v1.0';
const TOKEN_URL = 'https://login.microsoftonline.com/organizations/oauth2/v2.0/token';

export async function refreshAccessToken(
  refreshToken: string,
  clientId: string,
  clientSecret: string,
): Promise<{ accessToken: string; expiresAt: Date }> {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
      scope: 'Mail.Read Mail.Send Mail.ReadWrite User.Read offline_access',
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error_description || data.error || 'Token refresh failed');

  return {
    accessToken: data.access_token,
    expiresAt: new Date(Date.now() + data.expires_in * 1000),
  };
}

export async function fetchMessages(
  accessToken: string,
  opts: { sinceDate: string; top?: number },
): Promise<any[]> {
  const filter = `receivedDateTime ge ${opts.sinceDate}`;
  const params = new URLSearchParams({
    $filter: filter,
    $top: String(opts.top || 50),
    $orderby: 'receivedDateTime desc',
    $select: 'id,conversationId,from,toRecipients,ccRecipients,subject,receivedDateTime,body,isRead,hasAttachments,internetMessageId',
  });

  const res = await fetch(`${GRAPH_API}/me/mailFolders/inbox/messages?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Failed to fetch messages');

  return data.value || [];
}

export async function fetchMessage(
  accessToken: string,
  messageId: string,
): Promise<any> {
  const res = await fetch(`${GRAPH_API}/me/messages/${messageId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Failed to fetch message');
  return data;
}

export async function sendReply(
  accessToken: string,
  messageId: string,
  body: string,
  cc?: string[],
): Promise<void> {
  const payload: any = {
    message: {
      body: {
        contentType: 'Text',
        content: body,
      },
    },
  };

  if (cc?.length) {
    payload.message.ccRecipients = cc.map((addr) => ({
      emailAddress: { address: addr },
    }));
  }

  const res = await fetch(`${GRAPH_API}/me/messages/${messageId}/reply`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error?.message || 'Failed to send reply');
  }
}

export async function markAsRead(
  accessToken: string,
  messageId: string,
): Promise<void> {
  const res = await fetch(`${GRAPH_API}/me/messages/${messageId}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ isRead: true }),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error?.message || 'Failed to mark as read');
  }
}

export async function archiveMessage(
  accessToken: string,
  messageId: string,
): Promise<void> {
  const res = await fetch(`${GRAPH_API}/me/messages/${messageId}/move`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ destinationId: 'archive' }),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error?.message || 'Failed to archive message');
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add packages/backend/src/lib/outlook/client.ts
git commit -m "feat: add Microsoft Graph API client for Outlook"
```

---

### Task 3: Outlook Email Parser

**Files:**
- Create: `packages/backend/src/lib/outlook/parse.ts`

- [ ] **Step 1: Create the Outlook message parser**

Create `packages/backend/src/lib/outlook/parse.ts`:

```typescript
export interface ParsedOutlookEmail {
  outlookMessageId: string;
  conversationId: string;
  from: string;
  fromAddress: string;
  to: string;
  cc: string | null;
  subject: string;
  date: string;
  internetMessageId: string;
  body: string;
  hasAttachments: boolean;
  isRead: boolean;
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<head[^>]*>[\s\S]*?<\/head>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<\/tr>/gi, '\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function formatAddress(emailAddress: { name?: string; address: string }): string {
  if (emailAddress.name) {
    return `${emailAddress.name} <${emailAddress.address}>`;
  }
  return emailAddress.address;
}

export function parseOutlookMessage(raw: any): ParsedOutlookEmail {
  const from = raw.from?.emailAddress || { name: '', address: '' };
  const toRecipients = (raw.toRecipients || [])
    .map((r: any) => formatAddress(r.emailAddress))
    .join(', ');
  const ccRecipients = (raw.ccRecipients || [])
    .map((r: any) => formatAddress(r.emailAddress))
    .join(', ');

  let body = '';
  if (raw.body?.content) {
    if (raw.body.contentType === 'html') {
      body = stripHtml(raw.body.content);
    } else {
      body = raw.body.content;
    }
  }

  return {
    outlookMessageId: raw.id,
    conversationId: raw.conversationId,
    from: formatAddress(from),
    fromAddress: from.address,
    to: toRecipients,
    cc: ccRecipients || null,
    subject: raw.subject || '',
    date: raw.receivedDateTime || '',
    internetMessageId: raw.internetMessageId || '',
    body: body || '[No text content]',
    hasAttachments: raw.hasAttachments || false,
    isRead: raw.isRead || false,
  };
}
```

- [ ] **Step 2: Commit**

```bash
git add packages/backend/src/lib/outlook/parse.ts
git commit -m "feat: add Outlook email message parser"
```

---

### Task 4: Outlook Sync Logic

**Files:**
- Create: `packages/backend/src/lib/outlook/sync.ts`

- [ ] **Step 1: Create the Outlook sync module**

Create `packages/backend/src/lib/outlook/sync.ts`:

```typescript
import { db } from '@/lib/db';
import { fetchMessage, markAsRead, archiveMessage } from './client';
import { parseOutlookMessage } from './parse';

interface OutlookAccountRow {
  id: string;
  userId: string;
  email: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
  lastSyncAt: Date | null;
  connected: boolean;
  createdAt: Date;
}

export async function processNewMessages(
  account: OutlookAccountRow,
  messages: any[],
  accessToken: string,
): Promise<number> {
  let projectId: string | undefined;
  let processed = 0;

  for (const msg of messages) {
    try {
      const parsed = parseOutlookMessage(msg);

      // Skip if already imported
      const existing = await db.emailMessage.findUnique({
        where: { outlookMessageId: parsed.outlookMessageId },
      });
      if (existing) continue;

      // Lazy-load project ID
      if (!projectId) {
        const membership = await db.projectMember.findFirst({
          where: { userId: account.userId },
          orderBy: { project: { createdAt: 'asc' } },
        });
        if (!membership) {
          console.error(`[outlook-sync] No project found for user ${account.userId}`);
          return 0;
        }
        projectId = membership.projectId;
      }

      // Check if this conversation thread already exists
      const existingThread = await db.emailMessage.findFirst({
        where: { outlookThreadId: parsed.conversationId },
        select: { feedbackId: true },
      });

      if (existingThread) {
        // Add as comment to existing feedback
        await db.comment.create({
          data: {
            feedbackId: existingThread.feedbackId,
            author: parsed.from,
            body: parsed.body,
            visibleToSubmitter: true,
          },
        });

        await db.emailMessage.create({
          data: {
            outlookAccountId: account.id,
            outlookMessageId: parsed.outlookMessageId,
            outlookThreadId: parsed.conversationId,
            feedbackId: existingThread.feedbackId,
            direction: 'inbound',
          },
        });
      } else {
        // Create new feedback item
        const feedback = await db.feedback.create({
          data: {
            projectId,
            type: 'email',
            sentiment: 3,
            category: parsed.subject || 'No subject',
            responses: { primary: parsed.body },
            metadata: {
              provider: 'outlook',
              from: parsed.from,
              to: parsed.to,
              cc: parsed.cc,
              subject: parsed.subject,
              conversationId: parsed.conversationId,
              internetMessageId: parsed.internetMessageId,
              outlookMessageId: parsed.outlookMessageId,
              hasAttachments: parsed.hasAttachments,
            },
            readAt: parsed.isRead ? new Date() : null,
          },
        });

        await db.emailMessage.create({
          data: {
            outlookAccountId: account.id,
            outlookMessageId: parsed.outlookMessageId,
            outlookThreadId: parsed.conversationId,
            feedbackId: feedback.id,
            direction: 'inbound',
          },
        });
      }

      processed++;
    } catch (err) {
      console.error(`[outlook-sync] Failed to process message ${msg.id}:`, err);
    }
  }

  return processed;
}

export async function syncStateToOutlook(
  account: OutlookAccountRow,
  accessToken: string,
): Promise<void> {
  if (!account.lastSyncAt) return;

  const membership = await db.projectMember.findFirst({
    where: { userId: account.userId },
    select: { projectId: true },
  });
  if (!membership) return;

  // Items read in Two Cents since last sync -> mark read in Outlook
  const readItems = await db.feedback.findMany({
    where: {
      projectId: membership.projectId,
      type: 'email',
      readAt: { gt: account.lastSyncAt },
    },
    select: { id: true },
  });

  for (const item of readItems) {
    const emailMsg = await db.emailMessage.findFirst({
      where: {
        feedbackId: item.id,
        direction: 'inbound',
        outlookMessageId: { not: null },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (emailMsg?.outlookMessageId) {
      try {
        await markAsRead(accessToken, emailMsg.outlookMessageId);
      } catch (err) {
        console.error(`[outlook-sync] Failed to mark read: ${emailMsg.outlookMessageId}`, err);
      }
    }
  }

  // Items dismissed in Two Cents since last sync -> archive in Outlook
  const dismissedItems = await db.feedback.findMany({
    where: {
      projectId: membership.projectId,
      type: 'email',
      status: 'delete',
      deletedAt: { gt: account.lastSyncAt },
    },
    select: { id: true },
  });

  for (const item of dismissedItems) {
    const emailMsg = await db.emailMessage.findFirst({
      where: {
        feedbackId: item.id,
        direction: 'inbound',
        outlookMessageId: { not: null },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (emailMsg?.outlookMessageId) {
      try {
        await archiveMessage(accessToken, emailMsg.outlookMessageId);
      } catch (err) {
        console.error(`[outlook-sync] Failed to archive: ${emailMsg.outlookMessageId}`, err);
      }
    }
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add packages/backend/src/lib/outlook/sync.ts
git commit -m "feat: add Outlook sync logic (import messages + push state)"
```

---

### Task 5: Outlook OAuth Routes

**Files:**
- Create: `packages/backend/src/app/api/v1/outlook/auth/route.ts`
- Create: `packages/backend/src/app/api/v1/outlook/callback/route.ts`

- [ ] **Step 1: Create OAuth initiation route**

Create `packages/backend/src/app/api/v1/outlook/auth/route.ts`:

```typescript
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getSession } from '@/lib/auth';
import { randomBytes } from 'crypto';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const clientId = process.env.MICROSOFT_CLIENT_ID;
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/v1/outlook/callback`;

  if (!clientId) {
    return NextResponse.json({ error: 'Microsoft OAuth not configured' }, { status: 500 });
  }

  // CSRF state token
  const state = randomBytes(32).toString('hex');
  (await cookies()).set('outlook_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 600,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    scope: 'Mail.Read Mail.Send Mail.ReadWrite User.Read offline_access',
    state,
    prompt: 'consent',
  });

  return NextResponse.redirect(
    `https://login.microsoftonline.com/organizations/oauth2/v2.0/authorize?${params}`,
  );
}
```

- [ ] **Step 2: Create OAuth callback route**

Create `packages/backend/src/app/api/v1/outlook/callback/route.ts`:

```typescript
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getSession } from '@/lib/auth';
import { encryptToken } from '@/lib/gmail/crypto';
import { db } from '@/lib/db';

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.redirect('/');

  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const error = url.searchParams.get('error');

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  if (error) {
    return NextResponse.redirect(`${baseUrl}/dashboard/settings/gmail?outlook_error=denied`);
  }

  if (!code || !state) {
    return NextResponse.redirect(`${baseUrl}/dashboard/settings/gmail?outlook_error=missing_params`);
  }

  // Verify CSRF state
  const cookieStore = await cookies();
  const savedState = cookieStore.get('outlook_oauth_state')?.value;
  cookieStore.delete('outlook_oauth_state');

  if (!savedState || savedState !== state) {
    return NextResponse.redirect(`${baseUrl}/dashboard/settings/gmail?outlook_error=invalid_state`);
  }

  const clientId = process.env.MICROSOFT_CLIENT_ID!;
  const clientSecret = process.env.MICROSOFT_CLIENT_SECRET!;
  const redirectUri = `${baseUrl}/api/v1/outlook/callback`;

  // Exchange code for tokens
  const tokenRes = await fetch('https://login.microsoftonline.com/organizations/oauth2/v2.0/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
      scope: 'Mail.Read Mail.Send Mail.ReadWrite User.Read offline_access',
    }),
  });

  const tokenData = await tokenRes.json();
  if (!tokenRes.ok) {
    console.error('[outlook-oauth] Token exchange failed:', tokenData);
    return NextResponse.redirect(`${baseUrl}/dashboard/settings/gmail?outlook_error=token_exchange`);
  }

  // Get user's email address
  const profileRes = await fetch('https://graph.microsoft.com/v1.0/me', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  const profile = await profileRes.json();
  const email = profile.mail || profile.userPrincipalName || '';

  // Upsert OutlookAccount
  await db.outlookAccount.upsert({
    where: { userId: session.userId },
    create: {
      userId: session.userId,
      email,
      accessToken: encryptToken(tokenData.access_token),
      refreshToken: encryptToken(tokenData.refresh_token),
      expiresAt: new Date(Date.now() + tokenData.expires_in * 1000),
      connected: true,
    },
    update: {
      email,
      accessToken: encryptToken(tokenData.access_token),
      refreshToken: encryptToken(tokenData.refresh_token),
      expiresAt: new Date(Date.now() + tokenData.expires_in * 1000),
      connected: true,
    },
  });

  return NextResponse.redirect(`${baseUrl}/dashboard/settings/gmail?outlook_success=connected`);
}
```

- [ ] **Step 3: Commit**

```bash
git add packages/backend/src/app/api/v1/outlook/auth/route.ts packages/backend/src/app/api/v1/outlook/callback/route.ts
git commit -m "feat: add Outlook OAuth2 auth and callback routes"
```

---

### Task 6: Outlook Disconnect, Sync, and Send Routes

**Files:**
- Create: `packages/backend/src/app/api/v1/outlook/disconnect/route.ts`
- Create: `packages/backend/src/app/api/v1/outlook/sync/route.ts`
- Create: `packages/backend/src/app/api/v1/outlook/send/route.ts`

- [ ] **Step 1: Create disconnect route**

Create `packages/backend/src/app/api/v1/outlook/disconnect/route.ts`:

```typescript
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await db.outlookAccount.updateMany({
    where: { userId: session.userId },
    data: { connected: false },
  });

  return NextResponse.json({ disconnected: true });
}
```

- [ ] **Step 2: Create manual sync route**

Create `packages/backend/src/app/api/v1/outlook/sync/route.ts`:

```typescript
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const res = await fetch(`${baseUrl}/api/cron/gmail-sync`, {
    method: 'POST',
    headers: { 'x-manual-trigger': 'true' },
  });

  const data = await res.json();
  return NextResponse.json(data);
}
```

- [ ] **Step 3: Create send reply route**

Create `packages/backend/src/app/api/v1/outlook/send/route.ts`:

```typescript
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { decryptToken, encryptToken } from '@/lib/gmail/crypto';
import { refreshAccessToken, sendReply } from '@/lib/outlook/client';

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const { feedbackId, body: replyBody, cc } = body as {
    feedbackId: string;
    body: string;
    cc?: string[];
  };

  if (!feedbackId || !replyBody?.trim()) {
    return NextResponse.json({ error: 'feedbackId and body are required' }, { status: 400 });
  }

  // Get feedback + verify it's an email type
  const feedback = await db.feedback.findUnique({ where: { id: feedbackId } });
  if (!feedback || feedback.type !== 'email') {
    return NextResponse.json({ error: 'Feedback item not found or not an email' }, { status: 404 });
  }

  // Get Outlook account
  const outlookAccount = await db.outlookAccount.findUnique({ where: { userId: session.userId } });
  if (!outlookAccount || !outlookAccount.connected) {
    return NextResponse.json({ error: 'Outlook not connected' }, { status: 400 });
  }

  // Refresh token if needed
  let accessToken: string;
  if (outlookAccount.expiresAt.getTime() < Date.now() + 5 * 60 * 1000) {
    const refreshToken = decryptToken(outlookAccount.refreshToken);
    const refreshed = await refreshAccessToken(
      refreshToken,
      process.env.MICROSOFT_CLIENT_ID!,
      process.env.MICROSOFT_CLIENT_SECRET!,
    );
    accessToken = refreshed.accessToken;
    await db.outlookAccount.update({
      where: { id: outlookAccount.id },
      data: {
        accessToken: encryptToken(refreshed.accessToken),
        expiresAt: refreshed.expiresAt,
      },
    });
  } else {
    accessToken = decryptToken(outlookAccount.accessToken);
  }

  const metadata = feedback.metadata as any;

  // Find the original inbound Outlook message to reply to
  const originalMsg = await db.emailMessage.findFirst({
    where: { feedbackId, direction: 'inbound', outlookMessageId: { not: null } },
    orderBy: { createdAt: 'desc' },
  });

  if (!originalMsg?.outlookMessageId) {
    return NextResponse.json({ error: 'No Outlook message found to reply to' }, { status: 400 });
  }

  // Send reply via Graph API
  await sendReply(accessToken, originalMsg.outlookMessageId, replyBody.trim(), cc);

  // Record outbound message (Graph reply API doesn't return the sent message ID,
  // so we generate a placeholder — it will be deduped on next sync by conversationId)
  await db.emailMessage.create({
    data: {
      outlookAccountId: outlookAccount.id,
      outlookMessageId: `outbound-${Date.now()}-${feedbackId}`,
      outlookThreadId: metadata.conversationId || null,
      feedbackId: feedback.id,
      direction: 'outbound',
    },
  });

  // Add as comment on the feedback item
  const user = await db.user.findUnique({ where: { id: session.userId } });
  await db.comment.create({
    data: {
      feedbackId: feedback.id,
      author: user?.name || outlookAccount.email,
      body: replyBody.trim(),
      visibleToSubmitter: true,
    },
  });

  return NextResponse.json({ sent: true });
}
```

- [ ] **Step 4: Commit**

```bash
git add packages/backend/src/app/api/v1/outlook/disconnect/route.ts packages/backend/src/app/api/v1/outlook/sync/route.ts packages/backend/src/app/api/v1/outlook/send/route.ts
git commit -m "feat: add Outlook disconnect, sync, and send API routes"
```

---

### Task 7: Add Outlook to Cron Sync

**Files:**
- Modify: `packages/backend/src/app/api/cron/gmail-sync/route.ts`

- [ ] **Step 1: Add Outlook sync loop to the cron handler**

Open `packages/backend/src/app/api/cron/gmail-sync/route.ts`. Add these imports at the top (after the existing Gmail imports):

```typescript
import { decryptToken as decryptOutlookToken, encryptToken as encryptOutlookToken } from '@/lib/gmail/crypto';
import { refreshAccessToken as refreshOutlookToken, fetchMessages as fetchOutlookMessages } from '@/lib/outlook/client';
import { processNewMessages as processOutlookMessages, syncStateToOutlook } from '@/lib/outlook/sync';
```

Note: Since Outlook uses the same crypto functions, the imports alias for clarity but point to the same module.

After the existing Gmail `for` loop (after the `results.push` for Gmail, around line 115), add the Outlook sync loop:

```typescript
  // --- Outlook sync ---
  const outlookAccounts = await db.outlookAccount.findMany({ where: { connected: true } });

  for (const account of outlookAccounts) {
    try {
      let accessToken: string;

      // Refresh token if needed (within 5 min of expiry)
      if (account.expiresAt.getTime() < Date.now() + 5 * 60 * 1000) {
        const refreshToken = decryptToken(account.refreshToken);
        const refreshed = await refreshOutlookToken(
          refreshToken,
          process.env.MICROSOFT_CLIENT_ID!,
          process.env.MICROSOFT_CLIENT_SECRET!,
        );
        accessToken = refreshed.accessToken;
        await db.outlookAccount.update({
          where: { id: account.id },
          data: {
            accessToken: encryptToken(refreshed.accessToken),
            expiresAt: refreshed.expiresAt,
          },
        });
      } else {
        accessToken = decryptToken(account.accessToken);
      }

      // Build date filter: since last sync or last 7 days
      const sinceDate = account.lastSyncAt
        ? account.lastSyncAt.toISOString()
        : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

      const messages = await fetchOutlookMessages(accessToken, {
        sinceDate,
        top: account.lastSyncAt ? 50 : 100,
      });

      const processed = await processOutlookMessages(account, messages, accessToken);

      // Push state changes back to Outlook
      await syncStateToOutlook(account, accessToken);

      // Update lastSyncAt
      await db.outlookAccount.update({
        where: { id: account.id },
        data: { lastSyncAt: new Date() },
      });

      results.push({ email: account.email, processed });
    } catch (err: any) {
      console.error(`[outlook-sync] Error syncing ${account.email}:`, err);

      // If token is revoked, mark account disconnected
      if (err.message?.includes('invalid_grant') || err.message?.includes('AADSTS')) {
        await db.outlookAccount.update({
          where: { id: account.id },
          data: { connected: false },
        });
      }

      results.push({ email: account.email, processed: 0, error: err.message });
    }
  }
```

- [ ] **Step 2: Commit**

```bash
git add packages/backend/src/app/api/cron/gmail-sync/route.ts
git commit -m "feat: add Outlook accounts to cron email sync loop"
```

---

### Task 8: Add Provider Field to Gmail Sync

**Files:**
- Modify: `packages/backend/src/lib/gmail/sync.ts`

- [ ] **Step 1: Add `provider: 'gmail'` to metadata in Gmail sync**

Open `packages/backend/src/lib/gmail/sync.ts`. Find the `metadata` object inside the `db.feedback.create` call (around line 65). Change it from:

```typescript
            metadata: {
              from: parsed.from,
              to: parsed.to,
              cc: parsed.cc,
              subject: parsed.subject,
              gmailThreadId: parsed.gmailThreadId,
              messageId: parsed.messageId,
              attachments: parsed.attachments,
            },
```

to:

```typescript
            metadata: {
              provider: 'gmail',
              from: parsed.from,
              to: parsed.to,
              cc: parsed.cc,
              subject: parsed.subject,
              gmailThreadId: parsed.gmailThreadId,
              messageId: parsed.messageId,
              attachments: parsed.attachments,
            },
```

- [ ] **Step 2: Commit**

```bash
git add packages/backend/src/lib/gmail/sync.ts
git commit -m "feat: add provider field to Gmail sync metadata for reply routing"
```

---

### Task 9: Unified Email Settings UI

**Files:**
- Modify: `packages/backend/src/app/dashboard/settings/gmail/page.tsx`
- Rename+Modify: `packages/backend/src/app/dashboard/settings/gmail/gmail-settings.tsx` → `email-settings.tsx`

- [ ] **Step 1: Update the server page to fetch both accounts**

Replace the entire contents of `packages/backend/src/app/dashboard/settings/gmail/page.tsx` with:

```typescript
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { redirect } from 'next/navigation';
import { EmailSettings } from './email-settings';

export default async function EmailSettingsPage({ searchParams }: { searchParams: { success?: string; error?: string; outlook_success?: string; outlook_error?: string } }) {
  const session = await getSession();
  if (!session) redirect('/');

  const params = await searchParams;

  const [gmailAccount, outlookAccount] = await Promise.all([
    db.gmailAccount.findUnique({
      where: { userId: session.userId },
      select: { email: true, connected: true, lastSyncAt: true },
    }),
    db.outlookAccount.findUnique({
      where: { userId: session.userId },
      select: { email: true, connected: true, lastSyncAt: true },
    }),
  ]);

  return (
    <div className="max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-heading)' }}>
          Email
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
          Connect your email accounts to see everything in the Two Cents inbox.
        </p>
      </div>

      {params.success === 'connected' && (
        <div className="card p-4 mb-6" style={{ background: '#DCFCE7', border: '1px solid #86EFAC' }}>
          <p className="text-sm font-medium" style={{ color: '#166534' }}>
            Gmail connected successfully! Your emails will start syncing shortly.
          </p>
        </div>
      )}

      {params.outlook_success === 'connected' && (
        <div className="card p-4 mb-6" style={{ background: '#DCFCE7', border: '1px solid #86EFAC' }}>
          <p className="text-sm font-medium" style={{ color: '#166534' }}>
            Microsoft 365 connected successfully! Your emails will start syncing shortly.
          </p>
        </div>
      )}

      {params.error && (
        <div className="card p-4 mb-6" style={{ background: '#FEF2F2', border: '1px solid #FECACA' }}>
          <p className="text-sm font-medium" style={{ color: '#991B1B' }}>
            {params.error === 'denied' ? 'Gmail access was denied.' :
             params.error === 'invalid_state' ? 'Security check failed. Please try again.' :
             'Something went wrong connecting Gmail. Please try again.'}
          </p>
        </div>
      )}

      {params.outlook_error && (
        <div className="card p-4 mb-6" style={{ background: '#FEF2F2', border: '1px solid #FECACA' }}>
          <p className="text-sm font-medium" style={{ color: '#991B1B' }}>
            {params.outlook_error === 'denied' ? 'Microsoft 365 access was denied.' :
             params.outlook_error === 'invalid_state' ? 'Security check failed. Please try again.' :
             'Something went wrong connecting Microsoft 365. Please try again.'}
          </p>
        </div>
      )}

      <EmailSettings
        gmail={{ connected: gmailAccount?.connected || false, email: gmailAccount?.email || null, lastSyncAt: gmailAccount?.lastSyncAt?.toISOString() || null }}
        outlook={{ connected: outlookAccount?.connected || false, email: outlookAccount?.email || null, lastSyncAt: outlookAccount?.lastSyncAt?.toISOString() || null }}
      />
    </div>
  );
}
```

- [ ] **Step 2: Create the unified EmailSettings component**

Rename `gmail-settings.tsx` to `email-settings.tsx` and replace its contents with:

```typescript
'use client';

import { useState } from 'react';

interface ProviderState {
  connected: boolean;
  email: string | null;
  lastSyncAt: string | null;
}

function ProviderCard({
  name,
  icon,
  provider,
  authUrl,
  disconnectUrl,
  syncUrl,
}: {
  name: string;
  icon: React.ReactNode;
  provider: ProviderState;
  authUrl: string;
  disconnectUrl: string;
  syncUrl: string;
}) {
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);

  async function handleSync() {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await fetch(syncUrl, { method: 'POST' });
      const data = await res.json();
      const total = data.synced?.reduce((s: number, r: any) => s + r.processed, 0) || 0;
      setSyncResult(`Synced ${total} new message${total !== 1 ? 's' : ''}`);
    } catch {
      setSyncResult('Sync failed. Please try again.');
    } finally {
      setSyncing(false);
    }
  }

  async function handleDisconnect() {
    if (!confirm(`Disconnect ${name}? Your synced emails will remain in Two Cents but no new emails will sync.`)) return;
    await fetch(disconnectUrl, { method: 'POST' });
    window.location.reload();
  }

  if (!provider.connected) {
    return (
      <div className="card p-6 flex items-center gap-4">
        <div className="flex-shrink-0">{icon}</div>
        <div className="flex-1">
          <h3 className="text-sm font-semibold" style={{ fontFamily: 'var(--font-heading)' }}>{name}</h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Not connected</p>
        </div>
        <a
          href={authUrl}
          className="px-4 py-2 rounded-lg text-sm font-medium no-underline"
          style={{ background: 'var(--accent)', color: '#fff' }}
        >
          Connect
        </a>
      </div>
    );
  }

  return (
    <div className="card p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-shrink-0">{icon}</div>
        <div className="flex-1">
          <p className="text-sm font-medium">{provider.email}</p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {provider.lastSyncAt
              ? `Last synced ${new Date(provider.lastSyncAt).toLocaleString()}`
              : 'Never synced'}
          </p>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          disabled
          className="px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2"
          style={{ background: '#16A34A', color: '#fff', cursor: 'default' }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M3 7l3 3 5-5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Connected
        </button>
        <button
          onClick={handleDisconnect}
          className="px-4 py-2 rounded-lg text-sm font-semibold"
          style={{ background: '#DC2626', color: '#fff' }}
        >
          Disconnect
        </button>
        <button
          onClick={handleSync}
          disabled={syncing}
          className="px-4 py-2 rounded-lg text-sm font-medium transition-opacity"
          style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-muted)', opacity: syncing ? 0.6 : 1 }}
        >
          {syncing ? 'Syncing...' : 'Sync now'}
        </button>
      </div>

      {syncResult && (
        <p className="text-xs mt-3" style={{ color: 'var(--text-muted)' }}>
          {syncResult}
        </p>
      )}
    </div>
  );
}

export function EmailSettings({ gmail, outlook }: { gmail: ProviderState; outlook: ProviderState }) {
  const gmailIcon = (
    <svg width="32" height="32" viewBox="0 0 48 48" style={{ display: 'block' }}>
      <path d="M6 12l18 12 18-12v24H6V12z" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinejoin="round" />
      <path d="M6 12h36L24 26 6 12z" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );

  const outlookIcon = (
    <svg width="32" height="32" viewBox="0 0 48 48" style={{ display: 'block' }}>
      <rect x="6" y="10" width="36" height="28" rx="3" fill="none" stroke="#0078D4" strokeWidth="2" />
      <path d="M6 14l18 10 18-10" fill="none" stroke="#0078D4" strokeWidth="2" />
    </svg>
  );

  return (
    <div className="flex flex-col gap-4">
      <ProviderCard
        name="Gmail"
        icon={gmailIcon}
        provider={gmail}
        authUrl="/api/v1/gmail/auth"
        disconnectUrl="/api/v1/gmail/disconnect"
        syncUrl="/api/v1/gmail/sync"
      />
      <ProviderCard
        name="Microsoft 365"
        icon={outlookIcon}
        provider={outlook}
        authUrl="/api/v1/outlook/auth"
        disconnectUrl="/api/v1/outlook/disconnect"
        syncUrl="/api/v1/outlook/sync"
      />
    </div>
  );
}
```

- [ ] **Step 3: Delete the old gmail-settings.tsx file**

```bash
rm packages/backend/src/app/dashboard/settings/gmail/gmail-settings.tsx
```

- [ ] **Step 4: Commit**

```bash
git add packages/backend/src/app/dashboard/settings/gmail/
git commit -m "feat: unified Email settings page with Gmail and Outlook provider cards"
```

---

### Task 10: Provider-Aware Reply Routing

**Files:**
- Modify: `packages/backend/src/app/dashboard/inbox-content.tsx`

- [ ] **Step 1: Update the reply handler to route by provider**

Open `packages/backend/src/app/dashboard/inbox-content.tsx`. Find the email reply section (the `if (selected.type === 'email')` block inside `sendComment`). Replace:

```typescript
    if (selected.type === 'email') {
      const res = await fetch('/api/v1/gmail/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedbackId: selected.id, body: commentText.trim() }),
      });
      if (!res.ok) throw new Error('Failed to send email reply');
```

with:

```typescript
    if (selected.type === 'email') {
      const provider = (selected.metadata as any)?.provider;
      const sendUrl = provider === 'outlook' ? '/api/v1/outlook/send' : '/api/v1/gmail/send';
      const res = await fetch(sendUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedbackId: selected.id, body: commentText.trim() }),
      });
      if (!res.ok) throw new Error('Failed to send email reply');
```

- [ ] **Step 2: Commit**

```bash
git add packages/backend/src/app/dashboard/inbox-content.tsx
git commit -m "feat: route email replies through originating provider (Gmail or Outlook)"
```

---

### Task 11: Environment Variables and Build Config

**Files:**
- Modify: `turbo.json` (repo root)

- [ ] **Step 1: Add Microsoft env vars to turbo.json**

Open `turbo.json` at the repo root. Find the `env` array inside the `build` task and add the two new variables:

```json
"env": [
  "DATABASE_URL",
  "JWT_SECRET",
  "ANTHROPIC_API_KEY",
  "RESEND_API_KEY",
  "TC_INTERNAL_KEY",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GMAIL_TOKEN_SECRET",
  "NEXT_PUBLIC_APP_URL",
  "MICROSOFT_CLIENT_ID",
  "MICROSOFT_CLIENT_SECRET"
]
```

- [ ] **Step 2: Commit**

```bash
git add turbo.json
git commit -m "feat: add Microsoft OAuth env vars to turbo build passthrough"
```

---

### Task 12: Verify Build

- [ ] **Step 1: Run prisma generate + next build locally**

```bash
cd packages/backend && npx prisma generate && cd ../.. && npm run build
```

Expected: Build succeeds with no TypeScript errors.

- [ ] **Step 2: Fix any TypeScript errors**

If there are errors related to the `EmailMessage` schema changes (fields that were required are now optional), fix them in the Gmail sync and send files — the `gmailAccountId` and `gmailMessageId` fields are now nullable, but existing Gmail code always provides them, so no logic changes are needed. If Prisma complains about the relation, ensure the `EmailMessage` model has both `gmailAccount` and `outlookAccount` as optional relations.

- [ ] **Step 3: Commit any fixes**

```bash
git add -A
git commit -m "fix: resolve TypeScript errors from schema changes"
```
