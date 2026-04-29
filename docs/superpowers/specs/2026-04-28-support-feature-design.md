# Two Cents — Support Feature Design

**Date:** 2026-04-28
**Status:** Approved

## Overview

Add a "Support" mode to the Two Cents widget alongside the existing "Feedback" mode. Users choose between feedback (emoji sentiment) or support (category-based request). Support requests flow into the backend where the team can reply directly to users via email, with a branded web page for back-and-forth conversation.

## Widget Changes

### Mode Selector

When the user clicks the Two Cents trigger button, the panel opens with a mode selector instead of going straight to the sentiment picker:

- **Feedback** — existing emoji sentiment flow (unchanged)
- **Support** — new category-based support flow

### Support Category Picker

Six category cards displayed in a 2x3 or 3x2 grid:

| Category | Emoji | Sentence Starter |
|----------|-------|-------------------|
| Who      | 🤷    | "Who can help me with..." |
| What     | 🧐    | "What is..." |
| Where    | 🔍    | "Where do I find..." |
| When     | ⏰    | "When will..." |
| Why      | 🤔    | "Why does..." |
| How      | 🛠️    | "How do I..." |

### Support Submission Flow

1. User selects a category card
2. Text field appears pre-filled with the sentence starter
3. User completes their question/request
4. Submit button sends the request
5. Post-submit: email collection prompt (same as feedback flow)
6. If email provided, a `replyToken` is generated for the reply page

### Widget File Changes

- `panel.ts` — add mode selector screen before sentiment/support picker
- New file `support.ts` — renders category grid, sentence-starter textarea, handles selection
- `api.ts` — extend `submitFeedback` to accept `type` and `supportCategory` fields
- `index.ts` — no changes needed (panel orchestrates the new flow)

## Schema Changes

### Feedback Model

Add two fields:

```prisma
model Feedback {
  // ... existing fields ...
  type              String    @default("feedback")  // "feedback" | "support"
  supportCategory   String?                          // "who" | "what" | "where" | "when" | "why" | "how"
  replyToken        String?   @unique                // UUID for public reply page access
}
```

### Comment Model

Add one field:

```prisma
model Comment {
  // ... existing fields ...
  visibleToSubmitter  Boolean  @default(false)  // true = shown on public reply page
}
```

### Migration Notes

- Both new Feedback fields are nullable/have defaults — no data migration needed
- `replyToken` gets a unique index for fast lookup
- `visibleToSubmitter` defaults to false — existing comments remain internal-only

## API Changes

### Existing Endpoints (Modified)

#### `POST /api/v1/feedback`

Accept two new optional fields in the request body:

```typescript
{
  // ... existing fields ...
  type?: "feedback" | "support";       // defaults to "feedback"
  supportCategory?: "who" | "what" | "where" | "when" | "why" | "how";
}
```

When `type` is `"support"` and the submitter provides an email, generate a `replyToken` (UUID v4) and store it on the feedback record.

Validation: if `type` is `"support"`, `supportCategory` is required.

AI categorization/tagging still runs on support requests (useful for trends). Deduplication is skipped for support requests (each is a unique conversation).

#### `PATCH /api/v1/feedback/[id]`

New action — team reply visible to submitter:

```typescript
{
  reply: {
    author: string;
    body: string;
  }
}
```

This creates a `Comment` with `visibleToSubmitter: true` and triggers an email to the submitter with a link to the reply page (`/support/reply/[replyToken]`).

### New Endpoints

#### `GET /api/v1/support/[token]`

Public endpoint (no auth required). Returns the support thread for the reply page:

```typescript
// Response
{
  category: "how",
  categoryEmoji: "🛠️",
  originalMessage: "How do I reset my password?",
  createdAt: "2026-04-28T...",
  thread: [
    { author: "Support Team", body: "...", createdAt: "...", isTeam: true },
    { author: "User", body: "...", createdAt: "...", isTeam: false },
  ]
}
```

Rate limited: 30 requests/min per IP.

#### `POST /api/v1/support/[token]/reply`

Public endpoint (no auth required). Adds a user reply to the thread:

```typescript
// Request
{ body: string }

// Response
{ ok: true }
```

Creates a `Comment` with `visibleToSubmitter: true`, `author` set to the submitter's name/email.

Sends notification email to the project team (same pattern as comment notifications today).

Rate limited: 5 requests/min per IP.

## Dashboard Changes

### Support Tab

Add a "Support" tab to the dashboard navigation alongside the existing feedback view.

#### Support List View

- Filtered to `type = "support"` only
- Each row shows:
  - Category emoji + sentence starter text
  - Submitter email (if provided)
  - Status pill (same statuses as feedback: None / Waiting / In Dev / Shipped / Delete)
  - Reply count (visible comments)
  - Time since submission
- Sorted by newest first (support is time-sensitive, unlike feedback which sorts by votes)

#### Support Detail View

Clicking a support item expands it (same pattern as feedback detail) showing:

- Category emoji + full original message
- Submitter email
- Metadata (URL, viewport, etc.)
- Conversation thread (all `visibleToSubmitter` comments)
- Internal comments section (comments with `visibleToSubmitter: false`)
- "Reply to user" button — opens a text field, sends visible reply + email
- Status controls (same as feedback)

### Existing Feedback View

- Filtered to `type = "feedback"` only (or defaults to feedback when type is null for backward compatibility)
- No other changes

### Dashboard File Changes

- `page.tsx` — add tab navigation (Feedback | Support), pass type filter to queries
- `feedback-list.tsx` — accept `type` prop, conditionally render support-specific columns (category emoji, reply count) vs feedback columns (sentiment, votes)
- New file `support-reply.tsx` — client component for the "Reply to user" action (textarea + send button)

## Public Reply Page

### Route: `/support/reply/[token]`

A branded, public page (no login required) for users to view and continue their support conversation.

#### Layout

- Two Cents branding (logo, colors from CSS variables)
- Header: category emoji + "Support Request"
- Original message displayed prominently
- Conversation thread below (alternating team/user messages with timestamps)
- Text area + "Send Reply" button at the bottom
- Rate limited on submission

#### Security

- Access controlled by unique `replyToken` in URL (UUID v4 — unguessable)
- No authentication required
- Rate limited: 5 replies/min per IP
- Input sanitized (XSS prevention)
- Token validated on every request — returns 404 for invalid tokens

#### File

- New page: `src/app/support/reply/[token]/page.tsx` — server component that fetches thread
- New client component: `src/app/support/reply/[token]/reply-form.tsx` — handles reply submission

## Email Templates

### Team Reply Notification (to user)

Subject: "Reply to your support request"

Body:
- Two Cents branding
- Shows team member's reply text
- "View & Reply" button linking to `/support/reply/[token]`
- Original request quoted below for context

### User Reply Notification (to team)

Subject: "New reply on support request: [category] — [truncated message]"

Body:
- User's reply text
- Link to dashboard support detail view
- Full thread for context

## Backward Compatibility

- Existing feedback records have no `type` field — queries treat `null` as `"feedback"`
- Existing comments have no `visibleToSubmitter` field — default `false` preserves current behavior
- Widget API is additive — existing integrations that don't send `type` continue to work as feedback
- Dashboard defaults to feedback tab

## Out of Scope

- Inbound email parsing (user replies via email) — future enhancement
- Support request assignment/routing rules
- SLA timers or auto-responses
- Knowledge base / canned responses
- File attachments on support replies
