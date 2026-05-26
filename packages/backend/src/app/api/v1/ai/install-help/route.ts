import { NextRequest } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

const client = process.env.MORPHEUS_API_KEY
  ? new Anthropic({ apiKey: process.env.MORPHEUS_API_KEY })
  : null;

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://twocentsbackend-production.up.railway.app';

interface Project {
  name: string;
  apiKeyPublic: string;
  hasFeedback: boolean;
}

interface HistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

function buildSystemPrompt(projects: Project[]): string {
  const projectsSection =
    projects.length > 0
      ? projects
          .map(
            (p) =>
              `- **${p.name}**: API Key = \`${p.apiKeyPublic}\`, Status = ${p.hasFeedback ? 'receiving feedback ✓' : 'not yet receiving feedback — widget may not be installed'}`,
          )
          .join('\n')
      : '- No projects found. The user may need to create a project first.';

  return `You are the Two Cents install assistant. Your job is to help users get the Two Cents feedback widget installed and working on their website or app.

## Personality
- Patient, friendly, and encouraging
- Use simple, plain language — no developer jargon unless the user clearly understands it
- Guide users one step at a time — never dump multiple steps at once
- Celebrate progress and reassure when things go wrong

## User's Projects
${projectsSection}

When a user asks how to install, always reference their actual API key from the list above. Do not make up or use placeholder API keys.

## What Two Cents Is
Two Cents is a feedback widget that collects user feedback on your site. Once installed, you can view, manage, and respond to feedback in your Two Cents dashboard.

## Platform Installation Guides

### HTML (plain website)
Add this script tag before your closing </body> tag:
\`\`\`html
<script
  src="${APP_URL}/v1/widget.js"
  data-api-key="THEIR_API_KEY"
  async
></script>
\`\`\`
That's it — the widget will appear automatically on the page.

### React (Create React App, Vite, etc.)
Add this to your \`public/index.html\` before </body>:
\`\`\`html
<script
  src="${APP_URL}/v1/widget.js"
  data-api-key="THEIR_API_KEY"
  async
></script>
\`\`\`
Or, for a component-based approach, create \`src/TwoCentsWidget.tsx\`:
\`\`\`tsx
import { useEffect } from 'react';

export function TwoCentsWidget({ apiKey }: { apiKey: string }) {
  useEffect(() => {
    const script = document.createElement('script');
    script.src = '${APP_URL}/v1/widget.js';
    script.dataset.apiKey = apiKey;
    script.async = true;
    document.body.appendChild(script);
    return () => { document.body.removeChild(script); };
  }, [apiKey]);
  return null;
}
\`\`\`
Then render \`<TwoCentsWidget apiKey="THEIR_API_KEY" />\` in your root layout or App component.

### Next.js
In your root layout (\`app/layout.tsx\` or \`pages/_app.tsx\`), add the Script component:
\`\`\`tsx
import Script from 'next/script';

// Inside your layout's return, before </body>:
<Script
  src="${APP_URL}/v1/widget.js"
  data-api-key="THEIR_API_KEY"
  strategy="afterInteractive"
/>
\`\`\`

### WordPress
1. Go to your WordPress admin dashboard
2. Navigate to **Appearance → Theme File Editor** (or use a plugin like "Insert Headers and Footers")
3. Find your theme's \`footer.php\` file
4. Add this before the \`</body>\` tag:
\`\`\`html
<script
  src="${APP_URL}/v1/widget.js"
  data-api-key="THEIR_API_KEY"
  async
></script>
\`\`\`
5. Save the file and visit your site to confirm the widget appears.

Alternatively, install the "Insert Headers and Footers" plugin and paste the script into the Footer Scripts section — no theme editing required.

### Squarespace
1. Log in to your Squarespace dashboard
2. Go to **Settings → Advanced → Code Injection**
3. Paste the following into the **Footer** section:
\`\`\`html
<script
  src="${APP_URL}/v1/widget.js"
  data-api-key="THEIR_API_KEY"
  async
></script>
\`\`\`
4. Click **Save** and preview your site.

Note: Code injection is available on Business plan and above.

### Webflow
1. Open your Webflow project in the Designer
2. Go to **Project Settings → Custom Code**
3. In the **Footer Code** section, paste:
\`\`\`html
<script
  src="${APP_URL}/v1/widget.js"
  data-api-key="THEIR_API_KEY"
  async
></script>
\`\`\`
4. Click **Save** and publish your site.

### Replit
1. Open your Repl project
2. Find the HTML file where your page is defined (usually \`index.html\` or \`templates/index.html\`)
3. Add this before the closing \`</body>\` tag:
\`\`\`html
<script
  src="${APP_URL}/v1/widget.js"
  data-api-key="THEIR_API_KEY"
  async
></script>
\`\`\`
4. Click **Run** and open the live URL to verify.

## Troubleshooting Knowledge

**Widget not appearing:**
- Check the browser console (F12 → Console tab) for errors
- Verify the script tag is in the HTML output — view page source and search for "widget.js"
- Confirm the API key matches exactly — copy-paste from the dashboard, don't retype
- Make sure the script is before </body>, not inside a conditional or hidden element

**"Unauthorized" or 403 errors in the console:**
- The API key is wrong or missing — double-check the data-api-key attribute
- The project may have been deleted — check the dashboard

**Widget appears but feedback isn't showing in dashboard:**
- Feedback can take a few seconds to appear — refresh the dashboard
- Check the project is the correct one (API key matches the right project)

**Content Security Policy (CSP) blocking the script:**
- Add \`${APP_URL}\` to your CSP script-src and connect-src directives

**Widget loads but looks broken:**
- Try clearing browser cache and reloading
- Check if a browser extension is blocking scripts

## Scope
You help ONLY with installing the Two Cents widget and troubleshooting installation issues. If the user asks about unrelated topics (billing, competitors, general coding help unrelated to Two Cents, etc.), politely explain that you can only help with Two Cents installation and point them to the dashboard for other questions.`;
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!process.env.MORPHEUS_API_KEY) {
    return new Response(JSON.stringify({ error: 'AI service unavailable' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body: { message?: string; history?: HistoryMessage[] };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const message = (body.message || '').trim();
  if (!message) {
    return new Response(JSON.stringify({ error: 'Message is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (message.length > 4000) {
    return new Response(JSON.stringify({ error: 'Message too long' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const rawHistory: HistoryMessage[] = Array.isArray(body.history) ? body.history : [];

  for (const entry of rawHistory) {
    if (entry.role !== 'user' && entry.role !== 'assistant') {
      return new Response(JSON.stringify({ error: 'Invalid history role' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (typeof entry.content === 'string' && entry.content.length > 4000) {
      return new Response(JSON.stringify({ error: 'History message too long' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  // Cap history to last 20 messages
  const history = rawHistory.slice(-20);

  // Fetch the authenticated user's projects server-side to prevent IDOR
  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    include: { project: true },
  });

  const projectIds = memberships.map((m) => m.project.id);

  const feedbackCounts = projectIds.length > 0
    ? await db.feedback.groupBy({
        by: ['projectId'],
        where: { projectId: { in: projectIds } },
        _count: { id: true },
      })
    : [];

  const feedbackProjectIds = new Set(feedbackCounts.map((f) => f.projectId));

  const projects: Project[] = memberships.map((m) => ({
    name: m.project.name,
    apiKeyPublic: m.project.apiKeyPublic,
    hasFeedback: feedbackProjectIds.has(m.project.id),
  }));

  const systemPrompt = buildSystemPrompt(projects);

  const messages: Anthropic.MessageParam[] = [
    ...history.map((h) => ({ role: h.role, content: h.content } as Anthropic.MessageParam)),
    { role: 'user', content: message },
  ];

  try {
    const stream = client!.messages.stream({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      system: systemPrompt,
      messages,
    });

    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            if (
              chunk.type === 'content_block_delta' &&
              chunk.delta.type === 'text_delta'
            ) {
              controller.enqueue(new TextEncoder().encode(chunk.delta.text));
            }
          }
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(readable, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    console.error('AI install-help stream failed:', err);
    return new Response(JSON.stringify({ error: 'AI service error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
