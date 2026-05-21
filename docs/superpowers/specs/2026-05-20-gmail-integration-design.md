# Gmail Integration for Two Cents

**Date:** 2026-05-20
**Status:** Draft
**Author:** Ryan Haugland + Claude

## Overview

Integrate Gmail into Two Cents so it becomes a single workspace for all inbound communication. Emails sync bidirectionally with Gmail — messages appear in the Two Cents inbox, replies send through the user's real Gmail account, and read/archive state stays in sync.

## Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Which emails to sync | All inbox messages | Simpler than label/filter-based sync. Volume is manageable for a consultant. |
| Reply mechanism | Gmail API for email, Resend for widget/support | Each channel replies through its native transport. Recipients see real email address. |
| Email data model | New `email` type on Feedback | Emails are their own thing. Reuses existing inbox UI, comments, stages, assignment. |
| Sync direction | Full bidirectional | Read/archive state syncs both ways. True "one workspace." |
| User scope | Single user (Ryan) for v1 | Google OAuth test mode, no app verification needed. Multi-tenant later if demand. |
| Sync frequency | 5-minute cron + manual "Sync now" button | Simple, low API quota usage. Manual button covers latency gaps. |
| Architecture | Vercel cron + existing Next.js app | No new services. Single deployment. Cron is one line in vercel.json. |

## Data Model

### New table: `GmailAccount`

| Column | Type | Notes |
|--------|------|-------|
| `id` | String (cuid) | Primary key |
| `userId` | String | FK to User |
| `email` | String | Gmail address |
| `accessToken` | String | AES-256-GCM encrypted |
| `refreshToken` | String | AES-256-GCM encrypted |
| `expiresAt` | DateTime | Token expiry |
| `historyId` | String? | Gmail sync cursor |
| `lastSyncAt` | DateTime? | Last successful poll |
| `connected` | Boolean | False if token revoked |
| `createdAt` | DateTime | |

Unique constraint on `userId` (one Gmail account per user for v1).

### New table: `EmailMessage`

| Column | Type | Notes |
|--------|------|-------|
| `id` | String (cuid) | Primary key |
| `gmailAccountId` | String | FK to GmailAccount |
| `gmailMessageId` | String | Gmail's message ID |
| `gmailThreadId` | String | Gmail's thread ID |
| `feedbackId` | String | FK to Feedback |
| `direction` | String | `'inbound'` or `'outbound'` |
| `createdAt` | DateTime | |

Unique constraint on `gmailMessageId` (prevents re-importing).
Index on `gmailThreadId` (thread lookup on sync).

### Changes to Feedback

- `type` field gains value `'email'` (alongside `'feedback'`, `'support'`, `'fanmail'`)
- `metadata` JSON stores email-specific fields:
  - `from` — sender address
  - `to` — recipient address(es)
  - `cc` — cc addresses
  - `subject` — email subject line
  - `gmailThreadId` — for cross-reference
- Email threads map 1:1 to Feedback items
- Each message in a thread becomes a Comment on the Feedback item
- `replyToken` stays null for email type

## OAuth & Token Management

### Flow

1. `/dashboard/settings/gmail` has "Connect Gmail" button
2. Button hits `GET /api/v1/gmail/auth`
3. Redirects to Google OAuth consent with scopes:
   - `gmail.readonly` — read messages
   - `gmail.send` — send replies
   - `gmail.modify` — mark read, archive
4. Google redirects to `GET /api/v1/gmail/callback` with auth code
5. Callback exchanges code for tokens, encrypts and stores in `GmailAccount`
6. Redirects to settings page showing connected status

### Token refresh

- Before every Gmail API call, check `expiresAt`
- If expired or within 5 minutes of expiry, refresh using refresh token
- Update `GmailAccount` with new access token + expiry
- If refresh fails (revoked), set `connected: false`, show reconnect prompt in UI

### Google Cloud setup (one-time, manual)

1. Create GCP project, enable Gmail API
2. Create OAuth consent screen (External, test mode)
3. Add Ryan's Google account as test user
4. Create OAuth 2.0 Client ID (Web application)
5. Set redirect URI: `https://two-cents-xi.vercel.app/api/v1/gmail/callback`
6. Copy client ID + secret to Vercel env vars

### Security

- Tokens encrypted with AES-256-GCM using `GMAIL_TOKEN_SECRET` env var
- Decrypted in-memory only when making API calls
- OAuth state parameter with CSRF protection (random string in HTTP-only cookie, verified on callback)
- Cookie cleared after callback completes

## Sync Engine

### Cron endpoint: `POST /api/cron/gmail-sync`

Protected by `CRON_SECRET` header (Vercel auto-injects). Also callable via authenticated proxy route for "Sync now" button.

### Inbound sync flow (every 5 minutes)

1. Fetch all `GmailAccount` records where `connected: true`
2. Refresh token if needed
3. Call `gmail.users.messages.list` with `q=in:inbox after:{lastSyncAt as epoch}`
4. For each new message ID:
   - Skip if `EmailMessage` exists with that `gmailMessageId` (idempotent)
   - Fetch full message via `gmail.users.messages.get` (format: `full`)
   - Parse headers: `From`, `To`, `Cc`, `Subject`, `Date`, `Message-ID`, `In-Reply-To`
   - Extract body: prefer `text/plain`, fall back to `text/html` stripped to plain text
   - Look up `gmailThreadId` in EmailMessage table:
     - **Existing thread** — Add Comment to linked Feedback item
     - **New thread** — Create Feedback (`type: 'email'`), subject as `category`, sender in metadata, body as `responses.primary`. Create EmailMessage bridge record.
5. Update `GmailAccount.historyId` and `lastSyncAt`

### State sync (same cron run, after message pull)

**Two Cents to Gmail:**
- Feedback items with `type: 'email'` where `readAt` was set after `lastSyncAt`: remove `UNREAD` label in Gmail
- Feedback items with `type: 'email'` where `status` changed to `'delete'` after `lastSyncAt`: remove `INBOX` label in Gmail (archives)

**Gmail to Two Cents:**
- For recent email Feedback items still unread in Two Cents, batch-fetch Gmail status
- If Gmail shows read: set `readAt` in Two Cents
- If Gmail shows archived (no `INBOX` label): set `status: 'delete'` in Two Cents

### Initial import (first sync)

- No `lastSyncAt` exists, so pull most recent 100 messages (paginated)
- Keeps first sync fast — not importing years of email
- Older backfill available via one-time CLI script if needed

### Rate limits

- Gmail API: 250 units/sec per user. `messages.list` = 5 units, `messages.get` = 5 units
- At 5-minute intervals pulling ~20 emails, nowhere near limits
- Use batch API for `messages.get` where possible

## Sending Replies

### Endpoint: `POST /api/v1/gmail/send`

Authenticated via session cookie.

### Request

```json
{
  "feedbackId": "cuid",
  "body": "Reply text",
  "cc": ["optional@cc.com"]
}
```

### Send flow

1. Look up Feedback item + EmailMessage records
2. Get GmailAccount for current user, refresh token if needed
3. Build RFC 2822 email:
   - `To`: original sender (from Feedback metadata `from`)
   - `Cc`: passed-in addresses + original cc if group thread
   - `Subject`: `Re: {original subject}`
   - `In-Reply-To` + `References`: original `Message-ID` (preserves threading)
   - Body: plain text with quoted original below `---` separator
4. Base64url-encode raw message
5. Send via `gmail.users.messages.send` with `threadId` set to `gmailThreadId`
6. Create EmailMessage record with `direction: 'outbound'`
7. Create Comment on Feedback with `author: user name`, reply body, `visibleToSubmitter: true`
8. Log activity

### Routing logic

- `feedback.type === 'email'` — send via Gmail API
- All other types — existing Resend flow (unchanged)

## UI Changes

### Inbox

- New "Email" filter chip alongside Feedback, Support, Fan Mail, Alerts, Portal
- Email items display: sender name/address, subject as title, body preview
- Unread/read styling matches existing items
- Clicking opens detail pane with full thread (each message as Comment, alternating styling)

### Reply composer (detail pane)

- For email-type items, comment input becomes reply composer
- "Reply" button sends via Gmail API
- Cc field visible if original had cc, collapsible by default
- Reply appears as Comment immediately after send succeeds

### Toolbar actions on email items

- Stage workflow (Pondering/Working/Completed) — same as existing
- Assign — same as existing
- Dismiss — archives in Gmail + soft-deletes in Two Cents
- Mark read/unread — syncs to Gmail

### Gmail settings page (`/dashboard/settings/gmail`)

- Connected: shows email address, last sync time, "Disconnect" button, "Sync now" button
- Disconnected: "Connect Gmail" button
- Sync status: "Last synced 2 minutes ago" or "Syncing..."

### Sidebar

- No new items. Email count included in existing Inbox badge.

## Not in V1

- Compose new email (reply-only for now — compose in Gmail, it syncs back)
- Attachment handling (show `[Attachment: filename]` placeholder in body)
- Rich text editor for replies (plain text only)
- Email signature management
- Label/folder management from Two Cents
- Multi-tenant Gmail (single user only)

## Environment Variables

| Variable | Purpose |
|----------|---------|
| `GOOGLE_CLIENT_ID` | OAuth client ID from GCP |
| `GOOGLE_CLIENT_SECRET` | OAuth client secret from GCP |
| `GMAIL_TOKEN_SECRET` | AES-256-GCM encryption key for stored tokens |
| `CRON_SECRET` | Protects cron endpoint (Vercel auto-injects) |

## vercel.json

```json
{
  "crons": [
    {
      "path": "/api/cron/gmail-sync",
      "schedule": "*/5 * * * *"
    }
  ]
}
```

Requires Vercel Pro plan for 5-minute cron intervals.

## Error Handling

| Scenario | Behavior |
|----------|----------|
| Token refresh fails (revoked) | Set `connected: false`, show reconnect banner in dashboard |
| Gmail API rate limit (429) | Back off, retry next cron cycle |
| Single message fetch fails | Skip, log error, continue. Retry next cycle. |
| Cron times out mid-sync | `lastSyncAt` only updates on success, next run resumes |
| Duplicate message (cron + "Sync now" race) | `gmailMessageId` unique constraint + skip-if-exists |
| Send fails | Return error to UI, user retries. No Comment created until send succeeds. |

## New Files (estimated)

| File | Purpose |
|------|---------|
| `prisma/schema.prisma` | Add GmailAccount + EmailMessage models |
| `src/lib/gmail/client.ts` | Gmail API wrapper (auth, fetch, send) |
| `src/lib/gmail/crypto.ts` | Token encryption/decryption |
| `src/lib/gmail/sync.ts` | Sync logic (pull messages, state sync) |
| `src/lib/gmail/parse.ts` | Email header/body parsing |
| `src/app/api/v1/gmail/auth/route.ts` | OAuth redirect |
| `src/app/api/v1/gmail/callback/route.ts` | OAuth callback |
| `src/app/api/v1/gmail/send/route.ts` | Send reply via Gmail |
| `src/app/api/cron/gmail-sync/route.ts` | Cron endpoint |
| `src/app/dashboard/settings/gmail/page.tsx` | Gmail settings UI |
| `vercel.json` | Cron schedule |
