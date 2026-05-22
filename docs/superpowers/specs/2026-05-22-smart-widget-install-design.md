# Smart Widget Install

**Date:** 2026-05-22
**Status:** Draft

## Problem

The current widget installation requires users to copy a `<script>` tag and manually paste it into their website's HTML. For non-technical SMB owners — our primary audience — this is a significant barrier to activation. Users shouldn't need to know what a script tag is to use Two Cents.

## Solution

Collect the user's website URL during signup, auto-detect their platform, and route them to a platform-specific install path that ranges from zero-touch (app store installs) to near-zero-touch (3-step visual walkthroughs).

## Platform Detection

When the user enters their website URL, we fetch the page server-side and detect the platform by checking known signatures:

| Platform | Detection Signals |
|----------|-------------------|
| WordPress | `wp-content` in HTML, `X-Powered-By: WordPress` header, `/wp-json/` endpoint |
| Shopify | `cdn.shopify.com` in HTML, `X-ShopId` header |
| Squarespace | `static.squarespace.com` in HTML, `X-ServedBy: squarespace` header |
| Wix | `static.wixstatic.com` in HTML, `X-Wix-Request-Id` header |
| Webflow | `assets.website-files.com` in HTML, `X-Powered-By: Webflow` header |
| Unknown | None of the above match |

Detection happens via a single server-side GET request to the homepage. No scraping or crawling.

## Revised Onboarding Flow

Current flow: Review Invites -> Create Project -> Install Widget -> Sample Inbox Tour

New flow modifies Steps 1 and 2:

### Step 1: Create Project (modified)

- Project name (required)
- **Website URL (required, new field)**
- Team member invites (optional)
- On submit: create project + detect platform in parallel

### Step 2: Install Widget (replaced — now platform-aware)

- Displays detected platform with its logo ("We detected you're using Squarespace!")
- Shows platform-specific install path (see below)
- "Not right? Choose your platform manually" fallback dropdown
- "I'll do this later" skip option

### Step 3: Sample Inbox Tour (unchanged)

### Step 4: Complete (unchanged)

## Platform-Specific Install Paths

### Shopify (zero-touch)

- "Install our Shopify app" button linking to Shopify App Store
- App auto-injects widget script via Shopify's ScriptTag API
- User installs the app and is done — no code, no paste

### WordPress (zero-touch)

- "Install our WordPress plugin" button linking to wp.org plugin page
- Plugin adds widget script to `wp_footer` automatically
- User activates plugin, enters API key on the plugin settings page, done

### Wix (zero-touch)

- "Install our Wix app" button linking to Wix App Market
- App injects widget via Wix's embedded script API

### Squarespace (near-zero-touch)

No plugin/app system for script injection. 3-step visual walkthrough with screenshots:

1. "Go to Settings -> Advanced -> Code Injection" (screenshot)
2. "Paste this into the Footer box" (pre-copied script tag with large Copy button)
3. "Click Save" (screenshot)

### Webflow (near-zero-touch)

Similar to Squarespace. 3-step visual walkthrough:

1. "Go to Project Settings -> Custom Code" (screenshot)
2. "Paste this into Footer Code" (Copy button)
3. "Click Save and Publish" (screenshot)

### Unknown Platform (fallback)

- "Send setup instructions to your web developer" — pre-filled email with embed code and instructions (extends existing IT email flow)
- Also shows the generic script tag with Copy button
- "Tell us what platform you use" feedback link to improve detection over time

## Data Model Changes

### Schema

Add two fields to the `Project` model:

```prisma
model Project {
  // ... existing fields
  websiteUrl        String?
  detectedPlatform  String?   // "wordpress" | "shopify" | "squarespace" | "wix" | "webflow" | null
}
```

### New API Route: POST /api/v1/detect-platform

- Input: `{ url: string }`
- Fetches URL server-side with timeout and error handling
- Returns: `{ platform: string | null, confidence: "high" | "low" }`
- Rate limited to prevent abuse
- URL validated and sanitized (no internal/private IPs)

### Modified API Route: POST /api/v1/onboarding/project

- Accepts new `websiteUrl` field
- Stores it on the project
- Triggers platform detection (can be called separately from frontend for snappier UX)

### Modified API Route: PATCH /api/v1/projects/widget

- Accepts `websiteUrl` updates so users can change it from dashboard settings

### No Changes Required

- Widget code (`packages/widget/`) — still works via `data-key` regardless of install method
- Feedback API (`/api/v1/feedback`) — unchanged

## Build Phases

### Phase 1: Detection + Guided Walkthroughs (ship first)

- Platform detection API route
- Website URL field on project creation (schema migration + onboarding UI)
- Visual walkthroughs for Squarespace and Webflow
- Enhanced "send to your web dev" email for unknown platforms
- Manual platform override dropdown

This covers every platform on day one. Squarespace/Webflow get visual guides, unknown platforms get the email flow, and the detection makes it feel smart.

### Phase 2: WordPress Plugin

- Simple WP plugin: settings page for API key, enqueues widget script in `wp_footer`
- Submit to wp.org plugin directory
- Onboarding links directly to plugin page

### Phase 3: Shopify App

- Shopify app using ScriptTag API for auto-injection
- Submit to Shopify App Store (can start as unlisted development app)

### Phase 4: Wix App

- Wix App Market integration
- Lower priority unless significant Wix usage detected in platform analytics

Each phase independently improves the install experience.
