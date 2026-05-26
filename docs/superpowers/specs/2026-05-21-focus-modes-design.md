# Focus Modes Design

**Goal:** Add distraction-free focus modes with a triage queue so users can power through email, feedback, or support items one at a time without the rest of the dashboard competing for attention.

## Data Model

New `FocusQueue` model in Prisma:

```prisma
model FocusQueue {
  id        String   @id @default(cuid())
  userId    String
  mode      String   // "email" | "feedback" | "support"
  items     Json     // string[] of feedback IDs, ordered
  cursor    Int      @default(0)
  updatedAt DateTime @updatedAt
  user      User     @relation(fields: [userId], references: [id])

  @@unique([userId, mode])
}
```

Add `focusQueues FocusQueue[]` relation to the `User` model.

- One row per user per mode, upserted on enter or modify.
- `items` is an ordered JSON array of feedback IDs. Manual picks come first, auto-fetched items fill in behind.
- `cursor` is the index of the current item so the user resumes on any device.
- No new columns on Feedback — queue membership is tracked entirely in FocusQueue.items.

## Modes

Three modes, each filtering the same Feedback table by `type`:

| Mode | Filter | Description |
|---|---|---|
| Email Triage | `type = 'email'` | Process emails — reply, archive, assign |
| Feedback | `type = 'feedback'` | Categorize, tag, assign, stage feedback |
| Support | `type = 'support'` | Reply, assign, escalate support tickets |

All modes exclude deleted (`status = 'delete'`) and shipped (`status = 'shipped'`) items.

## Queue Behavior

### Manual Queue ("Up Next")

Users explicitly add items via:
- An "Add to Queue" button inside focus mode (opens a search/picker modal)
- An "Add to Focus Queue" action on any item in the regular inbox view

Manual items are inserted at the end of the manual portion (before auto items) in the order added.

### Auto Queue

When the user enters a mode or exhausts their current queue, the system fetches the next batch:

- **Batch size:** 10 items
- **Sort:** oldest unread first (`readAt IS NULL`, ordered by `createdAt ASC`)
- **Scope:** items matching the mode's type filter, across all of the user's projects
- **Dedup:** items already in the manual queue are excluded

### Merge Order

1. Manual items first, in insertion order
2. Auto-fetched items behind them
3. Duplicates removed

### Refill

When the user processes the last item in the queue:
1. System auto-fetches the next batch of 10
2. Brief "Loading next batch..." state
3. If no more items match, show "All caught up" completion screen with stats

## UI

### Entry Point — Sidebar

A "Focus" button in the sidebar, below the Inbox section. Clicking opens a small mode picker dropdown with three options:
- Email Triage
- Feedback
- Support

Each shows a count of unread items matching that mode's filter. Selecting one navigates to `/dashboard/focus/[mode]`.

### Focus View — `/dashboard/focus/[mode]`

Full takeover — the sidebar and normal header are hidden. The focus route uses its own layout (no sidebar, no header chrome).

**Slim top bar:**
- Mode label (e.g., "Email Triage")
- Queue progress (e.g., "3 of 12")
- "Add to Queue" button
- Exit button (navigates back to `/dashboard`)
- Keyboard shortcut hints: `J` next, `K` previous, `Esc` exit

**Two-panel layout:**
- **Left panel (~280px):** Queue list showing each item's preview: submitter name/email, first line of content, timestamp. Current item highlighted. Click to jump to any item. Drag to reorder manual items.
- **Right panel (remaining width):** Full detail of the current item plus mode-specific action bar at the bottom.

### Mode-Specific Actions

**Email Triage:**
- Reply (inline compose)
- Archive (marks read, advances to next)
- Assign to team member
- Move to stage (pondering/working)
- Skip (next without action)

**Feedback:**
- Change category
- Assign to team member
- Move to stage (pondering/working/completed)
- Add tags
- Set priority/risk
- Skip

**Support:**
- Reply (inline compose)
- Assign to team member
- Move to stage
- Escalate (sets high priority)
- Skip

Every action except Skip also advances to the next item automatically.

### Completion Screen

When the queue is empty and no more items match the filter:
- "All caught up" message
- Stats: items processed count
- Button to return to dashboard
- Button to switch to another mode

### Keyboard Navigation

| Key | Action |
|---|---|
| `J` | Next item |
| `K` | Previous item |
| `E` | Archive (email mode) |
| `R` | Reply (email/support modes) |
| `S` | Skip |
| `Esc` | Exit focus mode |

## API Routes

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/v1/focus/[mode]` | Session | Get queue with hydrated feedback records + stats |
| PUT | `/api/v1/focus/[mode]` | Session | Upsert queue (create/update items and cursor) |
| POST | `/api/v1/focus/[mode]/add` | Session | Add a feedback ID to the manual queue |
| POST | `/api/v1/focus/[mode]/skip` | Session | Advance cursor without marking read |
| POST | `/api/v1/focus/[mode]/next-batch` | Session | Fetch next 10 auto-queue items, append to queue |
| DELETE | `/api/v1/focus/[mode]` | Session | Clear/reset queue |

### GET `/api/v1/focus/[mode]` response shape

```typescript
{
  queue: {
    items: string[];
    cursor: number;
    mode: string;
  };
  feedbacks: Feedback[];   // full records for all IDs in items, in order
  stats: {
    remaining: number;     // unread items matching this mode not in queue
    processed: number;     // items the user has moved past cursor
  };
}
```

### PUT `/api/v1/focus/[mode]` request body

```typescript
{
  items: string[];   // reordered list of feedback IDs
  cursor: number;
}
```

### POST `/api/v1/focus/[mode]/add` request body

```typescript
{
  feedbackId: string;
}
```

Appends to the end of the manual portion. Returns the updated queue.

### POST `/api/v1/focus/[mode]/next-batch` response

Fetches next 10 unread items matching the mode's type filter, excluding IDs already in the queue. Appends them to `items` in the database. Returns the updated queue with hydrated feedbacks.

## Validation

- Mode must be one of: `email`, `feedback`, `support`
- Feedback IDs added to queue must exist and belong to the user's projects
- Feedback type must match the queue's mode
- Cursor must be >= 0 and <= items.length

## Files to Create

- `packages/backend/src/app/dashboard/focus/[mode]/page.tsx` — server component wrapper
- `packages/backend/src/app/dashboard/focus/[mode]/focus-content.tsx` — client component (full takeover UI)
- `packages/backend/src/app/dashboard/focus/[mode]/layout.tsx` — focus-specific layout (no sidebar/header)
- `packages/backend/src/app/api/v1/focus/[mode]/route.ts` — GET + PUT + DELETE
- `packages/backend/src/app/api/v1/focus/[mode]/add/route.ts` — POST
- `packages/backend/src/app/api/v1/focus/[mode]/skip/route.ts` — POST
- `packages/backend/src/app/api/v1/focus/[mode]/next-batch/route.ts` — POST

## Files to Modify

- `packages/backend/prisma/schema.prisma` — add FocusQueue model, add relation to User
- `packages/backend/src/app/dashboard/sidebar.tsx` — add Focus launcher button with mode picker
