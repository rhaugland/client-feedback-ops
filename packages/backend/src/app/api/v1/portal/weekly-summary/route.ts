// packages/backend/src/app/api/v1/portal/weekly-summary/route.ts
import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { db } from '@/lib/db';

const client = process.env.MORPHEUS_API_KEY
  ? new Anthropic({ apiKey: process.env.MORPHEUS_API_KEY })
  : null;

function getWeekRange(weekStart: string): { start: Date; end: Date } | null {
  const date = new Date(weekStart + 'T00:00:00Z');
  if (isNaN(date.getTime())) return null;
  // Ensure it's a Monday
  if (date.getUTCDay() !== 1) return null;
  const end = new Date(date);
  end.setUTCDate(end.getUTCDate() + 7);
  return { start: date, end };
}

interface ChangeItem {
  text: string;
  fromStage: string | null;
  toStage: string;
}

function buildPrompt(
  projectName: string,
  shipped: ChangeItem[],
  inProgress: ChangeItem[],
  considering: ChangeItem[],
  newSubmissions: string[],
): string {
  let dataSection = '';

  if (shipped.length > 0) {
    dataSection += '\nSHIPPED/COMPLETED THIS WEEK:\n';
    dataSection += shipped.map((i) => `- ${i.text}`).join('\n');
  }
  if (inProgress.length > 0) {
    dataSection += '\nSTARTED WORKING ON THIS WEEK:\n';
    dataSection += inProgress.map((i) => `- ${i.text}`).join('\n');
  }
  if (considering.length > 0) {
    dataSection += '\nNOW CONSIDERING THIS WEEK:\n';
    dataSection += considering.map((i) => `- ${i.text}`).join('\n');
  }
  if (newSubmissions.length > 0) {
    dataSection += '\nNEW FEEDBACK RECEIVED THIS WEEK:\n';
    dataSection += newSubmissions.map((s) => `- ${s}`).join('\n');
  }

  return dataSection;
}

const SYSTEM_PROMPT = `You are a friendly project update writer for a software team. You write weekly summaries that even a middle schooler could understand.

Rules:
- Write in "we" voice, speaking as the team
- Use simple, everyday language. No technical jargon. No words like "deployed", "implemented", "resolved", "iteration", "infrastructure".
- Instead say things like "finished", "fixed", "started working on", "thinking about", "built", "added"
- Start with a short paragraph (2-3 sentences) summarizing the overall week
- Then list bullet points grouped under bold headers: **Shipped**, **In progress**, **Now considering**
- Only include sections that have items. Skip empty sections.
- Each bullet should be ONE simple sentence
- Do NOT mention feedback IDs, categories, stages, or any internal labels
- Do NOT add introductions or sign-offs
- Keep it warm and human. Like you're telling a friend what you worked on this week.
- Use markdown formatting (bold headers, bullet points)`;

export async function POST(req: NextRequest) {
  let body: { projectKey?: string; weekStart?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { projectKey, weekStart } = body;
  if (!projectKey || !weekStart) {
    return NextResponse.json({ error: 'Missing projectKey or weekStart' }, { status: 400 });
  }

  if (typeof projectKey !== 'string' || projectKey.length > 100) {
    return NextResponse.json({ error: 'Invalid projectKey' }, { status: 400 });
  }

  const range = getWeekRange(weekStart);
  if (!range) {
    return NextResponse.json({ error: 'Invalid weekStart — must be a Monday date (YYYY-MM-DD)' }, { status: 400 });
  }

  const project = await db.project.findUnique({
    where: { apiKeyPublic: projectKey },
    select: { id: true, name: true },
  });

  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  // Query ActivityLog for stage changes and new feedback this week
  let activityLogs: any[] = [];
  let newFeedback: any[] = [];
  try {
    const [logs, fb] = await Promise.all([
      db.activityLog.findMany({
        where: {
          projectId: project.id,
          action: 'stage_changed',
          createdAt: { gte: range.start, lt: range.end },
        },
        select: {
          feedbackId: true,
          details: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'asc' },
      }),
      db.feedback.findMany({
        where: {
          projectId: project.id,
          createdAt: { gte: range.start, lt: range.end },
        },
        select: {
          id: true,
          responses: true,
        },
        orderBy: { createdAt: 'asc' },
        take: 50,
      }),
    ]);
    activityLogs = logs;
    newFeedback = fb;
  } catch (err) {
    console.error('Weekly summary DB query failed:', err);
    return new Response(
      'Quiet week — check back soon for updates!',
      { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
    );
  }

  // Deduplicate: use the LAST stage change per feedback item (most recent state)
  const lastChangePerItem = new Map<string, { fromStage: string | null; toStage: string; text: string }>();
  for (const log of activityLogs) {
    const details = log.details as { fromStage?: string; toStage?: string; itemPreview?: string } | null;
    if (!details?.toStage) continue;
    const feedbackId = log.feedbackId || '';
    lastChangePerItem.set(feedbackId, {
      fromStage: details.fromStage || null,
      toStage: details.toStage,
      text: (details.itemPreview || '').slice(0, 200),
    });
  }

  // Categorize changes
  const shipped: ChangeItem[] = [];
  const inProgress: ChangeItem[] = [];
  const considering: ChangeItem[] = [];

  for (const change of lastChangePerItem.values()) {
    if (change.toStage === 'completed') {
      shipped.push(change);
    } else if (change.toStage === 'working') {
      inProgress.push(change);
    } else if (change.toStage === 'pondering' || change.toStage === 'asking') {
      considering.push(change);
    }
  }

  // New submissions (exclude ones that already appear in stage changes)
  const changedIds = new Set(lastChangePerItem.keys());
  const newSubmissions = newFeedback
    .filter((f) => !changedIds.has(f.id))
    .map((f) => ((f.responses as { primary?: string } | null)?.primary || '').slice(0, 200))
    .filter((text) => text.length > 0);

  const hasActivity = shipped.length > 0 || inProgress.length > 0 || considering.length > 0 || newSubmissions.length > 0;

  // Empty week — return static message without calling AI
  if (!hasActivity) {
    return new Response(
      'Quiet week — nothing new to report, but we\'ll have updates soon!',
      {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      },
    );
  }

  // No API key — return raw bullet points without AI
  if (!client) {
    const dataSection = buildPrompt(project.name, shipped, inProgress, considering, newSubmissions);
    return new Response(
      `Here\'s what happened this week:\n${dataSection}`,
      {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      },
    );
  }

  const dataSection = buildPrompt(project.name, shipped, inProgress, considering, newSubmissions);
  const userMessage = `Write a weekly update summary for the project "${project.name}". Here is what happened this week:\n${dataSection}`;

  try {
    const stream = client.messages.stream({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMessage }],
    });

    const fallbackText = `Here's what happened this week:\n${dataSection}`;
    const encoder = new TextEncoder();
    let sentAnyText = false;

    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            if (
              chunk.type === 'content_block_delta' &&
              chunk.delta.type === 'text_delta'
            ) {
              sentAnyText = true;
              controller.enqueue(encoder.encode(chunk.delta.text));
            }
          }
          controller.close();
        } catch (err) {
          console.error('Weekly summary stream error mid-flight:', err);
          // If we haven't sent any text yet, send fallback; otherwise close gracefully
          if (!sentAnyText) {
            controller.enqueue(encoder.encode(fallbackText));
          }
          controller.close();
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
    console.error('Weekly summary AI stream failed:', err);
    // Fall back to raw text instead of erroring
    return new Response(
      `Here's what happened this week:\n${dataSection}`,
      {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      },
    );
  }
}
