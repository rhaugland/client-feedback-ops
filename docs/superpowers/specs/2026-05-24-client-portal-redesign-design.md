# Client Portal Redesign — Design Spec

## Goal

Replace the existing three-page client portal (My Dashboard, Roadmap, Changelog) with a single swipeable "book" experience. Each page is one week. AI writes a plain-language summary of what changed. Clients with a tracking token see their ticket position and stage pinned at the top.

## Scope

**In scope:**
- Week-by-week swipeable portal at `/my/[key]`
- On-demand AI-generated weekly summaries (paragraph + bullets)
- Ticket tracking banner via `?track=<replyToken>` showing position, stage, and original message
- Removal of `/roadmap/[key]` and `/changelog/[key]` routes

**Out of scope:**
- Voting on roadmap items (removed with roadmap page)
- Watch/unwatch functionality
- Email notifications
- Persisting/caching AI summaries in the database
- User authentication or accounts

## Architecture

### Single Route: `/my/[key]`

**Server component (`page.tsx`):**
- Fetches project by `apiKeyPublic`
- Calculates the week range: current week (Monday) back to the week the project was created
- Passes project metadata (name, logo, brand colors) and week range to the client component

**Client component (`portal-book.tsx`):**
- Renders the swipeable book UI
- Manages current week index, fetched summaries (cached in React state), and swipe gestures
- If `?track=` param is present, fetches ticket status on mount and renders the tracking banner

### Page Structure

Two layers:

1. **Ticket banner (fixed top)** — Only rendered when URL has `?track=<replyToken>`. Pinned above the swipeable area. Contains:
   - Original message snippet (first ~100 chars, truncated)
   - Position: "You're #3 of 8 in line"
   - Stage in plain language:
     - `pondering` -> "We're thinking about this"
     - `asking` -> "We have a question about this"
     - `working` -> "We're working on this right now"
     - `completed` -> "This is done!"
   - When completed: green success state, shows changelog response if one exists

2. **Weekly pages (swipeable area)** — Full remaining viewport. Each page is one week.

### Weekly Page Content

**Header:** "This Week" for the current week, otherwise "Week of May 19"

**AI-generated paragraph:** 2-3 sentences in plain, friendly language (middle-school reading level). Uses "we" voice. Example:

> "This was a busy week! We finished fixing the bug where notifications weren't showing up on mobile — that's live now. We also started working on the new dashboard layout that a few of you asked for."

**Bullet sections** (only shown if items exist for that category):
- **Shipped** — items that moved to `completed`/`shipped` this week
- **In progress** — items that moved to `working`/`in_dev` this week
- **Now considering** — items that moved to `pondering`/`asking` this week

Each bullet is one plain-language sentence. No jargon, no IDs, no category labels.

**Empty weeks:** Friendly message: "Quiet week — nothing new to report, but we'll have updates soon!"

### Swipe Interaction

- **Touch:** Swipe left = back in time, swipe right = forward. Snap to full pages with a ~30% viewport threshold.
- **Desktop:** Left/right arrow buttons on either side. Keyboard arrow keys also work.
- **Animation:** CSS transform-based slide transition. Current page slides out, next slides in.
- **Week range:** Current week is the first page (landing). Oldest page is the week the project was created.
- **Position indicator:** "Week 3 of 14" label at the bottom.
- **Loading:** Only the current week is fetched on initial load. Adjacent weeks fetched on swipe. Skeleton placeholder (pulsing lines) while AI generates. Once fetched, cached in React state for the session — revisiting a week is instant.

## API Routes

### `POST /api/v1/portal/weekly-summary`

Generates an AI summary for one week of a project.

**Request:** `{ projectKey: string, weekStart: string }` (weekStart is a Monday date, e.g. "2026-05-19")

**Logic:**
1. Look up project by `apiKeyPublic`
2. Query `ActivityLog` entries with `action: "stage_changed"` for the project where `createdAt` falls within Monday 00:00 to Sunday 23:59 of that week. Each entry has `details: { fromStage, toStage, itemPreview }`. Also query new `Feedback` items created that week.
3. From the activity logs, determine what shipped (toStage = "completed"), what's in progress (toStage = "working"), and what's being considered (toStage = "pondering" or "asking"). New feedback items are noted as new submissions received.
4. If no changes: return `{ summary: "Quiet week — nothing new to report, but we'll have updates soon!", empty: true }` without calling the AI
5. If changes exist: build prompt with the list of changes, call Claude Haiku streaming
6. Return streamed `text/plain` response

**AI prompt instructions:**
- Write like you're explaining to a middle schooler
- Use "we" voice (speaking as the team)
- Start with a 2-3 sentence paragraph summarizing the week
- Then bullet points grouped by: Shipped, In Progress, Now Considering (skip empty groups)
- Never mention internal terminology (stage names, categories, feedback IDs)
- Keep each bullet to one sentence

**Response format (markdown):**
```
This was a productive week! We shipped two fixes and started on something new.

**Shipped**
- The checkout page no longer freezes when applying coupon codes
- Push notifications now work correctly on Android

**In progress**
- We started building the new dashboard layout
```

### `GET /api/v1/portal/ticket-status?token=<replyToken>`

Returns ticket tracking info for the banner.

**Response:** `{ message: string, position: number, total: number, stage: string, stageLabel: string, changelogResponse: string | null }`

**Logic:**
1. Look up feedback by `replyToken`
2. If not found: return 404
3. Get the feedback's `responses.primary` (the original message), truncated to ~100 chars
4. Count all non-completed feedback items for the same project, ordered by `createdAt`
5. Find this item's position in that list
6. If item is completed: position = 0, total = 0 (not in queue)
7. Map stage to plain-language label
8. Include `responses.changelog` if it exists

## Routes to Remove

- `/roadmap/[key]/page.tsx` and `/roadmap/[key]/board.tsx`
- `/changelog/[key]/page.tsx`
- `/api/v1/roadmap/vote/route.ts`
- `/api/v1/watch/route.ts`

The portal view tracking route (`/api/v1/portal/view`) stays — update it to track the new single-page portal.

## Styling

- Matches existing portal design system: DM Sans font, cream background (#FAF8F5), light tan borders (#EDE9E4)
- Project brand color used for accent (from `project.brandColors.primary`)
- Project logo displayed in a small header above the book
- Ticket banner: subtle card with left border accent. Green border when completed.
- Weekly pages: clean, readable typography. Generous line spacing. Summary text at comfortable reading size (~16-18px).
- Mobile-first. Full-width pages. Book metaphor works naturally on phones.

## Data Flow

```
Client visits /my/[key]
  -> Server fetches project, calculates week range
  -> Client renders book UI, lands on current week
  -> Client POSTs /api/v1/portal/weekly-summary { projectKey, weekStart }
  -> Route queries feedback changes for that week
  -> If changes: calls Claude Haiku, streams summary
  -> If empty: returns static "quiet week" message
  -> Client renders summary, caches in state
  -> Client swipes to another week -> fetches that week's summary

If ?track=abc123:
  -> Client GETs /api/v1/portal/ticket-status?token=abc123
  -> Route looks up feedback, calculates position
  -> Client renders pinned banner with position + stage + message
```

## File Summary

| File | Action |
|------|--------|
| `packages/backend/src/app/my/[key]/page.tsx` | Rewrite — new server component with week range calculation |
| `packages/backend/src/app/my/[key]/portal-book.tsx` | Create — swipeable book client component |
| `packages/backend/src/app/api/v1/portal/weekly-summary/route.ts` | Create — AI summary generation endpoint |
| `packages/backend/src/app/api/v1/portal/ticket-status/route.ts` | Create — ticket tracking endpoint |
| `packages/backend/src/app/my/[key]/user-dashboard.tsx` | Delete — replaced by portal-book |
| `packages/backend/src/app/roadmap/[key]/page.tsx` | Delete |
| `packages/backend/src/app/roadmap/[key]/board.tsx` | Delete |
| `packages/backend/src/app/changelog/[key]/page.tsx` | Delete |
| `packages/backend/src/app/api/v1/roadmap/vote/route.ts` | Delete |
| `packages/backend/src/app/api/v1/watch/route.ts` | Delete |

## Error Handling

- **Invalid project key:** 404 page with "Project not found"
- **AI generation fails:** Show "We couldn't load this week's summary — try again" with a retry button
- **Invalid tracking token:** Banner simply doesn't render. No error shown.
- **No MORPHEUS_API_KEY:** Weekly pages show "Summary unavailable" with just the raw bullet points (items listed without AI narrative)
