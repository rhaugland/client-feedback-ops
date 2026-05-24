# AI Install Assistant — Design Spec

## Goal

Add an inline AI chat bar to the widgets page (`/dashboard/widgets`) that helps non-technical team members install the Two Cents widget and troubleshoot issues. The assistant gives step-by-step guidance, surfaces project-specific code snippets, and can run test connections — all without the user needing to understand the underlying tech.

## Scope

**In scope:**
- Widget installation guidance (all platforms: HTML, React, Next.js, WordPress, Squarespace, Webflow, Replit, etc.)
- Troubleshooting ("I pasted the code but nothing shows up")
- Taking actions: embedding the correct snippet with the right API key, triggering test connection checks
- Platform detection via conversation ("I'm using Squarespace" -> Squarespace-specific steps)

**Out of scope:**
- Widget customization (colors, shape, modes)
- General dashboard help (triage scores, feedback assignment, etc.)
- Project settings changes
- Persisting conversation history across page refreshes

## Architecture

### Frontend: `InstallAssistant` component

**Location:** `packages/backend/src/app/dashboard/install-assistant.tsx`

A client component rendered at the top of the widgets page, above the existing static installation content.

**Layout:**
- A single-line text input with a send button, styled like a search/command bar
- Placeholder text: "Ask me anything about installing your widget..."
- Below the bar: a conversation thread that appears when the user sends a message
- User messages right-aligned (bubble style), AI responses left-aligned
- AI responses render markdown: code blocks (with copy button), bold, lists, inline code
- The thread scrolls independently (max height ~400px) so it doesn't push the static content too far down
- A "Clear" button appears when there are messages, to reset the conversation

**Props received from server component:**
- `projects`: array of `{ id, name, apiKeyPublic, widgetShape, widgetColors, widgetModes, hasFeedback }` — the user's projects with installation status

**Behavior:**
- On send: POST to `/api/v1/ai/install-help` with `{ message, history, projects }`
- Stream the response token-by-token using `ReadableStream` / `TextDecoderStream`
- Code blocks in AI responses automatically get a "Copy" button
- While streaming, the send button shows a loading state and input is disabled
- Cmd+Enter also sends the message
- If `MORPHEUS_API_KEY` is not set, the bar still renders but shows a static message: "AI assistant unavailable — follow the steps below to install your widget."

**Conversation state:**
- Stored in local React state (useState)
- Not persisted to database or localStorage
- Cleared on page refresh or "Clear" button click
- History sent to API is capped at the last 10 message pairs to keep token usage reasonable

### Backend: `/api/v1/ai/install-help` route

**Location:** `packages/backend/src/app/api/v1/ai/install-help/route.ts`

A POST endpoint that:
1. Validates the user session (must be logged in)
2. Accepts `{ message: string, history: { role: 'user' | 'assistant', content: string }[], projects: { name: string, apiKeyPublic: string, hasFeedback: boolean }[] }`
3. Builds a system prompt with:
   - Role: friendly installation assistant for Two Cents feedback widget
   - Personality: patient, assumes zero technical knowledge, uses simple language, avoids jargon
   - Context: the user's projects, their public API keys, installation status
   - Knowledge: all platform-specific installation guides (HTML, React, Next.js, WordPress, Squarespace, Webflow, Replit, Cursor, Claude Code, terminal)
   - Capabilities: can embed the correct `<script>` snippet with the user's actual API key, can tell the user to click "Test Connection" on the page
   - Constraints: only answers installation and troubleshooting questions, politely redirects anything else
4. Calls Anthropic Claude Haiku via the existing SDK pattern (same as `categorize.ts`, `triage.ts`)
5. Returns a streaming response (`text/event-stream`) for token-by-token rendering

**System prompt includes the actual installation snippets** so the AI can fill in the correct `data-key` value per project. The platform guides from `widget-content.tsx` are distilled into the system prompt as reference material.

**Rate limiting:** No additional rate limiting beyond the existing session auth. The Haiku calls are cheap and this is internal-only.

### Server component changes: `widgets/page.tsx`

Add a query for `hasFeedback` per project (already exists as `activeFeedbackCount > 0`) and pass the project data to `InstallAssistant`. Render `<InstallAssistant projects={...} />` above the existing `<WidgetsTabContent />`.

## Data Flow

```
User types question
  -> InstallAssistant sends POST /api/v1/ai/install-help
     { message, history, projects }
  -> Route validates session
  -> Route builds system prompt with project context + platform guides
  -> Route calls Claude Haiku (streaming)
  -> Streams tokens back as text/event-stream
  -> InstallAssistant renders tokens as they arrive
  -> Code blocks get "Copy" button
  -> User reads answer, asks follow-up or follows steps
```

## AI System Prompt Guidelines

The system prompt instructs the AI to:

1. **Be extremely simple.** Use phrases like "the small piece of code" instead of "the script tag." Say "paste it right before the `</body>` line" instead of "inject it into the DOM."
2. **Always use the user's actual API key.** When showing a snippet, fill in `data-key="pub_XXXXX"` with their real key, not a placeholder.
3. **Ask which project** if the user has multiple projects and hasn't specified one.
4. **Ask which platform** if the user hasn't said where they're installing. Offer common choices: "Are you using WordPress, Squarespace, Webflow, a custom website, or something else?"
5. **One step at a time.** Don't dump all steps at once. Give step 1, then ask "Done? Ready for the next step?"
6. **Troubleshooting mode.** If the user says something isn't working, ask diagnostic questions: "Can you see the little button in the bottom-right corner of your site?" / "Did you save and refresh the page after pasting the code?"
7. **Stay in scope.** If asked about something outside installation/troubleshooting, respond: "I'm best at helping with widget installation! For that question, check out [relevant section] in the dashboard."

## Error Handling

- **No API key configured:** If `MORPHEUS_API_KEY` is unset, show a static fallback message instead of the chat bar input
- **API error / timeout:** Show "Something went wrong — try again" below the last message, with a retry button
- **Empty message:** Disable send button when input is empty
- **Streaming interrupted:** If the stream cuts off, show what was received so far + an error indicator

## File Summary

| File | Action |
|------|--------|
| `packages/backend/src/app/dashboard/install-assistant.tsx` | Create — new client component |
| `packages/backend/src/app/api/v1/ai/install-help/route.ts` | Create — new streaming API route |
| `packages/backend/src/app/dashboard/widgets/page.tsx` | Modify — pass project data to InstallAssistant, render above tabs |
