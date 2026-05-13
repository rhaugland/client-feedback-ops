# Cost Alerts Design

## Overview

Add cost threshold alerts to Two Cents that trigger when spending exceeds configured limits. Alerts appear in the inbox as a new item type with a red/coral color scheme.

## Data Model

### CostAlert

Stores alert configurations per project.

| Field | Type | Description |
|-------|------|-------------|
| id | String (cuid) | Primary key |
| projectId | String | FK to Project |
| name | String | Human label, e.g. "OpenAI monthly limit" |
| scope | String | "provider" \| "project" \| "entry" |
| provider | String? | Only used when scope = "provider" |
| threshold | Float | USD amount |
| enabled | Boolean | Default true |
| lastTriggeredAt | DateTime? | When alert last fired; null = never fired |
| createdAt | DateTime | |

Indexes: `[projectId, enabled]`

### CostAlertEvent

Records each time an alert fires. These are the items that appear in the inbox.

| Field | Type | Description |
|-------|------|-------------|
| id | String (cuid) | Primary key |
| alertId | String | FK to CostAlert |
| projectId | String | FK to Project (denormalized for inbox queries) |
| currentSpend | Float | The spend amount that triggered the alert |
| threshold | Float | Snapshot of threshold at time of firing |
| message | String | Human-readable summary |
| readAt | DateTime? | When dismissed/acknowledged in inbox |
| createdAt | DateTime | |

Indexes: `[projectId, readAt]`, `[alertId]`

## Alert Evaluation

Triggered on every `POST /api/v1/costs` after inserting a cost entry:

1. Fetch all enabled `CostAlert` records for the entry's project
2. For each alert:
   - **scope = "entry"**: Compare the new entry's `cost` against `threshold`
   - **scope = "provider"**: Sum all `CostEntry.cost` where `provider` matches and `createdAt` is within the last 30 days. Compare against `threshold`
   - **scope = "project"**: Sum all `CostEntry.cost` for the project where `createdAt` is within the last 30 days. Compare against `threshold`
3. If threshold exceeded AND (`lastTriggeredAt` is null OR `lastTriggeredAt` is older than 30 days):
   - Create a `CostAlertEvent` with a descriptive message
   - Update `lastTriggeredAt` on the `CostAlert` to now

### Message format examples
- Entry: "Single cost entry of $12.50 from OpenAI exceeded $5.00 limit"
- Provider: "OpenAI spend reached $52.30 in the last 30 days, exceeding $50.00 limit"
- Project: "Total project spend reached $215.00 in the last 30 days, exceeding $200.00 limit"

## Inbox Integration

### Data fetching (InboxTab in page.tsx)
- Query `CostAlertEvent` where `projectId` in user's projects and `readAt` is null
- Serialize into inbox items with `type: 'alert'`

### Filter tabs
- Updated from: All | Feedback | Support
- Updated to: All | Feedback | Support | Alerts

### Visual treatment
- Left border: `#DC2626` (red/coral)
- Category pill: `#FEE2E2` bg, `#DC2626` text
- Type label: "Cost Alert"

### Detail panel
- Shows: alert message, current spend vs threshold, provider (if applicable)
- Link to costs dashboard
- "Dismiss" button that sets `readAt` to now (removes from inbox)
- "Claim" button works the same as feedback/support (moves to Pondering)

### Inbox item mapping
```
id: `alert-${event.id}`
type: 'alert'
responses.primary: event.message
projectName: from project relation
category: alert scope label ("Provider Alert" / "Project Alert" / "Spike Alert")
votes: 0
sentiment: 0
comments: []
tags: []
subscriptions: []
createdAt: event.createdAt
```

## Alert Setup UI

Located in the Costs dashboard (`/dashboard?tab=costs`), as a collapsible "Alerts" section above the summary cards.

### List view
- Each alert shown as a row: name, scope badge, threshold amount, enabled toggle
- Edit/delete buttons per row

### Add Alert form
- Name (text input)
- Scope (dropdown: Per Provider / Per Project / Per Entry)
- Provider (text input, shown only when scope = "provider")
- Threshold (number input, USD)
- Save / Cancel buttons

## Files to modify

1. `prisma/schema.prisma` — add CostAlert and CostAlertEvent models
2. `src/app/api/v1/costs/route.ts` — add alert evaluation after cost entry creation
3. `src/app/api/v1/alerts/route.ts` — new CRUD API for alert management
4. `src/app/api/v1/alerts/dismiss/route.ts` — dismiss endpoint (sets readAt)
5. `src/app/dashboard/page.tsx` — update InboxTab to fetch alert events, update CostsTab to pass alerts
6. `src/app/dashboard/inbox-content.tsx` — add 'alert' type handling, filter tab, color scheme
7. `src/app/dashboard/costs-content.tsx` — add alerts management section
8. `src/app/dashboard/stage-content.tsx` — handle alert items in stage views
9. `src/app/dashboard/layout.tsx` — add alert count to inbox badge
