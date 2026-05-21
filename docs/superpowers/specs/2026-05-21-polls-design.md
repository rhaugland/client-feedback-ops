# Polls Feature Design

**Goal:** Add embeddable, shareable polls to Two Cents with a dedicated management page and public voting experience.

**Architecture:** Standalone Prisma models (Poll, PollOption, PollVote) scoped to Project. Dedicated dashboard page for CRUD and results. Public vote page at `/p/[slug]` — no auth required.

**Tech Stack:** Next.js (App Router), Prisma/PostgreSQL, existing auth/session system.

---

## Data Model

### Poll
| Field | Type | Notes |
|-------|------|-------|
| id | String (cuid) | Primary key |
| projectId | String | FK to Project |
| question | String | The poll question |
| slug | String (unique) | 8-char random string for public URL |
| status | String | "active" or "closed", default "active" |
| allowMultiple | Boolean | Allow selecting multiple options, default false |
| expiresAt | DateTime? | Optional expiration, null = no expiry |
| createdAt | DateTime | Auto-set |

### PollOption
| Field | Type | Notes |
|-------|------|-------|
| id | String (cuid) | Primary key |
| pollId | String | FK to Poll |
| text | String | Option label |
| order | Int | Display order |

### PollVote
| Field | Type | Notes |
|-------|------|-------|
| id | String (cuid) | Primary key |
| pollId | String | FK to Poll (for easy querying) |
| pollOptionId | String | FK to PollOption |
| voterName | String? | Optional, provided by voter |
| voterEmail | String? | Optional, provided by voter |
| voterIp | String | For duplicate prevention |
| createdAt | DateTime | Auto-set |

**Duplicate prevention:** One submission per IP per poll. If `allowMultiple` is enabled, the voter can select multiple options in a single submission, but cannot submit again.

**Relations:**
- Project has many Polls
- Poll has many PollOptions
- Poll has many PollVotes
- PollOption has many PollVotes
- Unique constraint: `@@unique([pollId, voterIp])` on PollVote — enforced at first vote insert per IP, subsequent options in same submission share the same logic

---

## Public Vote Page

**Route:** `/p/[slug]`

A standalone, clean, mobile-friendly page. No dashboard chrome, no login required.

**Before voting:**
- Project brand colors applied (accent color from project settings)
- Poll question displayed prominently
- Radio buttons (single select) or checkboxes (multi select) for options
- "Add your name/email (optional)" — collapsed by default, expands on click
- "Vote" button

**After voting:**
- Options replaced with horizontal bar chart
- Each bar shows: option text, fill bar proportional to votes, percentage, vote count
- "Thanks for voting!" message

**Closed or expired polls:**
- Show results only (bar chart), no voting controls
- "This poll has ended" message

**Duplicate voter:**
- If IP already voted, show results directly (no vote form)

---

## Polls Dashboard Page

**Route:** `/dashboard/polls`

### List View
- Header: "Polls" title + "Create Poll" button (top right)
- List of polls as cards, each showing:
  - Question text (truncated to ~60 chars)
  - Status badge: green "Active" or gray "Closed"
  - Total vote count
  - Created date (relative, e.g., "3d ago")
- Click a poll card to see its detail view
- Empty state: illustration + "Create your first poll" CTA

### Create Poll (inline form or modal)
- Question text input (required, max 200 chars)
- Options: start with 2 text inputs, "Add option" button (max 5)
- Toggle: "Allow multiple selections" (default off)
- Date picker: "Expires on" (optional, empty = no expiry)
- "Create Poll" button
- On success: poll appears in list, share UI shown

### Poll Detail View
Shown when a poll is clicked from the list (inline expand or navigate).

**Results:**
- Full question text
- Horizontal bar chart with option text, colored fill bar, percentage, vote count
- Total votes displayed

**Individual votes:**
- Scrollable list below the chart
- Each entry: voter name or "Anonymous", voter email if provided, timestamp
- Useful for seeing who responded

**Actions:**
- Status toggle button: "Close Poll" / "Reopen Poll"
- Delete button (with confirmation)

**Share section:**
- **Link:** Copy button for `https://[app-url]/p/[slug]`
- **Email:** Pre-written template: "Hey! I'd love your input — [question]. Vote here: [link]" — copy button
- **SMS:** Short text: "[question] — Vote: [link]" — copy button
- **Embed:** `<iframe src="https://[app-url]/p/[slug]" width="400" height="300" frameborder="0"></iframe>` — copy button

---

## API Routes

### Authenticated (dashboard)

**`POST /api/v1/polls`** — Create a poll
- Body: `{ projectId, question, options: string[], allowMultiple?: boolean, expiresAt?: string }`
- Generates 8-char random slug
- Creates Poll + PollOption records
- Returns: poll object with options and slug

**`GET /api/v1/polls`** — List polls for user's projects
- Returns polls with vote counts, ordered by createdAt desc

**`GET /api/v1/polls/[id]`** — Get poll detail
- Returns poll with options (each with vote count), individual votes, total count

**`PATCH /api/v1/polls/[id]`** — Update poll
- Body: `{ status?: "active" | "closed" }`
- Only owner/admin of the project can update

**`DELETE /api/v1/polls/[id]`** — Delete poll and all related options/votes
- Only owner/admin of the project can delete

### Public (no auth)

**`GET /api/v1/polls/public/[slug]`** — Get poll for voting page
- Returns: question, options (with order), status, expiresAt, project brand colors
- If closed/expired or voter IP already voted: includes vote counts per option

**`POST /api/v1/polls/public/[slug]/vote`** — Submit a vote
- Body: `{ optionIds: string[], voterName?: string, voterEmail?: string }`
- Validation:
  - Poll must be active and not expired
  - IP must not have already voted on this poll
  - optionIds must be valid options for this poll
  - If allowMultiple is false, optionIds must have exactly 1 entry
- Stores voter IP from `x-forwarded-for` header
- Returns: updated results (all options with vote counts)

---

## Slug Generation

8-character alphanumeric string generated with `crypto.randomBytes(4).toString('hex')`. Checked for uniqueness at creation time. Example: `a3f8k2m1`.

---

## Scope Boundaries

**In scope:**
- Poll CRUD, public voting, results display, sharing tools
- Brand colors on public page
- IP-based duplicate prevention
- Optional voter identity
- Optional expiration

**Out of scope (future):**
- Inbox notifications for poll milestones
- AI analysis of poll results
- Webhook triggers on new votes
- Poll templates or duplication
- QR code generation
- Forms feature (separate spec)
