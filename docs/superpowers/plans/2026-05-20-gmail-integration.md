# Gmail Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bidirectional Gmail sync so Two Cents becomes Ryan's single workspace for email + feedback.

**Architecture:** Gmail OAuth tokens stored encrypted in new `GmailAccount` table. A Vercel cron polls Gmail every 5 minutes, creating Feedback items with `type: 'email'`. Replies send through Gmail API. Read/archive state syncs both ways. All within existing Next.js app.

**Tech Stack:** Next.js 14, Prisma, Gmail API (REST, no SDK), Vitest, Vercel Cron

**Spec:** `docs/superpowers/specs/2026-05-20-gmail-integration-design.md`

---

### Task 1: Prisma Schema — GmailAccount and EmailMessage tables

**Files:**
- Modify: `packages/backend/prisma/schema.prisma`

- [ ] **Step 1: Add GmailAccount model to schema.prisma**

Add at the bottom of the file, before the closing of the schema:

```prisma
model GmailAccount {
  id           String         @id @default(cuid())
  userId       String         @unique
  email        String
  accessToken  String
  refreshToken String
  expiresAt    DateTime
  historyId    String?
  lastSyncAt   DateTime?
  connected    Boolean        @default(true)
  createdAt    DateTime       @default(now())
  user         User           @relation(fields: [userId], references: [id])
  messages     EmailMessage[]
}

model EmailMessage {
  id              String       @id @default(cuid())
  gmailAccountId  String
  gmailMessageId  String       @unique
  gmailThreadId   String
  feedbackId      String
  direction       String       // "inbound" | "outbound"
  createdAt       DateTime     @default(now())
  gmailAccount    GmailAccount @relation(fields: [gmailAccountId], references: [id])
  feedback        Feedback     @relation(fields: [feedbackId], references: [id])

  @@index([gmailThreadId])
  @@index([feedbackId])
}
```

- [ ] **Step 2: Add relations to User and Feedback models**

In the `User` model, add after the `tasksAssigned` line:

```prisma
  gmailAccount         GmailAccount?
```

In the `Feedback` model, add after the `builds` line:

```prisma
  emailMessages        EmailMessage[]
```

- [ ] **Step 3: Run prisma generate to verify schema is valid**

Run: `cd packages/backend && npx prisma generate`
Expected: "Generated Prisma Client" success message

- [ ] **Step 4: Commit**

```bash
git add packages/backend/prisma/schema.prisma
git commit -m "feat: add GmailAccount and EmailMessage schema models"
```

---

### Task 2: Token encryption library

**Files:**
- Create: `packages/backend/src/lib/gmail/crypto.ts`
- Create: `packages/backend/tests/lib/gmail/crypto.test.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// packages/backend/tests/lib/gmail/crypto.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the env var before importing
vi.stubEnv('GMAIL_TOKEN_SECRET', 'test-secret-key-that-is-32-bytes!');

import { encryptToken, decryptToken } from '../../../src/lib/gmail/crypto';

describe('gmail token encryption', () => {
  it('round-trips a token through encrypt/decrypt', () => {
    const original = 'ya29.a0AfH6SMBxTHIS_IS_A_FAKE_ACCESS_TOKEN_1234567890';
    const encrypted = encryptToken(original);
    expect(encrypted).not.toBe(original);
    expect(encrypted).toContain(':'); // iv:ciphertext:tag format
    const decrypted = decryptToken(encrypted);
    expect(decrypted).toBe(original);
  });

  it('produces different ciphertext for the same input (random IV)', () => {
    const original = 'some-token-value';
    const a = encryptToken(original);
    const b = encryptToken(original);
    expect(a).not.toBe(b); // different IVs
    expect(decryptToken(a)).toBe(original);
    expect(decryptToken(b)).toBe(original);
  });

  it('throws on tampered ciphertext', () => {
    const encrypted = encryptToken('my-token');
    const parts = encrypted.split(':');
    parts[1] = parts[1].slice(0, -4) + 'XXXX'; // corrupt ciphertext
    expect(() => decryptToken(parts.join(':'))).toThrow();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd packages/backend && npx vitest run tests/lib/gmail/crypto.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Write the implementation**

```typescript
// packages/backend/src/lib/gmail/crypto.ts
import { createCipheriv, createDecipheriv, randomBytes, createHash } from 'crypto';

function getKey(): Buffer {
  const secret = process.env.GMAIL_TOKEN_SECRET;
  if (!secret) throw new Error('GMAIL_TOKEN_SECRET env var is required');
  // Derive a 32-byte key from the secret using SHA-256
  return createHash('sha256').update(secret).digest();
}

export function encryptToken(plaintext: string): string {
  const key = getKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  // Format: base64(iv):base64(ciphertext):base64(tag)
  return `${iv.toString('base64')}:${encrypted.toString('base64')}:${tag.toString('base64')}`;
}

export function decryptToken(stored: string): string {
  const key = getKey();
  const [ivB64, encB64, tagB64] = stored.split(':');
  const iv = Buffer.from(ivB64, 'base64');
  const encrypted = Buffer.from(encB64, 'base64');
  const tag = Buffer.from(tagB64, 'base64');
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return decipher.update(encrypted) + decipher.final('utf8');
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd packages/backend && npx vitest run tests/lib/gmail/crypto.test.ts`
Expected: 3 tests PASS

- [ ] **Step 5: Commit**

```bash
git add packages/backend/src/lib/gmail/crypto.ts packages/backend/tests/lib/gmail/crypto.test.ts
git commit -m "feat: add AES-256-GCM token encryption for Gmail OAuth"
```

---

### Task 3: Gmail API client (auth, fetch, send)

**Files:**
- Create: `packages/backend/src/lib/gmail/client.ts`
- Create: `packages/backend/tests/lib/gmail/client.test.ts`

- [ ] **Step 1: Write the failing test for token refresh**

```typescript
// packages/backend/tests/lib/gmail/client.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

// We test the pure functions, mocking fetch for API calls
const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);

import { refreshAccessToken, fetchMessages, fetchMessage, sendMessage, modifyMessage } from '../../../src/lib/gmail/client';

describe('gmail client', () => {
  beforeEach(() => {
    fetchMock.mockReset();
  });

  describe('refreshAccessToken', () => {
    it('returns new tokens on success', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          access_token: 'new-access-token',
          expires_in: 3600,
        }),
      });

      const result = await refreshAccessToken('my-refresh-token', 'client-id', 'client-secret');
      expect(result.accessToken).toBe('new-access-token');
      expect(result.expiresAt).toBeInstanceOf(Date);
      expect(result.expiresAt.getTime()).toBeGreaterThan(Date.now());

      const body = new URLSearchParams(fetchMock.mock.calls[0][1].body);
      expect(body.get('grant_type')).toBe('refresh_token');
      expect(body.get('refresh_token')).toBe('my-refresh-token');
    });

    it('throws on failed refresh', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ error: 'invalid_grant' }),
      });

      await expect(refreshAccessToken('bad-token', 'cid', 'cs')).rejects.toThrow('invalid_grant');
    });
  });

  describe('fetchMessages', () => {
    it('calls messages.list with query and returns message IDs', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          messages: [{ id: 'msg1' }, { id: 'msg2' }],
          nextPageToken: null,
        }),
      });

      const result = await fetchMessages('access-tok', { query: 'in:inbox after:1700000000' });
      expect(result.messageIds).toEqual(['msg1', 'msg2']);
      expect(fetchMock.mock.calls[0][0]).toContain('messages?q=');
    });

    it('returns empty array when no messages', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ resultSizeEstimate: 0 }),
      });

      const result = await fetchMessages('access-tok', { query: 'in:inbox' });
      expect(result.messageIds).toEqual([]);
    });
  });

  describe('fetchMessage', () => {
    it('returns full message payload', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'msg1',
          threadId: 'thread1',
          labelIds: ['INBOX', 'UNREAD'],
          payload: {
            headers: [
              { name: 'From', value: 'alice@example.com' },
              { name: 'Subject', value: 'Hello' },
            ],
            body: { data: btoa('Hello world') },
          },
        }),
      });

      const result = await fetchMessage('access-tok', 'msg1');
      expect(result.id).toBe('msg1');
      expect(result.threadId).toBe('thread1');
    });
  });

  describe('sendMessage', () => {
    it('posts base64url-encoded raw message', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'sent1', threadId: 'thread1' }),
      });

      const result = await sendMessage('access-tok', 'raw-rfc2822-content', 'thread1');
      expect(result.id).toBe('sent1');

      const callBody = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(callBody.threadId).toBe('thread1');
      expect(callBody.raw).toBeDefined();
    });
  });

  describe('modifyMessage', () => {
    it('adds and removes labels', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'msg1' }),
      });

      await modifyMessage('access-tok', 'msg1', { addLabels: ['STARRED'], removeLabels: ['UNREAD'] });

      const callBody = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(callBody.addLabelIds).toEqual(['STARRED']);
      expect(callBody.removeLabelIds).toEqual(['UNREAD']);
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd packages/backend && npx vitest run tests/lib/gmail/client.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Write the implementation**

```typescript
// packages/backend/src/lib/gmail/client.ts
const GMAIL_API = 'https://gmail.googleapis.com/gmail/v1/users/me';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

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
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Token refresh failed');

  return {
    accessToken: data.access_token,
    expiresAt: new Date(Date.now() + data.expires_in * 1000),
  };
}

export async function fetchMessages(
  accessToken: string,
  opts: { query: string; maxResults?: number; pageToken?: string },
): Promise<{ messageIds: string[]; nextPageToken: string | null }> {
  const params = new URLSearchParams({
    q: opts.query,
    maxResults: String(opts.maxResults || 50),
  });
  if (opts.pageToken) params.set('pageToken', opts.pageToken);

  const res = await fetch(`${GMAIL_API}/messages?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Failed to fetch messages');

  if (!data.messages) return { messageIds: [], nextPageToken: null };
  return {
    messageIds: data.messages.map((m: { id: string }) => m.id),
    nextPageToken: data.nextPageToken || null,
  };
}

export async function fetchMessage(
  accessToken: string,
  messageId: string,
): Promise<{
  id: string;
  threadId: string;
  labelIds: string[];
  payload: any;
}> {
  const res = await fetch(`${GMAIL_API}/messages/${messageId}?format=full`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Failed to fetch message');
  return data;
}

export async function sendMessage(
  accessToken: string,
  rawRfc2822: string,
  threadId?: string,
): Promise<{ id: string; threadId: string }> {
  const raw = Buffer.from(rawRfc2822)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const body: any = { raw };
  if (threadId) body.threadId = threadId;

  const res = await fetch(`${GMAIL_API}/messages/send`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Failed to send message');
  return data;
}

export async function modifyMessage(
  accessToken: string,
  messageId: string,
  opts: { addLabels?: string[]; removeLabels?: string[] },
): Promise<void> {
  const res = await fetch(`${GMAIL_API}/messages/${messageId}/modify`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      addLabelIds: opts.addLabels || [],
      removeLabelIds: opts.removeLabels || [],
    }),
  });

  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error?.message || 'Failed to modify message');
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd packages/backend && npx vitest run tests/lib/gmail/client.test.ts`
Expected: All 7 tests PASS

- [ ] **Step 5: Commit**

```bash
git add packages/backend/src/lib/gmail/client.ts packages/backend/tests/lib/gmail/client.test.ts
git commit -m "feat: add Gmail API client (fetch, send, modify, refresh)"
```

---

### Task 4: Email parser (headers, body extraction)

**Files:**
- Create: `packages/backend/src/lib/gmail/parse.ts`
- Create: `packages/backend/tests/lib/gmail/parse.test.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// packages/backend/tests/lib/gmail/parse.test.ts
import { describe, it, expect } from 'vitest';
import { parseGmailMessage, buildReplyRfc2822 } from '../../../src/lib/gmail/parse';

describe('parseGmailMessage', () => {
  it('extracts headers and plain text body from simple message', () => {
    const raw = {
      id: 'msg1',
      threadId: 'thread1',
      labelIds: ['INBOX', 'UNREAD'],
      payload: {
        headers: [
          { name: 'From', value: 'Alice <alice@example.com>' },
          { name: 'To', value: 'ryan@example.com' },
          { name: 'Cc', value: 'bob@example.com' },
          { name: 'Subject', value: 'Project update' },
          { name: 'Date', value: 'Mon, 19 May 2026 10:00:00 -0500' },
          { name: 'Message-ID', value: '<abc123@mail.gmail.com>' },
        ],
        mimeType: 'text/plain',
        body: {
          data: Buffer.from('Hey Ryan, here is the update.').toString('base64url'),
        },
      },
    };

    const parsed = parseGmailMessage(raw);
    expect(parsed.from).toBe('Alice <alice@example.com>');
    expect(parsed.to).toBe('ryan@example.com');
    expect(parsed.cc).toBe('bob@example.com');
    expect(parsed.subject).toBe('Project update');
    expect(parsed.messageId).toBe('<abc123@mail.gmail.com>');
    expect(parsed.body).toBe('Hey Ryan, here is the update.');
    expect(parsed.isUnread).toBe(true);
    expect(parsed.isInbox).toBe(true);
  });

  it('extracts text/plain from multipart message', () => {
    const raw = {
      id: 'msg2',
      threadId: 'thread2',
      labelIds: ['INBOX'],
      payload: {
        headers: [
          { name: 'From', value: 'bob@example.com' },
          { name: 'To', value: 'ryan@example.com' },
          { name: 'Subject', value: 'Multipart' },
          { name: 'Date', value: 'Mon, 19 May 2026 10:00:00 -0500' },
          { name: 'Message-ID', value: '<def456@mail.gmail.com>' },
        ],
        mimeType: 'multipart/alternative',
        body: { size: 0 },
        parts: [
          {
            mimeType: 'text/plain',
            body: { data: Buffer.from('Plain text body').toString('base64url') },
          },
          {
            mimeType: 'text/html',
            body: { data: Buffer.from('<b>HTML body</b>').toString('base64url') },
          },
        ],
      },
    };

    const parsed = parseGmailMessage(raw);
    expect(parsed.body).toBe('Plain text body');
  });

  it('strips HTML when only text/html part exists', () => {
    const raw = {
      id: 'msg3',
      threadId: 'thread3',
      labelIds: ['INBOX'],
      payload: {
        headers: [
          { name: 'From', value: 'carol@example.com' },
          { name: 'To', value: 'ryan@example.com' },
          { name: 'Subject', value: 'HTML only' },
          { name: 'Date', value: 'Mon, 19 May 2026 10:00:00 -0500' },
          { name: 'Message-ID', value: '<ghi789@mail.gmail.com>' },
        ],
        mimeType: 'text/html',
        body: {
          data: Buffer.from('<div>Hello <b>World</b></div>').toString('base64url'),
        },
      },
    };

    const parsed = parseGmailMessage(raw);
    expect(parsed.body).toContain('Hello');
    expect(parsed.body).toContain('World');
    expect(parsed.body).not.toContain('<div>');
    expect(parsed.body).not.toContain('<b>');
  });

  it('shows attachment placeholder for multipart/mixed with attachments', () => {
    const raw = {
      id: 'msg4',
      threadId: 'thread4',
      labelIds: ['INBOX'],
      payload: {
        headers: [
          { name: 'From', value: 'dave@example.com' },
          { name: 'To', value: 'ryan@example.com' },
          { name: 'Subject', value: 'With attachment' },
          { name: 'Date', value: 'Mon, 19 May 2026 10:00:00 -0500' },
          { name: 'Message-ID', value: '<jkl012@mail.gmail.com>' },
        ],
        mimeType: 'multipart/mixed',
        body: { size: 0 },
        parts: [
          {
            mimeType: 'text/plain',
            body: { data: Buffer.from('See attached').toString('base64url') },
          },
          {
            mimeType: 'application/pdf',
            filename: 'report.pdf',
            body: { attachmentId: 'att123', size: 50000 },
          },
        ],
      },
    };

    const parsed = parseGmailMessage(raw);
    expect(parsed.body).toContain('See attached');
    expect(parsed.attachments).toEqual([{ filename: 'report.pdf', mimeType: 'application/pdf' }]);
  });
});

describe('buildReplyRfc2822', () => {
  it('builds valid reply with threading headers', () => {
    const raw = buildReplyRfc2822({
      to: 'alice@example.com',
      from: 'ryan@example.com',
      subject: 'Re: Project update',
      inReplyTo: '<abc123@mail.gmail.com>',
      body: 'Thanks for the update!',
      originalBody: 'Hey Ryan, here is the update.',
      originalFrom: 'Alice <alice@example.com>',
      originalDate: 'Mon, 19 May 2026 10:00:00 -0500',
    });

    expect(raw).toContain('To: alice@example.com');
    expect(raw).toContain('From: ryan@example.com');
    expect(raw).toContain('Subject: Re: Project update');
    expect(raw).toContain('In-Reply-To: <abc123@mail.gmail.com>');
    expect(raw).toContain('References: <abc123@mail.gmail.com>');
    expect(raw).toContain('Thanks for the update!');
    expect(raw).toContain('Hey Ryan, here is the update.');
  });

  it('includes Cc when provided', () => {
    const raw = buildReplyRfc2822({
      to: 'alice@example.com',
      cc: 'bob@example.com, carol@example.com',
      from: 'ryan@example.com',
      subject: 'Re: Thread',
      inReplyTo: '<msg@test.com>',
      body: 'Reply',
      originalBody: 'Original',
      originalFrom: 'Alice',
      originalDate: 'Mon, 19 May 2026 10:00:00 -0500',
    });

    expect(raw).toContain('Cc: bob@example.com, carol@example.com');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd packages/backend && npx vitest run tests/lib/gmail/parse.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Write the implementation**

```typescript
// packages/backend/src/lib/gmail/parse.ts

interface GmailMessageRaw {
  id: string;
  threadId: string;
  labelIds: string[];
  payload: any;
}

export interface ParsedEmail {
  gmailMessageId: string;
  gmailThreadId: string;
  from: string;
  to: string;
  cc: string | null;
  subject: string;
  date: string;
  messageId: string;
  body: string;
  attachments: { filename: string; mimeType: string }[];
  isUnread: boolean;
  isInbox: boolean;
}

function getHeader(headers: { name: string; value: string }[], name: string): string {
  return headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || '';
}

function decodeBase64url(data: string): string {
  return Buffer.from(data, 'base64url').toString('utf8');
}

function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<\/div>/gi, '\n')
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

function extractBodyAndAttachments(payload: any): { body: string; attachments: { filename: string; mimeType: string }[] } {
  const attachments: { filename: string; mimeType: string }[] = [];

  function findTextPart(part: any): string | null {
    if (!part) return null;

    // Leaf node with body data
    if (part.body?.data) {
      if (part.mimeType === 'text/plain') return decodeBase64url(part.body.data);
      if (part.mimeType === 'text/html') return stripHtml(decodeBase64url(part.body.data));
    }

    // Attachment (has filename or attachmentId but is not text)
    if (part.filename && part.filename.length > 0) {
      attachments.push({ filename: part.filename, mimeType: part.mimeType });
      return null;
    }

    // Multipart — recurse through parts, prefer text/plain
    if (part.parts) {
      const plainPart = part.parts.find((p: any) => p.mimeType === 'text/plain');
      if (plainPart?.body?.data) return decodeBase64url(plainPart.body.data);

      const htmlPart = part.parts.find((p: any) => p.mimeType === 'text/html');
      if (htmlPart?.body?.data) {
        // Still collect attachments from other parts
        for (const p of part.parts) {
          if (p.filename && p.filename.length > 0) {
            attachments.push({ filename: p.filename, mimeType: p.mimeType });
          }
        }
        return stripHtml(decodeBase64url(htmlPart.body.data));
      }

      // Recurse deeper (multipart/mixed containing multipart/alternative)
      for (const p of part.parts) {
        const result = findTextPart(p);
        if (result) return result;
      }
    }

    return null;
  }

  const body = findTextPart(payload) || '[No text content]';
  return { body, attachments };
}

export function parseGmailMessage(raw: GmailMessageRaw): ParsedEmail {
  const headers = raw.payload.headers || [];
  const { body, attachments } = extractBodyAndAttachments(raw.payload);

  return {
    gmailMessageId: raw.id,
    gmailThreadId: raw.threadId,
    from: getHeader(headers, 'From'),
    to: getHeader(headers, 'To'),
    cc: getHeader(headers, 'Cc') || null,
    subject: getHeader(headers, 'Subject'),
    date: getHeader(headers, 'Date'),
    messageId: getHeader(headers, 'Message-ID'),
    body,
    attachments,
    isUnread: raw.labelIds.includes('UNREAD'),
    isInbox: raw.labelIds.includes('INBOX'),
  };
}

export function buildReplyRfc2822(opts: {
  to: string;
  cc?: string;
  from: string;
  subject: string;
  inReplyTo: string;
  body: string;
  originalBody: string;
  originalFrom: string;
  originalDate: string;
}): string {
  const lines: string[] = [
    `From: ${opts.from}`,
    `To: ${opts.to}`,
  ];
  if (opts.cc) lines.push(`Cc: ${opts.cc}`);
  lines.push(
    `Subject: ${opts.subject}`,
    `In-Reply-To: ${opts.inReplyTo}`,
    `References: ${opts.inReplyTo}`,
    `Content-Type: text/plain; charset=UTF-8`,
    `MIME-Version: 1.0`,
    ``,
    opts.body,
    ``,
    `---`,
    `On ${opts.originalDate}, ${opts.originalFrom} wrote:`,
    ``,
    opts.originalBody,
  );
  return lines.join('\r\n');
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd packages/backend && npx vitest run tests/lib/gmail/parse.test.ts`
Expected: All 6 tests PASS

- [ ] **Step 5: Commit**

```bash
git add packages/backend/src/lib/gmail/parse.ts packages/backend/tests/lib/gmail/parse.test.ts
git commit -m "feat: add Gmail message parser and RFC 2822 reply builder"
```

---

### Task 5: Sync engine

**Files:**
- Create: `packages/backend/src/lib/gmail/sync.ts`
- Create: `packages/backend/tests/lib/gmail/sync.test.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// packages/backend/tests/lib/gmail/sync.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.stubEnv('GMAIL_TOKEN_SECRET', 'test-secret-key-that-is-32-bytes!');
vi.stubEnv('GOOGLE_CLIENT_ID', 'test-client-id');
vi.stubEnv('GOOGLE_CLIENT_SECRET', 'test-client-secret');

// Mock gmail client
vi.mock('../../../src/lib/gmail/client', () => ({
  refreshAccessToken: vi.fn().mockResolvedValue({
    accessToken: 'fresh-token',
    expiresAt: new Date(Date.now() + 3600_000),
  }),
  fetchMessages: vi.fn().mockResolvedValue({ messageIds: ['msg1', 'msg2'], nextPageToken: null }),
  fetchMessage: vi.fn(),
  modifyMessage: vi.fn().mockResolvedValue(undefined),
}));

// Mock db
vi.mock('../../../src/lib/db', () => ({
  db: {
    gmailAccount: {
      findMany: vi.fn().mockResolvedValue([]),
      update: vi.fn().mockResolvedValue({}),
    },
    emailMessage: {
      findUnique: vi.fn().mockResolvedValue(null),
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: 'em1' }),
    },
    feedback: {
      create: vi.fn().mockResolvedValue({ id: 'fb1' }),
      findMany: vi.fn().mockResolvedValue([]),
    },
    comment: {
      create: vi.fn().mockResolvedValue({ id: 'c1' }),
    },
  },
}));

// Mock crypto
vi.mock('../../../src/lib/gmail/crypto', () => ({
  decryptToken: vi.fn((v: string) => `decrypted-${v}`),
  encryptToken: vi.fn((v: string) => `encrypted-${v}`),
}));

import { processNewMessages, syncStateToGmail } from '../../../src/lib/gmail/sync';
import { fetchMessage } from '../../../src/lib/gmail/client';
import { db } from '../../../src/lib/db';

describe('processNewMessages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates a new Feedback for a new thread', async () => {
    const mockGmailMsg = {
      id: 'msg1',
      threadId: 'thread1',
      labelIds: ['INBOX', 'UNREAD'],
      payload: {
        headers: [
          { name: 'From', value: 'alice@example.com' },
          { name: 'To', value: 'ryan@example.com' },
          { name: 'Subject', value: 'Hello' },
          { name: 'Date', value: 'Mon, 19 May 2026 10:00:00 -0500' },
          { name: 'Message-ID', value: '<abc@test.com>' },
        ],
        mimeType: 'text/plain',
        body: { data: Buffer.from('Email body text').toString('base64url') },
      },
    };

    vi.mocked(fetchMessage).mockResolvedValueOnce(mockGmailMsg);

    const account = {
      id: 'acct1',
      userId: 'user1',
      email: 'ryan@example.com',
      accessToken: 'enc-access',
      refreshToken: 'enc-refresh',
      expiresAt: new Date(Date.now() + 3600_000),
      historyId: null,
      lastSyncAt: null,
      connected: true,
      createdAt: new Date(),
    };

    await processNewMessages(account, ['msg1'], 'fresh-token');

    expect(db.feedback.create).toHaveBeenCalledOnce();
    const createCall = vi.mocked(db.feedback.create).mock.calls[0][0];
    expect(createCall.data.type).toBe('email');
    expect(createCall.data.responses.primary).toBe('Email body text');
    expect(createCall.data.metadata.from).toBe('alice@example.com');
    expect(createCall.data.metadata.subject).toBe('Hello');

    expect(db.emailMessage.create).toHaveBeenCalledOnce();
  });

  it('adds a comment for an existing thread', async () => {
    const mockGmailMsg = {
      id: 'msg2',
      threadId: 'thread1',
      labelIds: ['INBOX'],
      payload: {
        headers: [
          { name: 'From', value: 'alice@example.com' },
          { name: 'To', value: 'ryan@example.com' },
          { name: 'Subject', value: 'Re: Hello' },
          { name: 'Date', value: 'Tue, 20 May 2026 10:00:00 -0500' },
          { name: 'Message-ID', value: '<def@test.com>' },
        ],
        mimeType: 'text/plain',
        body: { data: Buffer.from('Follow up message').toString('base64url') },
      },
    };

    vi.mocked(fetchMessage).mockResolvedValueOnce(mockGmailMsg);

    // Simulate existing thread
    vi.mocked(db.emailMessage.findFirst).mockResolvedValueOnce({
      id: 'em-existing',
      feedbackId: 'fb-existing',
      gmailThreadId: 'thread1',
    } as any);

    const account = {
      id: 'acct1',
      userId: 'user1',
      email: 'ryan@example.com',
      accessToken: 'enc-access',
      refreshToken: 'enc-refresh',
      expiresAt: new Date(Date.now() + 3600_000),
      historyId: null,
      lastSyncAt: null,
      connected: true,
      createdAt: new Date(),
    };

    await processNewMessages(account, ['msg2'], 'fresh-token');

    expect(db.feedback.create).not.toHaveBeenCalled();
    expect(db.comment.create).toHaveBeenCalledOnce();
    const commentCall = vi.mocked(db.comment.create).mock.calls[0][0];
    expect(commentCall.data.body).toBe('Follow up message');
    expect(commentCall.data.feedbackId).toBe('fb-existing');
  });

  it('skips messages that already exist in EmailMessage table', async () => {
    vi.mocked(db.emailMessage.findUnique).mockResolvedValueOnce({ id: 'exists' } as any);

    const account = {
      id: 'acct1',
      userId: 'user1',
      email: 'ryan@example.com',
      accessToken: 'enc-access',
      refreshToken: 'enc-refresh',
      expiresAt: new Date(Date.now() + 3600_000),
      historyId: null,
      lastSyncAt: null,
      connected: true,
      createdAt: new Date(),
    };

    await processNewMessages(account, ['msg-dup'], 'fresh-token');

    expect(fetchMessage).not.toHaveBeenCalled();
    expect(db.feedback.create).not.toHaveBeenCalled();
  });
});

describe('syncStateToGmail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('is a callable function', () => {
    expect(typeof syncStateToGmail).toBe('function');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd packages/backend && npx vitest run tests/lib/gmail/sync.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Write the implementation**

```typescript
// packages/backend/src/lib/gmail/sync.ts
import { db } from '@/lib/db';
import { fetchMessage, modifyMessage } from './client';
import { parseGmailMessage } from './parse';

interface GmailAccountRow {
  id: string;
  userId: string;
  email: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
  historyId: string | null;
  lastSyncAt: Date | null;
  connected: boolean;
  createdAt: Date;
}

export async function processNewMessages(
  account: GmailAccountRow,
  messageIds: string[],
  accessToken: string,
): Promise<number> {
  // Find the project owned by this user (first one)
  let projectId: string | undefined;

  let processed = 0;

  for (const msgId of messageIds) {
    try {
      // Skip if already imported
      const existing = await db.emailMessage.findUnique({ where: { gmailMessageId: msgId } });
      if (existing) continue;

      const raw = await fetchMessage(accessToken, msgId);
      const parsed = parseGmailMessage(raw);

      // Lazy-load project ID
      if (!projectId) {
        const membership = await db.projectMember.findFirst({
          where: { userId: account.userId },
          orderBy: { project: { createdAt: 'asc' } },
        });
        if (!membership) {
          console.error(`[gmail-sync] No project found for user ${account.userId}`);
          return 0;
        }
        projectId = membership.projectId;
      }

      // Check if this thread already exists
      const existingThread = await db.emailMessage.findFirst({
        where: { gmailThreadId: parsed.gmailThreadId },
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
            gmailAccountId: account.id,
            gmailMessageId: parsed.gmailMessageId,
            gmailThreadId: parsed.gmailThreadId,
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
            sentiment: 3, // neutral default for email
            category: parsed.subject || 'No subject',
            responses: { primary: parsed.body },
            metadata: {
              from: parsed.from,
              to: parsed.to,
              cc: parsed.cc,
              subject: parsed.subject,
              gmailThreadId: parsed.gmailThreadId,
              messageId: parsed.messageId,
              attachments: parsed.attachments,
            },
            readAt: parsed.isUnread ? null : new Date(),
          },
        });

        await db.emailMessage.create({
          data: {
            gmailAccountId: account.id,
            gmailMessageId: parsed.gmailMessageId,
            gmailThreadId: parsed.gmailThreadId,
            feedbackId: feedback.id,
            direction: 'inbound',
          },
        });
      }

      processed++;
    } catch (err) {
      console.error(`[gmail-sync] Failed to process message ${msgId}:`, err);
      // Continue with next message
    }
  }

  return processed;
}

export async function syncStateToGmail(
  account: GmailAccountRow,
  accessToken: string,
): Promise<void> {
  if (!account.lastSyncAt) return; // No previous sync — nothing to push back

  // Find email feedback items that changed since last sync
  const membership = await db.projectMember.findFirst({
    where: { userId: account.userId },
    select: { projectId: true },
  });
  if (!membership) return;

  // Items read in Two Cents since last sync → mark read in Gmail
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
      where: { feedbackId: item.id, direction: 'inbound' },
      orderBy: { createdAt: 'desc' },
    });
    if (emailMsg) {
      try {
        await modifyMessage(accessToken, emailMsg.gmailMessageId, { removeLabels: ['UNREAD'] });
      } catch (err) {
        console.error(`[gmail-sync] Failed to mark read in Gmail: ${emailMsg.gmailMessageId}`, err);
      }
    }
  }

  // Items dismissed in Two Cents since last sync → archive in Gmail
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
      where: { feedbackId: item.id, direction: 'inbound' },
      orderBy: { createdAt: 'desc' },
    });
    if (emailMsg) {
      try {
        await modifyMessage(accessToken, emailMsg.gmailMessageId, { removeLabels: ['INBOX'] });
      } catch (err) {
        console.error(`[gmail-sync] Failed to archive in Gmail: ${emailMsg.gmailMessageId}`, err);
      }
    }
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd packages/backend && npx vitest run tests/lib/gmail/sync.test.ts`
Expected: All 4 tests PASS

- [ ] **Step 5: Commit**

```bash
git add packages/backend/src/lib/gmail/sync.ts packages/backend/tests/lib/gmail/sync.test.ts
git commit -m "feat: add Gmail sync engine (inbound messages + state sync)"
```

---

### Task 6: OAuth routes (auth + callback)

**Files:**
- Create: `packages/backend/src/app/api/v1/gmail/auth/route.ts`
- Create: `packages/backend/src/app/api/v1/gmail/callback/route.ts`

- [ ] **Step 1: Write the OAuth redirect route**

```typescript
// packages/backend/src/app/api/v1/gmail/auth/route.ts
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getSession } from '@/lib/auth';
import { randomBytes } from 'crypto';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/v1/gmail/callback`;

  if (!clientId) {
    return NextResponse.json({ error: 'Google OAuth not configured' }, { status: 500 });
  }

  // CSRF state token
  const state = randomBytes(32).toString('hex');
  (await cookies()).set('gmail_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 600, // 10 minutes
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: [
      'https://www.googleapis.com/auth/gmail.readonly',
      'https://www.googleapis.com/auth/gmail.send',
      'https://www.googleapis.com/auth/gmail.modify',
    ].join(' '),
    access_type: 'offline',
    prompt: 'consent',
    state,
  });

  return NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
}
```

- [ ] **Step 2: Write the OAuth callback route**

```typescript
// packages/backend/src/app/api/v1/gmail/callback/route.ts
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

  if (error) {
    return NextResponse.redirect('/dashboard/settings/gmail?error=denied');
  }

  if (!code || !state) {
    return NextResponse.redirect('/dashboard/settings/gmail?error=missing_params');
  }

  // Verify CSRF state
  const cookieStore = await cookies();
  const savedState = cookieStore.get('gmail_oauth_state')?.value;
  cookieStore.delete('gmail_oauth_state');

  if (!savedState || savedState !== state) {
    return NextResponse.redirect('/dashboard/settings/gmail?error=invalid_state');
  }

  const clientId = process.env.GOOGLE_CLIENT_ID!;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET!;
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/v1/gmail/callback`;

  // Exchange code for tokens
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  });

  const tokenData = await tokenRes.json();
  if (!tokenRes.ok) {
    console.error('[gmail-oauth] Token exchange failed:', tokenData);
    return NextResponse.redirect('/dashboard/settings/gmail?error=token_exchange');
  }

  // Get user's Gmail address
  const profileRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  const profile = await profileRes.json();

  // Upsert GmailAccount
  await db.gmailAccount.upsert({
    where: { userId: session.userId },
    create: {
      userId: session.userId,
      email: profile.emailAddress,
      accessToken: encryptToken(tokenData.access_token),
      refreshToken: encryptToken(tokenData.refresh_token),
      expiresAt: new Date(Date.now() + tokenData.expires_in * 1000),
      connected: true,
    },
    update: {
      email: profile.emailAddress,
      accessToken: encryptToken(tokenData.access_token),
      refreshToken: encryptToken(tokenData.refresh_token),
      expiresAt: new Date(Date.now() + tokenData.expires_in * 1000),
      connected: true,
    },
  });

  return NextResponse.redirect(
    `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard/settings/gmail?success=connected`,
  );
}
```

- [ ] **Step 3: Run existing tests to verify nothing is broken**

Run: `cd packages/backend && npx vitest run`
Expected: All existing tests still PASS

- [ ] **Step 4: Commit**

```bash
git add packages/backend/src/app/api/v1/gmail/auth/route.ts packages/backend/src/app/api/v1/gmail/callback/route.ts
git commit -m "feat: add Gmail OAuth auth and callback routes"
```

---

### Task 7: Cron sync endpoint + manual trigger

**Files:**
- Create: `packages/backend/src/app/api/cron/gmail-sync/route.ts`
- Create: `packages/backend/src/app/api/v1/gmail/sync/route.ts`
- Modify: `packages/backend/vercel.json`

- [ ] **Step 1: Write the cron endpoint**

```typescript
// packages/backend/src/app/api/cron/gmail-sync/route.ts
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { decryptToken, encryptToken } from '@/lib/gmail/crypto';
import { refreshAccessToken, fetchMessages } from '@/lib/gmail/client';
import { processNewMessages, syncStateToGmail } from '@/lib/gmail/sync';

export const maxDuration = 60; // Vercel function timeout

export async function POST(req: Request) {
  // Verify cron secret (Vercel sets this header for cron jobs)
  const authHeader = req.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  const isManualTrigger = req.headers.get('x-manual-trigger') === 'true';

  if (!isManualTrigger && cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const accounts = await db.gmailAccount.findMany({ where: { connected: true } });

  const results: { email: string; processed: number; error?: string }[] = [];

  for (const account of accounts) {
    try {
      let accessToken: string;

      // Refresh token if needed (within 5 min of expiry)
      if (account.expiresAt.getTime() < Date.now() + 5 * 60 * 1000) {
        const refreshToken = decryptToken(account.refreshToken);
        const refreshed = await refreshAccessToken(
          refreshToken,
          process.env.GOOGLE_CLIENT_ID!,
          process.env.GOOGLE_CLIENT_SECRET!,
        );
        accessToken = refreshed.accessToken;
        await db.gmailAccount.update({
          where: { id: account.id },
          data: {
            accessToken: encryptToken(refreshed.accessToken),
            expiresAt: refreshed.expiresAt,
          },
        });
      } else {
        accessToken = decryptToken(account.accessToken);
      }

      // Build query: all inbox messages since last sync
      const sinceEpoch = account.lastSyncAt
        ? Math.floor(account.lastSyncAt.getTime() / 1000)
        : Math.floor((Date.now() - 7 * 24 * 60 * 60 * 1000) / 1000); // First sync: last 7 days

      const query = `in:inbox after:${sinceEpoch}`;
      const { messageIds } = await fetchMessages(accessToken, {
        query,
        maxResults: account.lastSyncAt ? 50 : 100,
      });

      const processed = await processNewMessages(account, messageIds, accessToken);

      // Push state changes back to Gmail
      await syncStateToGmail(account, accessToken);

      // Update lastSyncAt
      await db.gmailAccount.update({
        where: { id: account.id },
        data: { lastSyncAt: new Date() },
      });

      results.push({ email: account.email, processed });
    } catch (err: any) {
      console.error(`[gmail-sync] Error syncing ${account.email}:`, err);

      // If token is revoked, mark account disconnected
      if (err.message?.includes('invalid_grant') || err.message?.includes('Token has been revoked')) {
        await db.gmailAccount.update({
          where: { id: account.id },
          data: { connected: false },
        });
      }

      results.push({ email: account.email, processed: 0, error: err.message });
    }
  }

  return NextResponse.json({ synced: results });
}
```

- [ ] **Step 2: Write the manual sync trigger (authenticated proxy)**

```typescript
// packages/backend/src/app/api/v1/gmail/sync/route.ts
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Call the cron endpoint internally
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const res = await fetch(`${baseUrl}/api/cron/gmail-sync`, {
    method: 'POST',
    headers: { 'x-manual-trigger': 'true' },
  });

  const data = await res.json();
  return NextResponse.json(data);
}
```

- [ ] **Step 3: Add cron schedule to vercel.json**

Read the current `packages/backend/vercel.json` and update it:

```json
{
  "framework": "nextjs",
  "installCommand": "yarn install --no-lockfile",
  "regions": ["pdx1"],
  "crons": [
    {
      "path": "/api/cron/gmail-sync",
      "schedule": "*/5 * * * *"
    }
  ]
}
```

- [ ] **Step 4: Run existing tests to verify nothing is broken**

Run: `cd packages/backend && npx vitest run`
Expected: All tests PASS

- [ ] **Step 5: Commit**

```bash
git add packages/backend/src/app/api/cron/gmail-sync/route.ts packages/backend/src/app/api/v1/gmail/sync/route.ts packages/backend/vercel.json
git commit -m "feat: add Gmail sync cron endpoint and manual trigger"
```

---

### Task 8: Send reply via Gmail API

**Files:**
- Create: `packages/backend/src/app/api/v1/gmail/send/route.ts`

- [ ] **Step 1: Write the send endpoint**

```typescript
// packages/backend/src/app/api/v1/gmail/send/route.ts
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { decryptToken, encryptToken } from '@/lib/gmail/crypto';
import { refreshAccessToken, sendMessage } from '@/lib/gmail/client';
import { buildReplyRfc2822 } from '@/lib/gmail/parse';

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

  // Get Gmail account
  const gmailAccount = await db.gmailAccount.findUnique({ where: { userId: session.userId } });
  if (!gmailAccount || !gmailAccount.connected) {
    return NextResponse.json({ error: 'Gmail not connected' }, { status: 400 });
  }

  // Refresh token if needed
  let accessToken: string;
  if (gmailAccount.expiresAt.getTime() < Date.now() + 5 * 60 * 1000) {
    const refreshToken = decryptToken(gmailAccount.refreshToken);
    const refreshed = await refreshAccessToken(
      refreshToken,
      process.env.GOOGLE_CLIENT_ID!,
      process.env.GOOGLE_CLIENT_SECRET!,
    );
    accessToken = refreshed.accessToken;
    await db.gmailAccount.update({
      where: { id: gmailAccount.id },
      data: {
        accessToken: encryptToken(refreshed.accessToken),
        expiresAt: refreshed.expiresAt,
      },
    });
  } else {
    accessToken = decryptToken(gmailAccount.accessToken);
  }

  // Get user info for From header
  const user = await db.user.findUnique({ where: { id: session.userId } });
  const metadata = feedback.metadata as any;

  // Build the reply
  const originalCc = metadata.cc || '';
  const mergedCc = cc?.length ? cc.join(', ') : originalCc;

  const subject = metadata.subject?.startsWith('Re:')
    ? metadata.subject
    : `Re: ${metadata.subject || 'No subject'}`;

  const rfc2822 = buildReplyRfc2822({
    to: metadata.from,
    cc: mergedCc || undefined,
    from: `${user?.name || gmailAccount.email} <${gmailAccount.email}>`,
    subject,
    inReplyTo: metadata.messageId || '',
    body: replyBody,
    originalBody: (feedback.responses as any).primary || '',
    originalFrom: metadata.from,
    originalDate: metadata.date || feedback.createdAt.toISOString(),
  });

  // Send via Gmail API
  const sent = await sendMessage(accessToken, rfc2822, metadata.gmailThreadId);

  // Record the outbound message
  await db.emailMessage.create({
    data: {
      gmailAccountId: gmailAccount.id,
      gmailMessageId: sent.id,
      gmailThreadId: sent.threadId,
      feedbackId: feedback.id,
      direction: 'outbound',
    },
  });

  // Add as comment on the feedback item
  await db.comment.create({
    data: {
      feedbackId: feedback.id,
      author: user?.name || gmailAccount.email,
      body: replyBody,
      visibleToSubmitter: true,
    },
  });

  return NextResponse.json({ sent: true, gmailMessageId: sent.id });
}
```

- [ ] **Step 2: Run existing tests to verify nothing is broken**

Run: `cd packages/backend && npx vitest run`
Expected: All tests PASS

- [ ] **Step 3: Commit**

```bash
git add packages/backend/src/app/api/v1/gmail/send/route.ts
git commit -m "feat: add send-reply-via-Gmail API endpoint"
```

---

### Task 9: Gmail settings page

**Files:**
- Create: `packages/backend/src/app/dashboard/settings/gmail/page.tsx`

- [ ] **Step 1: Write the settings page**

```tsx
// packages/backend/src/app/dashboard/settings/gmail/page.tsx
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { redirect } from 'next/navigation';
import { GmailSettings } from './gmail-settings';

export default async function GmailSettingsPage({ searchParams }: { searchParams: { success?: string; error?: string } }) {
  const session = await getSession();
  if (!session) redirect('/');

  const params = await searchParams;

  const gmailAccount = await db.gmailAccount.findUnique({
    where: { userId: session.userId },
    select: { email: true, connected: true, lastSyncAt: true },
  });

  return (
    <div className="max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-heading)' }}>
          Gmail Integration
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
          Connect your Gmail to see all your email in the Two Cents inbox.
        </p>
      </div>

      {params.success === 'connected' && (
        <div className="card p-4 mb-6" style={{ background: '#DCFCE7', border: '1px solid #86EFAC' }}>
          <p className="text-sm font-medium" style={{ color: '#166534' }}>
            Gmail connected successfully! Your emails will start syncing shortly.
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

      <GmailSettings
        connected={gmailAccount?.connected || false}
        email={gmailAccount?.email || null}
        lastSyncAt={gmailAccount?.lastSyncAt?.toISOString() || null}
      />
    </div>
  );
}
```

- [ ] **Step 2: Write the client component**

```tsx
// packages/backend/src/app/dashboard/settings/gmail/gmail-settings.tsx
'use client';

import { useState } from 'react';

export function GmailSettings({
  connected,
  email,
  lastSyncAt,
}: {
  connected: boolean;
  email: string | null;
  lastSyncAt: string | null;
}) {
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);

  async function handleSync() {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await fetch('/api/v1/gmail/sync', { method: 'POST' });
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
    if (!confirm('Disconnect Gmail? Your synced emails will remain in Two Cents but no new emails will sync.')) return;
    await fetch('/api/v1/gmail/disconnect', { method: 'POST' });
    window.location.reload();
  }

  if (!connected) {
    return (
      <div className="card p-8 text-center">
        <div className="text-4xl mb-4">
          <svg width="48" height="48" viewBox="0 0 48 48" style={{ margin: '0 auto' }}>
            <path d="M6 12l18 12 18-12v24H6V12z" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinejoin="round" />
            <path d="M6 12h36L24 26 6 12z" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinejoin="round" />
          </svg>
        </div>
        <h2 className="text-lg font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
          Connect your Gmail
        </h2>
        <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
          See all your email in the Two Cents inbox. Reply, assign, stage, and track — all in one place.
        </p>
        <a
          href="/api/v1/gmail/auth"
          className="inline-block px-6 py-2.5 rounded-lg text-sm font-medium no-underline"
          style={{ background: 'var(--accent)', color: '#fff' }}
        >
          Connect Gmail
        </a>
      </div>
    );
  }

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold"
            style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
          >
            {email?.[0]?.toUpperCase() || 'G'}
          </div>
          <div>
            <p className="text-sm font-medium">{email}</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {lastSyncAt
                ? `Last synced ${new Date(lastSyncAt).toLocaleString()}`
                : 'Never synced'}
            </p>
          </div>
        </div>
        <span
          className="text-[11px] font-medium px-2 py-0.5 rounded-full"
          style={{ background: '#DCFCE7', color: '#166534' }}
        >
          Connected
        </span>
      </div>

      <div className="flex gap-3">
        <button
          onClick={handleSync}
          disabled={syncing}
          className="px-4 py-2 rounded-lg text-sm font-medium transition-opacity"
          style={{ background: 'var(--accent)', color: '#fff', opacity: syncing ? 0.6 : 1 }}
        >
          {syncing ? 'Syncing...' : 'Sync now'}
        </button>
        <button
          onClick={handleDisconnect}
          className="px-4 py-2 rounded-lg text-sm font-medium"
          style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}
        >
          Disconnect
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
```

- [ ] **Step 3: Write the disconnect endpoint**

```typescript
// packages/backend/src/app/api/v1/gmail/disconnect/route.ts
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await db.gmailAccount.updateMany({
    where: { userId: session.userId },
    data: { connected: false },
  });

  return NextResponse.json({ disconnected: true });
}
```

- [ ] **Step 4: Run existing tests to verify nothing is broken**

Run: `cd packages/backend && npx vitest run`
Expected: All tests PASS

- [ ] **Step 5: Commit**

```bash
git add packages/backend/src/app/dashboard/settings/gmail/ packages/backend/src/app/api/v1/gmail/disconnect/route.ts
git commit -m "feat: add Gmail settings page with connect/disconnect/sync UI"
```

---

### Task 10: Inbox UI — email filter + email type rendering

**Files:**
- Modify: `packages/backend/src/app/dashboard/inbox-content.tsx`
- Modify: `packages/backend/src/app/dashboard/page.tsx`

- [ ] **Step 1: Add 'email' to the filter type in inbox-content.tsx**

In `packages/backend/src/app/dashboard/inbox-content.tsx`, find the `filterType` state declaration (line 97):

```typescript
// Old:
const [filterType, setFilterType] = useState<'all' | 'feedback' | 'support' | 'fanmail' | 'alert' | 'portal'>('all');

// New:
const [filterType, setFilterType] = useState<'all' | 'feedback' | 'support' | 'fanmail' | 'email' | 'alert' | 'portal'>('all');
```

- [ ] **Step 2: Add 'email' to the filter chip buttons**

Find the filter buttons array (line 837 area). Change from:

```tsx
{([['all', 'All'], ['feedback', 'Feedback'], ['support', 'Support'], ['fanmail', 'Fan Mail'], ['alert', 'Alerts'], ['portal', 'Portal']] as const).map(([key, label]) => (
```

To:

```tsx
{([['all', 'All'], ['feedback', 'Feedback'], ['support', 'Support'], ['fanmail', 'Fan Mail'], ['email', 'Email'], ['alert', 'Alerts'], ['portal', 'Portal']] as const).map(([key, label]) => (
```

- [ ] **Step 3: Add email type rendering in list items**

Find where type labels are rendered (around line 570). Add email handling. Find:

```tsx
{item.type === 'fanmail' ? 'Fan Mail' : item.type === 'support' ? 'Support' : 'Feedback'}
```

Replace with:

```tsx
{item.type === 'email' ? 'Email' : item.type === 'fanmail' ? 'Fan Mail' : item.type === 'support' ? 'Support' : 'Feedback'}
```

Find the type color assignment (around line 553):

```tsx
const typeColor = item.type === 'support' ? '#6B8FBF' : item.type === 'fanmail' ? '#B07BAC' : 'var(--accent)';
```

Replace with:

```tsx
const typeColor = item.type === 'email' ? '#4A90D9' : item.type === 'support' ? '#6B8FBF' : item.type === 'fanmail' ? '#B07BAC' : 'var(--accent)';
```

Also find the badge background colors (around line 569):

```tsx
style={{ background: item.type === 'support' ? '#F0F4F9' : item.type === 'fanmail' ? '#F5F0FA' : '#F3F4F6', color: item.type === 'support' ? '#6B8FBF' : item.type === 'fanmail' ? '#B07BAC' : '#6B7280' }}
```

Replace with:

```tsx
style={{ background: item.type === 'email' ? '#EBF3FB' : item.type === 'support' ? '#F0F4F9' : item.type === 'fanmail' ? '#F5F0FA' : '#F3F4F6', color: item.type === 'email' ? '#4A90D9' : item.type === 'support' ? '#6B8FBF' : item.type === 'fanmail' ? '#B07BAC' : '#6B7280' }}
```

- [ ] **Step 4: Show email subject as title and sender as subtitle**

Find where the item title/preview is rendered in the list. For email type items, display `metadata.subject` as the heading and `metadata.from` as the subtitle instead of `responses.primary`. This requires checking `item.type === 'email'` and reading from `metadata` (which is already in the serialized item from page.tsx — we'll handle that in the next step).

For the detail pane header area (around line 1235), update:

```tsx
{selected.type === 'alert' ? 'Cost Alert' : selected.type === 'fanmail' ? 'Fan Mail' : selected.type === 'support' ? 'Support request' : 'Feedback'}
```

To:

```tsx
{selected.type === 'email' ? 'Email' : selected.type === 'alert' ? 'Cost Alert' : selected.type === 'fanmail' ? 'Fan Mail' : selected.type === 'support' ? 'Support request' : 'Feedback'}
```

- [ ] **Step 5: Add email reply button to detail pane**

In the detail pane's action area, when `selected.type === 'email'`, change the comment submit to call `/api/v1/gmail/send` instead of the regular comment POST. Find the comment submit handler (around line 220) and wrap it:

```typescript
if (selected.type === 'email') {
  const res = await fetch('/api/v1/gmail/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ feedbackId: selected.id, body: comment }),
  });
  if (!res.ok) throw new Error('Failed to send email reply');
} else {
  // existing comment POST logic
}
```

- [ ] **Step 6: Include email items in the page.tsx inbox query**

In `packages/backend/src/app/dashboard/page.tsx`, the `InboxTab` function already includes all feedback types in its query (no type filter on the main inbox query at line 326). Email-type items will automatically appear. No change needed to the query.

However, ensure the `metadata` field is serialized for the frontend. In the `InboxTab` serialization (around line 370), the `metadata` field is not currently included in the serialized output. Add it to the `InboxItem` interface and serialization.

In `inbox-content.tsx`, add to the `InboxItem` interface:

```typescript
metadata?: any;
```

In `page.tsx` `InboxTab` serialization (around line 370), add after `createdAt`:

```typescript
metadata: fb.metadata || null,
```

Do the same for the `FeedbackSupportTab` serialization.

- [ ] **Step 7: Run existing tests to verify nothing is broken**

Run: `cd packages/backend && npx vitest run`
Expected: All tests PASS

- [ ] **Step 8: Commit**

```bash
git add packages/backend/src/app/dashboard/inbox-content.tsx packages/backend/src/app/dashboard/page.tsx
git commit -m "feat: add email type to inbox UI with filter, rendering, and Gmail reply"
```

---

### Task 11: Update .env.example and add sidebar settings link

**Files:**
- Modify: `packages/backend/.env.example`
- Modify: `packages/backend/src/app/dashboard/sidebar.tsx` (if settings link needed)

- [ ] **Step 1: Update .env.example**

Add the Gmail-related env vars:

```
# Optional - Gmail integration (bidirectional email sync)
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
GMAIL_TOKEN_SECRET=""
```

- [ ] **Step 2: Add settings link to sidebar or header if not already present**

Check if there's already a settings link in the sidebar. If not, add a link to `/dashboard/settings/gmail` in the settings section. Read the sidebar component first to determine the right location.

- [ ] **Step 3: Run the full test suite**

Run: `cd packages/backend && npx vitest run`
Expected: All tests PASS

- [ ] **Step 4: Commit**

```bash
git add packages/backend/.env.example packages/backend/src/app/dashboard/sidebar.tsx
git commit -m "feat: add Gmail env vars to .env.example and settings link"
```

---

### Task 12: Database migration + deploy

**Files:**
- No new files — uses existing Prisma migration workflow

- [ ] **Step 1: Generate and apply the Prisma migration**

Run: `cd packages/backend && npx prisma migrate dev --name add-gmail-integration`
Expected: Migration created and applied successfully

- [ ] **Step 2: Run the full test suite one final time**

Run: `cd packages/backend && npx vitest run`
Expected: All tests PASS

- [ ] **Step 3: Commit the migration**

```bash
git add packages/backend/prisma/migrations/
git commit -m "feat: add Prisma migration for Gmail integration tables"
```

- [ ] **Step 4: Push to trigger deploy**

```bash
git push origin master
```

- [ ] **Step 5: Set Vercel env vars**

After creating the GCP OAuth credentials (manual step), set in Vercel:
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GMAIL_TOKEN_SECRET` (generate with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)

- [ ] **Step 6: Run Prisma migration on production**

The migration will run automatically via the Vercel build if using `prisma migrate deploy` in the build script. If not, run manually:

```bash
cd packages/backend && DATABASE_URL=<production-url> npx prisma migrate deploy
```
