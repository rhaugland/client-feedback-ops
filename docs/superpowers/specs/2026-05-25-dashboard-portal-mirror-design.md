# Dashboard Client Portal Mirror

## Goal

Replace the kanban-style "Client Portals" dashboard tab with an embedded version of the same PortalBook component clients see, so the dashboard owner views exactly what their clients view — a week-by-week changelog with AI-generated summaries.

## Architecture

The existing `PortalBook` client component (at `packages/backend/src/app/my/[key]/portal-book.tsx`) is already a self-contained `'use client'` component that handles weekly summary fetching, swipe navigation, and rendering. We embed it directly inside the dashboard layout by importing it into a rewritten `client-portal-content.tsx`.

The server-side `ClientPortalTab` function in `page.tsx` changes from querying staged feedback items to computing the `weeks` array and passing `apiKeyPublic` per project. The PortalBook receives no ticket-tracking token (that's client-specific).

## Components

### Rewritten: `client-portal-content.tsx`

- **Project selector** — same pill-style switcher, one button per project
- **Share link** — existing `ShareLink` sub-component showing `{appUrl}/my/{apiKeyPublic}` with copy button
- **PortalBook embed** — imports `PortalBook` from `@/app/my/[key]/portal-book.tsx` and renders it with:
  - `project: { name, logoUrl }` from the selected project
  - `accent` from the project's brand colors (fallback `#1A7F6D`)
  - `apiKey` = `apiKeyPublic` of selected project
  - `trackToken: null` (no ticket tracking in dashboard view)
  - `weeks` array for the selected project
- When the user switches projects, the component recalculates weeks and re-renders PortalBook with a `key` prop to force a fresh mount (clearing cached summaries from the previous project)

### Modified: `page.tsx` — `ClientPortalTab` function

- Remove the staged-items query (no more `feedback.findMany` for pondering/working/completed)
- Instead, query each project's `createdAt` to compute `weeks` arrays
- Pass `projects` with `{ id, name, apiKeyPublic, logoUrl, brandColors, createdAt }` to `ClientPortalContent`

### Unchanged

- `PortalBook` component — used as-is, no modifications
- `/api/v1/portal/weekly-summary` endpoint — already works with any `projectKey`
- Sidebar "Client Portals" link — same `?tab=client` routing

## Data Flow

1. Server renders `ClientPortalTab` → queries project memberships with `createdAt`, `logoUrl`, `brandColors`, `apiKeyPublic`
2. Passes serialized project list to `ClientPortalContent` (client component)
3. `ClientPortalContent` computes `weeks` array for the selected project using `generateWeeks(createdAt)`
4. Renders `PortalBook` which fetches weekly summaries on-demand via streaming POST to `/api/v1/portal/weekly-summary`

## Week Generation

The `generateWeeks` helper (already exists in `/my/[key]/page.tsx`) is duplicated into `client-portal-content.tsx` as a pure function. It takes a `createdAt` Date and returns an array of Monday date strings from newest to oldest.

## Styling

The PortalBook component injects its own `<style>` tag with scoped class names (all prefixed `pb-`). Inside the dashboard layout, the `body` styles (font-family, background) are already set by the dashboard layout, so PortalBook's body-level styles are harmless — the dashboard's own styles take precedence via specificity. The book content area (`pb-container`, `pb-content`, etc.) renders correctly inside the dashboard's `<main>` container.

The PortalBook header (project name + logo) is redundant in the dashboard context since we already show the project selector above. We pass `project.name` as empty string and `logoUrl` as null to suppress the header, OR we accept the minor duplication since the goal is 1-1 parity.

Decision: Show the header. The point is 1-1 parity — what you see is what the client sees.

## What Gets Removed

- The `STAGES` constant, `StagedItem` interface, and kanban column rendering from `client-portal-content.tsx`
- The staged-items query from `ClientPortalTab` in `page.tsx`
