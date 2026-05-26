# Connectivity Portal

**Date:** 2026-05-22
**Status:** Draft

## Problem

The dashboard sidebar has three separate links under CONNECTIVITY (Install Widgets, Slack, Email), each going to its own page. There's no unified view of what's connected for a given project. Users have to click into each page individually to check status or configure integrations. Cost Analysis setup is buried inside the widget page.

## Solution

Replace the three sidebar links with a single "Connectivity Portal" link. The portal page shows a project selector dropdown and a grid of product cards — one per integration — each displaying connection status and expandable inline config.

## Page Structure

### URL

`/dashboard/connectivity`

### Layout

1. **Header** — "Connectivity Portal" title
2. **Project selector dropdown** — lists all projects the user is a member of, defaults to the currently selected project
3. **Product card grid** — 5 cards in a responsive grid (2-3 columns desktop, 1 column mobile)

### Card Anatomy

Each card displays:
- Product icon
- Product name
- Connection status badge (green "Connected" / gray "Not Connected")
- One-line description of what the integration does
- Click to expand inline — reveals setup/config controls

## Product Cards

### Widget

- **Status logic:** Always has an `apiKeyPublic`, so status is informational — shows "Ready" with the key available
- **Expanded content:**
  - Embed `<script>` tag for the selected project with Copy button
  - Widget shape selector (pill / coin / square)
  - Color pickers (accent, background, text)
  - Mode toggles (feedback, support, fan mail, client portal)
  - Logo upload with auto color extraction
  - Save button
- **Mutations:** `PATCH /api/v1/projects/widget` (existing)

### Cost Analysis

- **Status logic:** Connected if the project has at least one `CostEntry` record
- **Expanded content:**
  - Secret API key (masked, with Copy button)
  - Quick-start code snippet showing `tc.openai(response)`, `tc.anthropic(response)`, `tc.api()`, `tc.hosting()`
  - Link to the Costs dashboard page
- **Mutations:** None — read-only card, costs are logged via the SDK

### Slack

- **Status logic:** Connected if `project.slackWebhookUrl` is set and non-empty
- **Expanded content:**
  - Webhook URL input field (masked when a value is saved)
  - Save button
  - "Send test message" button (only when connected)
- **Mutations:** `PATCH /api/v1/projects/slack` and `POST /api/v1/projects/slack` (existing)

### Gmail

- **Status logic:** Connected if a `GmailAccount` record exists for the current user
- **Expanded content:**
  - If not connected: "Connect Gmail" button that initiates OAuth flow (`GET /api/v1/gmail/auth`)
  - If connected: connected email address, last sync timestamp, "Sync Now" button, "Disconnect" button
- **Mutations:** `POST /api/v1/gmail/sync`, `POST /api/v1/gmail/disconnect` (existing)

### Microsoft 365

- **Status logic:** Connected if an `OutlookAccount` record exists for the current user
- **Expanded content:**
  - If not connected: "Connect Microsoft 365" button that initiates OAuth flow (`GET /api/v1/outlook/auth`)
  - If connected: connected email address, last sync timestamp, "Sync Now" button, "Disconnect" button
- **Mutations:** `POST /api/v1/outlook/sync`, `POST /api/v1/outlook/disconnect` (existing)

## API

### New Route: GET /api/v1/connectivity/status

**Auth:** Session cookie required

**Query params:** `projectId` (required)

**Response:**

```json
{
  "widget": {
    "connected": true,
    "apiKeyPublic": "clx...",
    "apiKeySecret": "clx...",
    "widgetShape": "pill",
    "widgetColors": { "accent": "#9B7ED8", "bg": "#ffffff", "text": "#1a1a1a" },
    "widgetModes": { "feedback": true, "support": true, "onboarding": false, "client": false },
    "logoUrl": null
  },
  "costs": {
    "connected": true,
    "apiKeySecret": "clx...",
    "entryCount": 42
  },
  "slack": {
    "connected": true,
    "webhookUrl": "https://hooks.slack.com/services/T.../B..."
  },
  "gmail": {
    "connected": false,
    "email": null,
    "lastSyncAt": null
  },
  "outlook": {
    "connected": true,
    "email": "ryan@company.com",
    "lastSyncAt": "2026-05-21T14:30:00.000Z"
  }
}
```

**Implementation:** Single route that runs parallel queries:
- `db.project.findUnique` for widget/slack/costs fields
- `db.costEntry.count` for costs connection check
- `db.gmailAccount.findFirst` for Gmail status
- `db.outlookAccount.findFirst` for Outlook status

Verifies the user is a member of the requested project before returning data.

### Existing Routes (no changes)

- `PATCH /api/v1/projects/widget` — save widget config
- `PATCH /api/v1/projects/slack` — save Slack webhook
- `POST /api/v1/projects/slack` — send Slack test message
- `GET /api/v1/gmail/auth` — Gmail OAuth redirect
- `POST /api/v1/gmail/sync` — trigger Gmail sync
- `POST /api/v1/gmail/disconnect` — disconnect Gmail
- `GET /api/v1/outlook/auth` — Outlook OAuth redirect
- `POST /api/v1/outlook/sync` — trigger Outlook sync
- `POST /api/v1/outlook/disconnect` — disconnect Outlook

After any mutation succeeds, the portal client re-fetches `GET /api/v1/connectivity/status` to update all badges.

## Sidebar Changes

In `sidebar.tsx`, replace the three CONNECTIVITY links:
- ~~Install Widgets~~ (`/dashboard/widgets`)
- ~~Slack~~ (`/dashboard/slack`)
- ~~Email~~ (`/dashboard/settings/gmail`)

With a single link:
- **Connectivity Portal** (`/dashboard/connectivity`)

Old pages remain in the codebase and accessible by URL but are no longer linked from navigation.

## File Structure

- Create: `packages/backend/src/app/dashboard/connectivity/page.tsx` — server component, fetches project list
- Create: `packages/backend/src/app/dashboard/connectivity/connectivity-portal.tsx` — client component, the full portal UI
- Create: `packages/backend/src/app/api/v1/connectivity/status/route.ts` — status API
- Modify: `packages/backend/src/app/dashboard/sidebar.tsx` — replace 3 links with 1
