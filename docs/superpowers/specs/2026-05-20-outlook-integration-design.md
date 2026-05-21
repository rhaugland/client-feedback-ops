# Microsoft Outlook (365) Email Integration

## Goal

Add Microsoft 365 / Outlook email as a second email provider in Two Cents, alongside the existing Gmail integration. Users can connect one Gmail account and one Outlook account simultaneously. Emails from both providers flow into the same inbox, and replies route through the originating provider.

## Architecture

Separate provider model — a new `OutlookAccount` Prisma model and `lib/outlook/` library mirror the existing `GmailAccount` / `lib/gmail/` pattern. No changes to existing Gmail code. The unified Email settings page shows both providers. The cron sync handler loops through both account types.

## Decisions

- **Work/school accounts only** — uses Microsoft's `organizations` tenant endpoint (no personal Outlook.com/Hotmail)
- **Max one per provider** — one Gmail + one Outlook per user
- **Reply through originating provider** — replies go out through whichever provider the email came in on
- **Separate DB model** — `OutlookAccount` alongside `GmailAccount`, no abstraction layer
- **Shared encryption key** — reuses `GMAIL_TOKEN_SECRET` for encrypting Outlook tokens

---

## 1. Database Schema

### New Model: `OutlookAccount`

```prisma
model OutlookAccount {
  id           String         @id @default(cuid())
  userId       String         @unique
  email        String
  accessToken  String         // encrypted with AES-256-GCM
  refreshToken String         // encrypted
  expiresAt    DateTime
  lastSyncAt   DateTime?
  connected    Boolean        @default(true)
  createdAt    DateTime       @default(now())
  user         User           @relation(fields: [userId], references: [id])
  messages     EmailMessage[]
}
```

### Modified Model: `EmailMessage`

Current state: `gmailAccountId` is required, `gmailMessageId` is unique.

Changes:
- Make `gmailAccountId` nullable
- Add `outlookAccountId` (nullable, foreign key to `OutlookAccount`)
- Add `outlookMessageId` (nullable, unique) for dedup
- Exactly one of `gmailAccountId` or `outlookAccountId` is set per message

```prisma
model EmailMessage {
  id                String          @id @default(cuid())
  gmailAccountId    String?
  gmailMessageId    String?         @unique
  gmailThreadId     String?
  outlookAccountId  String?
  outlookMessageId  String?         @unique
  outlookThreadId   String?         // conversationId from Graph API
  feedbackId        String
  direction         String          // "inbound" | "outbound"
  createdAt         DateTime        @default(now())
  gmailAccount      GmailAccount?   @relation(fields: [gmailAccountId], references: [id])
  outlookAccount    OutlookAccount? @relation(fields: [outlookAccountId], references: [id])
  feedback          Feedback        @relation(fields: [feedbackId], references: [id])

  @@index([gmailThreadId])
  @@index([outlookThreadId])
  @@index([feedbackId])
}
```

---

## 2. Outlook Library (`lib/outlook/`)

### `crypto.ts`

Reuses the same `encryptToken` / `decryptToken` functions from `lib/gmail/crypto.ts`. Import directly rather than duplicating.

### `client.ts`

Microsoft Graph API wrapper. Base URL: `https://graph.microsoft.com/v1.0`.

Functions:
- `refreshAccessToken(refreshToken, clientId, clientSecret)` — POST to `https://login.microsoftonline.com/organizations/oauth2/v2.0/token`
- `fetchMessages(accessToken, { sinceDate, top })` — GET `/me/mailFolders/inbox/messages?$filter=receivedDateTime ge {sinceDate}&$top={top}&$orderby=receivedDateTime desc`
- `fetchMessage(accessToken, messageId)` — GET `/me/messages/{id}`
- `sendReply(accessToken, messageId, body, cc?)` — POST `/me/messages/{id}/reply` with `{ comment: body }`
- `markAsRead(accessToken, messageId)` — PATCH `/me/messages/{id}` with `{ isRead: true }`
- `archiveMessage(accessToken, messageId)` — POST `/me/messages/{id}/move` with `{ destinationId: 'archive' }`

### `parse.ts`

Parses Graph API message JSON into the same `ParsedEmail` interface used by Gmail. Graph messages have a simpler structure than Gmail:
- `from.emailAddress.address` / `.name`
- `toRecipients[].emailAddress.address`
- `ccRecipients[].emailAddress.address`
- `subject`
- `receivedDateTime`
- `body.content` (HTML) — strip HTML using the same `stripHtml` function
- `hasAttachments` + `/messages/{id}/attachments` for attachment list
- `isRead` — inverse of Gmail's UNREAD label
- `conversationId` — equivalent of Gmail's threadId
- `internetMessageId` — equivalent of Gmail's Message-ID header

### `sync.ts`

Functions:
- `processNewMessages(account, messages, accessToken)` — same logic as Gmail sync:
  - Skip duplicates via `outlookMessageId` unique check
  - New `conversationId` → create Feedback with `type: 'email'`, store email metadata
  - Existing `conversationId` → add Comment to existing Feedback
  - Store provider info in metadata: `{ provider: 'outlook', outlookMessageId, conversationId, ... }`
- `syncStateToOutlook(account, accessToken)` — push state changes back:
  - Items read in Two Cents → mark as read in Outlook
  - Items dismissed/archived in Two Cents → move to archive in Outlook

---

## 3. OAuth Flow & API Routes

### Azure App Registration (prerequisite)

Register an app in Azure Portal:
- Redirect URI: `{NEXT_PUBLIC_APP_URL}/api/v1/outlook/callback`
- API permissions: `Mail.Read`, `Mail.Send`, `Mail.ReadWrite`, `User.Read`, `offline_access`
- Supported account types: "Accounts in any organizational directory" (multi-tenant work/school)

### New Routes: `api/v1/outlook/`

**`auth/route.ts`** — OAuth initiation
- Generate CSRF state token, store in httpOnly cookie `outlook_oauth_state` (10 min expiry)
- Redirect to: `https://login.microsoftonline.com/organizations/oauth2/v2.0/authorize`
- Query params: `client_id`, `response_type=code`, `redirect_uri`, `scope=Mail.Read Mail.Send Mail.ReadWrite User.Read offline_access`, `state`

**`callback/route.ts`** — OAuth callback
- Verify CSRF state token from cookie
- Exchange code for tokens: POST to `https://login.microsoftonline.com/organizations/oauth2/v2.0/token`
- Fetch user email: GET `https://graph.microsoft.com/v1.0/me` → `mail` or `userPrincipalName`
- Upsert `OutlookAccount` with encrypted tokens and expiry
- Redirect to `/dashboard/settings/gmail?outlook=success` (or `?outlook=error`)

**`disconnect/route.ts`** — POST, sets `outlookAccount.connected = false`

**`sync/route.ts`** — POST, manual sync trigger (calls cron endpoint with `x-manual-trigger`)

**`send/route.ts`** — POST with `{ feedbackId, body, cc? }`
- Validate feedback is type `email`
- Look up the `EmailMessage` for this feedback to find the `outlookMessageId`
- Refresh token if needed
- Send reply via Graph API
- Record outbound `EmailMessage`
- Create Comment record

### Environment Variables

New:
- `MICROSOFT_CLIENT_ID` — Azure App Registration client ID
- `MICROSOFT_CLIENT_SECRET` — Azure App Registration client secret

Add to `turbo.json` env array for build passthrough.

---

## 4. Cron Sync Update

The existing `api/cron/gmail-sync/route.ts` adds a second loop after Gmail:

```
1. Loop through connected GmailAccounts (existing, unchanged)
2. Loop through connected OutlookAccounts (new):
   a. Refresh access token if within 5 min of expiry
   b. Fetch inbox messages since lastSyncAt (or last 7 days on first sync)
   c. Call processNewMessages() to import/comment
   d. Call syncStateToOutlook() to push state changes
   e. Update lastSyncAt
   f. Handle errors (mark disconnected if token revoked / invalid_grant)
```

Results array includes both Gmail and Outlook sync results.

---

## 5. Unified Email Settings UI

The existing page at `/dashboard/settings/gmail` becomes the unified hub.

### `page.tsx` (server component)

Fetches both `GmailAccount` and `OutlookAccount` for the current user. Passes both to the client component. Handles success/error query params for both providers (`?gmail=success`, `?outlook=success`, etc.).

### `gmail-settings.tsx` → rename to `email-settings.tsx`

Two provider cards stacked vertically:

**Gmail card:**
- Gmail icon (colored Google icon or simple envelope)
- "Gmail" heading
- Connected state: email address, green "Connected" badge, last sync time, "Sync now" button, red "Disconnect" button
- Disconnected state: "Connect Gmail" button → `/api/v1/gmail/auth`

**Outlook card:**
- Outlook icon (blue Outlook icon)
- "Microsoft 365" heading
- Connected state: email address, green "Connected" badge, last sync time, "Sync now" button, red "Disconnect" button
- Disconnected state: "Connect Outlook" button → `/api/v1/outlook/auth`

Both cards follow the same visual pattern. The existing Gmail card styles are reused.

---

## 6. Inbox Reply Routing

Currently `inbox-content.tsx` always calls `/api/v1/gmail/send` for email replies. Change:

- When replying to a type `email` item, check metadata for `provider` field
- If `provider === 'outlook'` → call `/api/v1/outlook/send`
- If `provider === 'gmail'` or no provider field (legacy Gmail items) → call `/api/v1/gmail/send`
- Gmail sync should also set `provider: 'gmail'` in metadata going forward for consistency

No other inbox changes needed. Emails from both providers display identically (blue "Email" badge).

---

## 7. What Does NOT Change

- `GmailAccount` model — untouched
- `lib/gmail/` files — untouched
- Gmail API routes — untouched
- Sidebar — already says "Email"
- Inbox display — emails show as type `email` regardless of provider
- Filter chips — no new filters
- Notification dropdowns — no changes
- Dark mode toggle, motto, header — no changes
