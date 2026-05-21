# Two Cents

A closed-loop feedback platform that collects user feedback, triages it with AI, and keeps users informed as their feedback moves through your pipeline.

**What it does:**
- Embeddable widget collects feedback, support requests, and fan mail from your users
- AI automatically categorizes, tags, deduplicates, and triages incoming feedback
- Kanban-style dashboard (Pondering / Working / Completed) for your team to manage items
- Client portal lets end users see what you're working on and watch items for email notifications
- Auto-generated changelogs when you ship fixes
- Cost tracking for AI inference, APIs, and hosting across your projects

## Architecture

This is a **pnpm + Turborepo** monorepo with three packages:

```
packages/
  backend/     Next.js 14 app — dashboard, API, and client portal
  widget/      Embeddable JS widget — Vite library build (ES module + UMD)
  cost-logger/ Standalone cost-tracking utility — drop into any project
```

### Backend (`@twocents/backend`)

Next.js 14 (App Router) with Prisma + PostgreSQL (Neon), Tailwind CSS, and Resend for email notifications. AI features powered by Anthropic Claude (Haiku for categorization/tagging, Sonnet for triage and changelogs). File uploads go to S3-compatible storage.

### Widget (`@twocents/feedback`)

Lightweight (~16 kB) embeddable widget with shadow DOM isolation. Supports feedback, support (with 5W1H categories), and fan mail modes. Includes screenshot capture, sentiment picker, and auto-init via `data-key` attribute or programmatic `init()`.

### Cost Logger

Single-file utility class with built-in pricing tables for OpenAI, Anthropic, and Google Gemini. Auto-calculates cost from API responses. Supports batching.

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm 10+
- PostgreSQL database (or [Neon](https://neon.tech) free tier)

### Installation

```bash
git clone https://github.com/rhaugland/two-cents.git
cd two-cents
pnpm install
```

### Environment Variables

Create `packages/backend/.env` (copy `.env.example` to start).

#### Required

| Variable | Where It's Used | Purpose |
|---|---|---|
| `DATABASE_URL` | `prisma/schema.prisma`, `src/lib/db.ts` | PostgreSQL connection string |
| `JWT_SECRET` | `src/lib/auth.ts` | Signs auth tokens (cookie-based sessions) |

#### App URL

| Variable | Where It's Used | Purpose |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Widget embed URLs, OAuth redirects, email links, client portal | Base URL of the deployed app. Fallback is `https://two-cents-xi.vercel.app`. **Must be set when deploying to a new host.** Referenced in: `src/lib/email.ts`, `src/app/dashboard/widgets/page.tsx`, `src/app/dashboard/page.tsx`, `src/app/onboarding/page.tsx`, `src/app/my/[key]/page.tsx`, and all OAuth callback routes. |

#### AI Features

| Variable | Where It's Used | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | `src/lib/ai/categorize.ts`, `src/lib/ai/tag.ts`, `src/lib/ai/triage.ts`, `src/lib/ai/dedup.ts`, `src/lib/ai/changelog.ts`, `src/app/api/v1/builds/route.ts` | AI categorization, tagging, triage, dedup, changelog generation, action items. All AI features gracefully degrade if unset. |

#### Email

| Variable | Where It's Used | Purpose |
|---|---|---|
| `RESEND_API_KEY` | `src/lib/email.ts` | Sends notification emails. Skipped if unset. |
| `RESEND_FROM` | `src/lib/email.ts` | Sender address. Defaults to `Too Cents <team@toocents.co>`. |

#### Gmail Integration

| Variable | Where It's Used | Purpose |
|---|---|---|
| `GOOGLE_CLIENT_ID` | `src/app/api/v1/gmail/auth/route.ts`, `src/app/api/v1/gmail/callback/route.ts`, `src/app/api/cron/gmail-sync/route.ts` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | `src/app/api/v1/gmail/callback/route.ts`, `src/app/api/cron/gmail-sync/route.ts`, `src/app/api/v1/gmail/send/route.ts` | Google OAuth client secret |
| `GMAIL_TOKEN_SECRET` | `src/lib/gmail/crypto.ts` | Encrypts stored Gmail refresh tokens |

#### Outlook Integration

| Variable | Where It's Used | Purpose |
|---|---|---|
| `MICROSOFT_CLIENT_ID` | `src/app/api/v1/outlook/auth/route.ts`, `src/app/api/v1/outlook/callback/route.ts`, `src/app/api/v1/outlook/send/route.ts`, `src/app/api/cron/gmail-sync/route.ts` | Microsoft OAuth client ID |
| `MICROSOFT_CLIENT_SECRET` | `src/app/api/v1/outlook/callback/route.ts`, `src/app/api/v1/outlook/send/route.ts`, `src/app/api/cron/gmail-sync/route.ts` | Microsoft OAuth client secret |

#### Spotify Integration

| Variable | Where It's Used | Purpose |
|---|---|---|
| `SPOTIFY_CLIENT_ID` | `src/app/api/v1/spotify/auth/route.ts`, `src/app/api/v1/spotify/callback/route.ts`, `src/app/api/v1/spotify/token/route.ts` | Spotify OAuth client ID |
| `SPOTIFY_CLIENT_SECRET` | `src/app/api/v1/spotify/callback/route.ts`, `src/app/api/v1/spotify/token/route.ts` | Spotify OAuth client secret |

#### File Uploads (S3-compatible)

| Variable | Where It's Used | Purpose |
|---|---|---|
| `S3_ENDPOINT` | `src/lib/storage.ts` | S3-compatible endpoint (e.g. Cloudflare R2, MinIO) |
| `S3_REGION` | `src/lib/storage.ts` | S3 region. Defaults to `auto`. |
| `S3_ACCESS_KEY` | `src/lib/storage.ts` | S3 access key. Upload disabled if unset. |
| `S3_SECRET_KEY` | `src/lib/storage.ts` | S3 secret key |
| `S3_BUCKET` | `src/lib/storage.ts` | Bucket name. Defaults to `twocents-screenshots`. |
| `S3_PUBLIC_URL` | `src/lib/storage.ts` | Public base URL for uploaded files |

#### Internal / Cron

| Variable | Where It's Used | Purpose |
|---|---|---|
| `TC_INTERNAL_KEY` | `src/app/dashboard/layout.tsx`, `src/app/dashboard/page.tsx`, `src/app/my/[key]/page.tsx` | Enables the dogfood feedback widget on the dashboard |
| `CRON_SECRET` | `src/app/api/cron/gmail-sync/route.ts` | Auth token for the Gmail/Outlook sync cron job |

### Database Setup

```bash
cd packages/backend
pnpm db:push        # push schema to database
# or
pnpm db:migrate     # create migration files
```

### Development

```bash
# From repo root — runs all packages
pnpm dev

# Or individually
cd packages/backend && pnpm dev    # http://localhost:3000
cd packages/widget && pnpm dev     # watches and rebuilds widget
```

### Building

```bash
pnpm build
```

## Embedding the Widget

Add the widget script to any website:

```html
<script
  type="module"
  src="https://your-deployment.vercel.app/v1/widget.js"
  data-key="your-public-api-key"
></script>
```

Or initialize programmatically:

```js
import { init } from 'https://your-deployment.vercel.app/v1/widget.js';

init({
  key: 'your-public-api-key',
  apiUrl: 'https://your-deployment.vercel.app',
});
```

## Using the Cost Logger

Copy `packages/cost-logger/two-cents-costs.ts` (or `.js`) into your project:

```ts
import { TwoCents } from './two-cents-costs';

const tc = new TwoCents('your-project-secret-key');

// Auto-calculate from OpenAI/Anthropic/Gemini responses
const resp = await openai.chat.completions.create({ ... });
tc.openai(resp);

// Log any API cost
tc.api('Stripe', '/charges', 0.025);

// Batching mode
const tc = new TwoCents('key', { batch: true });
```

## API Routes

| Route | Method | Auth | Description |
|-------|--------|------|-------------|
| `/api/v1/feedback` | POST | API key | Submit feedback from widget |
| `/api/v1/feedback/[id]` | PATCH | Session | Update feedback (stage, status, comments) |
| `/api/v1/stage` | POST | Session | Move item between stages |
| `/api/v1/watch` | POST | None | Toggle email watch on a feedback item |
| `/api/v1/watch` | GET | None | Get watched item IDs for an email |
| `/api/v1/costs` | POST | Bearer | Log cost entries |
| `/api/v1/builds` | POST | Session | Generate AI build plans |
| `/api/v1/export` | GET | Session | Export feedback as CSV |

## Deploying

### Vercel

```bash
cd packages/backend
npx vercel --prod
```

Set all environment variables in Vercel project settings. Cron jobs are configured in `vercel.json`.

### Railway / Non-Vercel

1. Set **all env vars** from the tables above in the Railway dashboard
2. Set `NEXT_PUBLIC_APP_URL` to your production URL
3. Build & start commands:
   ```
   Build:  cd packages/backend && pnpm install && pnpm build
   Start:  cd packages/backend && pnpm start
   ```
4. Set up an external cron (cron-job.org, Upstash QStash, or Railway cron service) to hit `/api/cron/gmail-sync` every 5 minutes with header `Authorization: Bearer <CRON_SECRET>`
5. Update OAuth redirect URIs (Google, Microsoft, Spotify) if your domain changes

### Cron Jobs

Defined in `vercel.json` — only auto-scheduled on Vercel:

| Schedule | Endpoint | Purpose |
|---|---|---|
| `*/5 * * * *` | `/api/cron/gmail-sync` | Syncs Gmail and Outlook inboxes |

Outside Vercel, you must trigger this endpoint externally. It checks `CRON_SECRET` for auth.

### Widget

The widget is served as a static file from `public/v1/widget.js`. Rebuild it with:

```bash
cd packages/widget
pnpm build
cp dist/widget.js ../backend/public/v1/widget.js
```

## License

Private
