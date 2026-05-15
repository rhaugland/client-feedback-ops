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

Create `packages/backend/.env`:

```env
# Required
DATABASE_URL="postgresql://..."
JWT_SECRET="your-random-secret"

# AI features (optional — gracefully disabled if missing)
ANTHROPIC_API_KEY="sk-ant-..."

# Email notifications (optional)
RESEND_API_KEY="re_..."
RESEND_FROM="Your App <notifications@yourdomain.com>"

# File uploads (optional)
S3_ACCESS_KEY="..."
S3_SECRET_KEY="..."
S3_BUCKET="twocents-screenshots"
S3_ENDPOINT="https://..."
S3_REGION="auto"
S3_PUBLIC_URL="https://..."

# App URL (used in emails and portal links)
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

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

Deployed on Vercel from `packages/backend`:

```bash
cd packages/backend
npx vercel --prod
```

Set all environment variables in Vercel project settings. The widget is served as a static file from `public/v1/widget.js` — rebuild it with:

```bash
cd packages/widget
pnpm build
cp dist/widget.js ../backend/public/v1/widget.js
```

## License

Private
