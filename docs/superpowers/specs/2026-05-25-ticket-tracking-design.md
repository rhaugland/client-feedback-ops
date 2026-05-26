# Ticket Tracking — Design Spec

## Goal

After submitting feedback via the Two Cents widget, users see their ticket's position in the queue, can name it, and get a link to track it on the company's client portal. The portal gains a "Tickets" tab alongside "Weekly Updates" so both the company and end-users can see all tickets with their names, stages, and positions.

## Architecture

Three subsystems:
1. **Widget post-submit screen** — replaces the 2-second "Thanks!" flash with a ticket confirmation that shows position, a copyable tracking link, and an optional ticket name input.
2. **Portal tickets tab** — a new tab on the client portal (`/my/[key]`) showing all staged tickets as cards. Accessed by both end-users and dashboard users (1-1 mirror).
3. **Backend plumbing** — generate `replyToken` for all feedback types, add `ticketName` field, new API endpoints.

## Data Model

### Schema change: `Feedback` model

Add one nullable field:

```prisma
ticketName String? // user-chosen name, falls back to truncated feedback text
```

Run `npx prisma migrate dev --name add-ticket-name`.

### Existing fields used

- `replyToken` (String?, unique) — currently generated only for `type: 'support'`. Change to generate for ALL types.
- `stage` — used to determine ticket status and card color.
- `responses.primary` — used as fallback ticket name (first 50 chars).

## API Changes

### 1. `POST /api/v1/feedback` (modify)

- Generate `replyToken` for ALL feedback types (remove the `type === 'support'` guard).
- Response already returns `{ id, replyToken }` — no change needed there.

### 2. `POST /api/v1/portal/name-ticket` (new)

Public endpoint. Uses `replyToken` as proof of ownership.

**Request:** `{ token: string, name: string }`
**Response:** `{ ok: true }`

Logic:
- Find feedback by `replyToken`
- Validate `name` is 1-100 chars
- Set `ticketName` on the feedback record
- Return 200

### 3. `GET /api/v1/portal/ticket-status` (modify)

Add `ticketName` to the response:

```json
{
  "message": "first 100 chars of feedback",
  "ticketName": "My login bug" | null,
  "position": 3,
  "total": 12,
  "stage": "working",
  "stageLabel": "We're working on this right now",
  "changelogResponse": null
}
```

### 4. `GET /api/v1/portal/tickets?key=<apiKeyPublic>` (new)

Returns all staged (non-dismissed) tickets for a project.

**Response:**
```json
{
  "tickets": [
    {
      "id": "cuid",
      "ticketName": "My login bug",
      "preview": "The login button doesn't work when...",
      "stage": "working",
      "position": 3,
      "replyToken": "uuid",
      "createdAt": "2026-05-20T..."
    }
  ],
  "total": 12
}
```

Logic:
- Look up project by `apiKeyPublic`
- Query feedback where `stage IS NOT NULL` and `status != 'delete'`
- Order by `createdAt ASC`
- Compute position as index + 1 (same logic as ticket-status)
- Return `ticketName` falling back to first 50 chars of `responses.primary`

## Widget Post-Submit Screen

### Current behavior

`showThankYou()` in `index.ts` replaces panel content with "Thanks! We'll get back to you.", waits 2 seconds, closes.

### New behavior

Replace `showThankYou()` with `showTicketConfirmation(root, config, replyToken)`.

**Changes to `submitFeedback` in `api.ts`:** Return the response JSON (`{ id, replyToken }`) instead of void.

**Changes to `index.ts`:** Capture the returned `replyToken`, pass it to the new confirmation screen.

### Confirmation screen layout (in the same panel)

```
┌─────────────────────────────┐
│  Your ticket is #3          │
│  in line out of 12          │
│                             │
│  Keep track of it here      │
│  ┌─────────────────── ┬───┐ │
│  │ app.com/my/key?... │Copy│ │
│  └─────────────────── ┴───┘ │
│                             │
│  Name your ticket           │
│  ┌─────────────────────────┐│
│  │ (placeholder)           ││
│  └─────────────────────────┘│
│  The login button doesn't...│
│  (auto-generated name)      │
│                             │
│  [ Done ]                   │
└─────────────────────────────┘
```

**Behavior:**
- On mount, fetch `ticket-status` using the replyToken to get position/total
- While loading, show "Ticket submitted!" with the rest of the UI
- Auto-generated name: first 50 chars of the user's feedback text (shown below the input in muted text)
- If user types a name and presses Enter or clicks away (blur), call `POST /api/v1/portal/name-ticket` with `{ token, name }`
- If user leaves it blank, call `name-ticket` with the auto-generated name on "Done" click
- "Done" button closes the panel
- Portal URL format: `{apiUrl}/my/{apiKey}?track={replyToken}&tab=tickets`

## Client Portal — Two Tabs

### Portal page (`/my/[key]/page.tsx`)

Add a tab bar above the PortalBook. Two tabs:
- **Weekly Updates** (default) — renders PortalBook as-is
- **Tickets** — renders new PortalTickets component

Tab selection logic:
- Default: "Weekly Updates"
- If URL has `?tab=tickets` or `?track=<token>`: auto-select "Tickets"
- Tab state managed in a wrapper client component

### New file: `portal-tabs.tsx` (client component)

Wraps the tab bar + conditionally renders PortalBook or PortalTickets.

Props:
```ts
interface PortalTabsProps {
  project: { name: string; logoUrl: string | null };
  accent: string;
  apiKey: string;
  trackToken: string | null;
  weeks: string[];
  tickets: PortalTicket[];
  totalInQueue: number;
}
```

### New file: `portal-tickets.tsx` (client component)

Renders ticket cards. Server-fetched data passed as props (no client-side fetching needed).

**Card layout:**
```
┌──┬─────────────────────────────────┐
│  │ My login bug            Working │
│  │ The login button doesn't w...   │
│  │ #3 in line              3d ago  │
└──┴─────────────────────────────────┘
```

- Left border: colored by stage (working = accent, pondering = `#D4956B`, completed = `#6B9E7D`)
- Ticket name: 14px semibold, primary text color
- Preview: 12px, muted, truncated to ~80 chars
- Stage pill: small colored badge
- Position: "#3 in line" (hidden when stage is completed, show "Done" instead)
- Date: relative time, right-aligned
- If `trackToken` matches a ticket's `replyToken`: card gets a `2px solid {accent}` outline and a small "Your ticket" badge

### Dashboard mirror (`client-portal-content.tsx`)

The drill-in detail view currently renders PortalBook directly. Replace with the same `PortalTabs` wrapper so dashboard users see the exact same two-tab view.

The server function `ClientPortalTab` in `page.tsx` needs to also fetch tickets for the selected project and pass them through.

## Stage Colors (shared constants)

Used in ticket cards, consistent with existing stage rendering:

| Stage | Color | Used for |
|-------|-------|----------|
| working | `var(--accent)` / project accent | left border, pill |
| pondering | `#D4956B` | left border, pill |
| completed | `#6B9E7D` | left border, pill |

## Files Changed

### New files
- `packages/backend/prisma/migrations/XXXXXX_add_ticket_name/migration.sql`
- `packages/backend/src/app/api/v1/portal/name-ticket/route.ts`
- `packages/backend/src/app/api/v1/portal/tickets/route.ts`
- `packages/backend/src/app/my/[key]/portal-tabs.tsx`
- `packages/backend/src/app/my/[key]/portal-tickets.tsx`

### Modified files
- `packages/backend/prisma/schema.prisma` — add `ticketName` field
- `packages/backend/src/app/api/v1/feedback/route.ts` — generate replyToken for all types
- `packages/backend/src/app/api/v1/portal/ticket-status/route.ts` — add ticketName to response
- `packages/backend/src/app/my/[key]/page.tsx` — fetch tickets, render PortalTabs instead of PortalBook directly
- `packages/backend/src/app/dashboard/client-portal-content.tsx` — use PortalTabs in drill-in view
- `packages/backend/src/app/dashboard/page.tsx` — ClientPortalTab fetches tickets
- `packages/widget/src/api.ts` — return response JSON from submitFeedback
- `packages/widget/src/index.ts` — new showTicketConfirmation, pass replyToken
- `packages/widget/src/panel.ts` — onSubmit callback now async, receives replyToken
- `packages/widget/src/styles.ts` — styles for confirmation screen
- `packages/backend/public/v1/widget.js` — rebuilt bundle
