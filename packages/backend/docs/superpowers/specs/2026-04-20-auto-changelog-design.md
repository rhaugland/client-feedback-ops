# Auto-Changelog: Closed-Loop Feedback

## Goal

When a team member marks feedback as "shipped", Two Cents automatically generates a changelog entry via AI, emails the end user who submitted the feedback ("your feedback led to a change!"), and publishes the entry to a public changelog page. The widget links to the changelog so end users can see what's been shipped.

## Architecture

Three new subsystems, all building on existing infrastructure:

1. **End-user identity capture** — widget collects email (optional prompt or host-app identify API)
2. **Shipped status + AI changelog generation** — new status triggers AI summary + ChangelogEntry creation
3. **Public changelog page + email notifications** — user-facing page and one-time "we shipped it" emails

Tech stack: Same as existing — Next.js, Prisma, Anthropic Claude Haiku, Resend, Vite widget.

---

## Data Model

### New model: `ChangelogEntry`

```prisma
model ChangelogEntry {
  id          String   @id @default(cuid())
  projectId   String
  title       String   // AI-generated, max ~8 words
  body        String   // AI-generated, 2-3 sentences
  feedbackIds Json     @default("[]") // array of feedback IDs that drove this entry
  createdAt   DateTime @default(now())
  project     Project  @relation(fields: [projectId], references: [id])

  @@index([projectId, createdAt])
}
```

Add `changelog ChangelogEntry[]` relation to the `Project` model.

### Changes to `Feedback`

- Add `submitterEmail String?` — end user's email (from widget prompt or identify API)
- Add `submitterName String?` — end user's name (from identify API)
- Add `"shipped"` as a valid status value alongside `"in_dev"`, `"waiting"`, `"delete"`

### No changes to `Subscription`

Existing subscriptions are for dashboard team members. End-user notifications use `submitterEmail` directly off Feedback. Different relationship, different logic.

---

## Widget Changes

### 1. Identify API

The widget `init()` config accepts an optional `user` object:

```js
TwoCents.init({
  key: "pk_...",
  user: { email: "jane@example.com", name: "Jane" }
})
```

When provided, `submitterEmail` and `submitterName` are included in the feedback submission payload. No extra UI shown to the user.

### 2. Optional email prompt (anonymous users)

After the "Thank you" confirmation screen, if no `user` was provided via `init()`:

- Text: "Want to know when we act on this?"
- One email input field + "Notify me" button
- "Skip" link below
- If submitted: calls `PATCH /api/v1/feedback/{id}/email` (public endpoint) to add the email
- If skipped: nothing happens, widget closes normally

### 3. Changelog link in widget panel

At the bottom of the widget panel, a persistent link:

> "See what we've shipped →"

Links to `/changelog/{projectId}`. Only shown if the project has at least one changelog entry. The widget checks this via a lightweight GET on init (new endpoint: `GET /api/v1/changelog/{projectId}/exists` — returns `{ hasEntries: boolean }`).

---

## Shipped Status Flow

### Trigger

A team member changes feedback status to `"shipped"` via the existing PATCH endpoint.

### Processing (server-side, after status update)

1. **Generate changelog entry via AI:**
   - Input: feedback text (`responses.primary`) + all comments on the item
   - Model: Claude Haiku (`claude-haiku-4-5-20251001`)
   - Prompt: "Based on this user feedback and team discussion, write a changelog entry. Return JSON: `{ title: '...max 8 words...', body: '...2-3 sentences describing what was built...' }`"
   - Create `ChangelogEntry` with the result

2. **Cluster dedup for changelog:**
   - If the feedback belongs to a cluster, check if a `ChangelogEntry` already exists where `feedbackIds` contains any feedback ID from the same cluster
   - If yes: append this feedback's ID to the existing entry's `feedbackIds` array (no new entry, no duplicate)
   - If no: create a new entry

3. **Email the end user:**
   - If `submitterEmail` exists on the feedback, send a one-time "we shipped it" email (details below)
   - For clustered feedback: email ALL submitters across the cluster who have a `submitterEmail`

4. **Existing notifications still fire:**
   - Dashboard team members with status-change subscriptions get their existing notification as usual

### Status options (updated)

Valid statuses: `null`, `"waiting"`, `"in_dev"`, `"shipped"`, `"delete"`

The status pill in the dashboard gets a new "Shipped" option with a green checkmark style.

---

## Public Changelog Page

### Route

`/changelog/[projectId]` — public, no authentication required.

### Layout

- **Header:** Project name + "Changelog" subtitle
- **Entries:** Reverse chronological, each entry is a card:
  - Title (bold)
  - Body (AI summary)
  - Date (relative: "3 days ago")
  - Badge: "Based on N reports" (count of feedbackIds + cluster count)
- **Empty state:** "No updates yet. This team is collecting feedback and will post updates here as they ship."
- **Meta tags:** Title: "{Project Name} Changelog — Two Cents". Standard OG tags for Slack/Twitter sharing.
- **Limit:** 50 most recent entries, no pagination in V1.

### Design

Clean, minimal, user-facing. No dashboard chrome. Matches Two Cents brand variables but feels like a standalone page.

---

## "We Shipped It" Email

### Trigger

Feedback status changes to `"shipped"` AND the feedback (or any feedback in the same cluster) has a `submitterEmail`.

### Content

- **Subject:** "Your feedback led to a change!"
- **Body:**
  - Greeting: "Hey {submitterName}," (or "Hey there," if no name)
  - Original feedback quote: "Remember when you told us: *'{original feedback text}'*"
  - Changelog summary: "We listened. Here's what we built:" followed by the changelog title and body
  - CTA link: "See the full changelog →" linking to `/changelog/{projectId}`
  - Footer: "You're getting this because you left feedback on {project name}. This is a one-time email."

### Key constraints

- **One-time per feedback item.** A user only gets emailed when the specific thing they reported ships. Not an ongoing subscription. No unsubscribe link needed.
- **Personalized per user.** Each email references their specific original feedback text, even if multiple users reported the same thing via a cluster.
- **Fire-and-forget.** Same pattern as existing comment notification emails — `Promise.allSettled`, errors logged but don't block the response.

---

## New API Endpoints

### `GET /api/v1/changelog/[projectId]/exists`

Public. Returns `{ hasEntries: boolean }`. Called by widget on init to decide whether to show the changelog link.

### `GET /api/v1/changelog/[projectId]`

Public. Returns the 50 most recent changelog entries for the project:

```json
[
  {
    "id": "...",
    "title": "Improved checkout flow",
    "body": "Based on reports of cart crashes...",
    "reportCount": 8,
    "createdAt": "2026-04-20T..."
  }
]
```

### `PATCH /api/v1/feedback/[id]/email` (new, public)

Public (no session auth). Accepts `{ email: "..." }` and the feedback ID. Sets `submitterEmail` on the feedback item. This is called by the widget after the user enters their email in the optional prompt.

Protected by: rate limiting (same IP limiter) + the caller must know the feedback ID (which they only get from submitting feedback). This is low-risk since the only thing it does is add an email to receive a one-time notification.

### `PATCH /api/v1/feedback/[id]` (existing, modified)

Add `"shipped"` to the valid status list. When status is set to `"shipped"`, trigger changelog generation + end-user email (fire-and-forget).

### `POST /api/v1/feedback` (existing, modified)

Accept optional `submitterEmail` and `submitterName` fields in the request body.

---

## Changes to Existing Code

### Feedback ingestion (`POST /api/v1/feedback`)

- Accept `submitterEmail` and `submitterName` in the body, persist to Feedback record

### Feedback PATCH (`PATCH /api/v1/feedback/[id]`)

- Add `"shipped"` to valid status list
- On shipped: call `generateChangelogEntry()` and `notifySubmitter()` (fire-and-forget)

### New public endpoint (`PATCH /api/v1/feedback/[id]/email`)

- Public (no session auth), rate-limited
- Sets `submitterEmail` on the feedback item (called by widget email prompt)

### Dashboard feedback list

- Add "Shipped" to status pill options with green checkmark styling
- Shipped items stay visible (unlike delete which fades them)

### Dashboard status change email (`sendStatusChangeEmail`)

- Add "shipped" to the status messages map: emoji checkmark, "Your feedback has been shipped!"

### Widget (`packages/widget`)

- `config.ts` — accept `user: { email, name }` in config
- `api.ts` — include `submitterEmail`/`submitterName` in POST payload
- `panel.ts` — add email prompt after thank-you screen (when no user provided)
- `panel.ts` — add changelog link at bottom of panel
- `index.ts` — on init, check changelog exists endpoint, pass flag to panel

---

## What's NOT in scope

- Editing changelog entries from the dashboard (V2)
- Grouping multiple entries into a single release (V2)
- Outbound widget toasts for returning users (V2 — the "A" option)
- Pagination on the changelog page (V2)
- Unsubscribe for end-user emails (not needed — one-time emails only)
