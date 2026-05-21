# Forms Feature Design

**Goal:** Let users create embeddable forms (contact + survey templates) that feed submissions into the inbox, and provide a webhook URL so existing forms can pipe data into the inbox without replacement.

## Data Model

New `Form` model in Prisma:

```prisma
model Form {
  id         String   @id @default(cuid())
  projectId  String
  name       String
  type       String          // "contact" | "survey"
  slug       String   @unique
  fields     Json            // FormField[]
  logoUrl    String?
  formColors Json?           // { accent?: string, bg?: string, text?: string }
  status     String   @default("active")  // "active" | "disabled"
  createdAt  DateTime @default(now())
  project    Project  @relation(fields: [projectId], references: [id])

  @@index([projectId, createdAt])
}
```

Add `forms Form[]` relation to the `Project` model.

### FormField shape (stored in `fields` JSON)

```typescript
interface FormField {
  id: string;           // cuid
  label: string;        // "Your Name"
  type: "text" | "email" | "textarea" | "select" | "rating";
  required: boolean;
  placeholder?: string;
  options?: string[];   // for select fields only
}
```

### Default templates

**Contact** default fields:
- Name (text, required)
- Email (email, required)
- Message (textarea, required)

**Survey** default fields:
- Question (textarea, required)

Users can add/remove/rename/reorder fields on either template. Max 10 fields per form.

## Submission Flow

Two ingestion paths, one destination (Feedback model in inbox).

### Path 1: Embeddable form page `/f/[slug]`

- Public Next.js page, no auth, renders form fields from `Form.fields` JSON
- Styled with `Form.formColors` and `Form.logoUrl`, fallback to project brand colors then defaults (same pattern as polls)
- On submit, POSTs to `POST /api/v1/forms/public/[slug]/submit`
- Rate limited: 10 requests/min per IP
- Creates a Feedback record:
  - `projectId`: from the Form's project
  - `type`: `"feedback"`
  - `category`: `"contact_form"` or `"survey"` (matches `Form.type`)
  - `sentiment`: `3` (neutral)
  - `responses`: `{ primary: "<summary string>", fields: { [label]: value, ... } }`
  - `metadata`: `{ formId, formSlug, formName, submitterEmail?, submitterName? }`
- If a field with type `"email"` is present, auto-create a `Subscription` record so the submitter receives reply notifications
- Triggers the same async processing as the feedback endpoint: AI categorization, tagging, dedup, webhooks, Slack
- Shows "Thank you" confirmation on success, error message on failure

### Path 2: Webhook URL for existing forms

- Endpoint: `POST /api/v1/forms/ingest/[slug]`
- Accepts any JSON body
- Auto-detects common keys: `name`, `email`, `message`, `subject`, `phone`, `company` — maps to `responses.fields`
- Builds `responses.primary` from detected `message` or first string value
- If `email` key present, creates Subscription
- Same Feedback creation as Path 1
- No CORS restrictions (server-to-server use case)
- Rate limited: 30 requests/min per IP (higher limit for server-to-server)
- Returns `{ success: true, feedbackId: string }`

## Dashboard UI

### Page structure

- Route: `/dashboard/forms`
- Server component wrapper (`page.tsx`): fetches user's projects, passes to `FormsContent` client component
- Same pattern as `/dashboard/polls`

### List view

- Header: "Forms" title + "Create Form" button
- List of forms: name, type badge (contact/survey), status badge (active/disabled), created date
- Click a form to open detail view
- Empty state with prompt to create first form

### Create form

- Project dropdown (same as polls)
- Template type picker: "Contact Form" or "Survey"
- Selecting a template pre-populates default fields
- Field editor:
  - Each field shows: label input, type dropdown, required toggle, remove button
  - Drag handle for reorder (or up/down arrows for simplicity)
  - "Add field" button (max 10)
  - For select type: comma-separated options input
- Branding section: drag-and-drop logo + color extraction + editable swatches (same as polls)
- Form name input (auto-generated from template type, editable)
- Create button

### Detail view

- Back button, form name, status badge
- Actions: enable/disable toggle, delete
- Share section with three options:
  - Direct link: `https://app.twocents.dev/f/[slug]`
  - Iframe embed: `<iframe src="..." width="100%" height="500" frameborder="0"></iframe>`
  - Webhook URL: `https://app.twocents.dev/api/v1/forms/ingest/[slug]` with example payload
- Recent submissions: queries Feedback where `metadata.formId` matches, shows submitter name/email, primary response preview, timestamp

### Sidebar navigation

Add "Forms" link to the dashboard sidebar.

## API Routes

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/api/v1/forms` | Session | Create form |
| GET | `/api/v1/forms` | Session | List user's forms |
| GET | `/api/v1/forms/[id]` | Session | Form detail + recent submissions |
| PATCH | `/api/v1/forms/[id]` | Session | Update status (enable/disable) |
| DELETE | `/api/v1/forms/[id]` | Session | Delete form |
| GET | `/api/v1/forms/public/[slug]` | None | Get form config for rendering |
| POST | `/api/v1/forms/public/[slug]/submit` | None | Submit form (creates Feedback) |
| POST | `/api/v1/forms/ingest/[slug]` | None | Webhook ingest (creates Feedback) |

## Validation

- Form name: required, max 100 chars
- Fields: 1-10 fields, each with label (max 100 chars) and type
- Submission: validates required fields are present, email fields are valid email format
- Slug: 8-char random hex (same as polls)

## Files to create/modify

**Create:**
- `packages/backend/src/app/api/v1/forms/route.ts` — POST + GET
- `packages/backend/src/app/api/v1/forms/[id]/route.ts` — GET + PATCH + DELETE
- `packages/backend/src/app/api/v1/forms/public/[slug]/route.ts` — GET form config
- `packages/backend/src/app/api/v1/forms/public/[slug]/submit/route.ts` — POST submit
- `packages/backend/src/app/api/v1/forms/ingest/[slug]/route.ts` — POST webhook
- `packages/backend/src/app/f/[slug]/page.tsx` — Public form page
- `packages/backend/src/app/dashboard/forms/page.tsx` — Server component wrapper
- `packages/backend/src/app/dashboard/forms/forms-content.tsx` — Client component

**Modify:**
- `packages/backend/prisma/schema.prisma` — Add Form model, add relation to Project
- Dashboard sidebar component — Add "Forms" nav link
