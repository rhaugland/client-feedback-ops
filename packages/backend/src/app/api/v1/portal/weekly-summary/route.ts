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

const SENTIMENT_LABELS: Record<number, string> = { 1: '\u{1F624}', 2: '\u{1F615}', 3: '\u{1F610}', 4: '\u{1F642}', 5: '\u{1F60D}' };

function buildPrompt(
  projectName: string,
  shipped: ChangeItem[],
  inProgress: ChangeItem[],
  considering: ChangeItem[],
  newSubmissions: string[],
  queueCount: number,
  sentimentCounts: Record<number, number>,
  totalFeedbackThisWeek: number,
): string {
  let dataSection = '';

  if (shipped.length > 0) {
    dataSection += '\nCOMPLETED THIS WEEK:\n';
    dataSection += shipped.map((i) => `- ${i.text}`).join('\n');
  }
  if (inProgress.length > 0) {
    dataSection += '\nIN PROGRESS:\n';
    dataSection += inProgress.map((i) => `- ${i.text}`).join('\n');
  }
  if (considering.length > 0) {
    dataSection += '\nUNDER REVIEW:\n';
    dataSection += considering.map((i) => `- ${i.text}`).join('\n');
  }
  if (newSubmissions.length > 0) {
    dataSection += '\nNEW IN QUEUE:\n';
    dataSection += newSubmissions.map((s) => `- ${s}`).join('\n');
  }
  if (queueCount > 0) {
    dataSection += `\nTOTAL ITEMS IN QUEUE: ${queueCount}`;
  }
  const sentimentEntries = Object.entries(sentimentCounts).filter(([, count]) => count > 0);
  if (sentimentEntries.length > 0 && totalFeedbackThisWeek > 0) {
    dataSection += `\nUSER SENTIMENT THIS WEEK (${totalFeedbackThisWeek} responses): `;
    dataSection += sentimentEntries
      .sort(([a], [b]) => Number(b) - Number(a))
      .map(([s, count]) => `${SENTIMENT_LABELS[Number(s)] || s} x${count}`)
      .join(', ');
  }

  return dataSection;
}

const SYSTEM_PROMPT = `You are writing a weekly progress update for a client who wants to know what their agency team is doing. This is their portal — they want to feel informed, not overwhelmed.

Rules:
- Write in "we" voice, speaking as the team to the client
- Use simple, warm language. No jargon. Say "finished", "working on", "looking into" — not "deployed", "implemented", "resolved"
- Structure the update with these bold headers (only include sections that have items):
  **Completed this week** — what got done
  **In progress** — what's actively being worked on
  **Coming up** — what's been triaged or is under review
  **Your users this week** — sentiment snapshot (use the emoji counts naturally, like "Most feedback was positive — 8 happy, 2 neutral")
  **Queue status** — one line like "4 items in the queue"
- Start with 1-2 sentences summarizing the week's progress at a high level
- Each bullet should be ONE clear sentence
- Do NOT mention feedback IDs, categories, internal stages, or technical labels
- Do NOT add introductions, sign-offs, or greetings
- Keep it concise. The client wants a quick pulse, not an essay.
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

  // Query stage changes, new feedback, current queue state, and sentiment
  let activityLogs: any[] = [];
  let newFeedback: any[] = [];
  let queueCount = 0;
  let sentimentCounts: Record<number, number> = {};
  try {
    const [logs, fb, queue, allFeedbackThisWeek] = await Promise.all([
      db.activityLog.findMany({
        where: {
          projectId: project.id,
          action: 'stage_changed',
          createdAt: { gte: range.start, lt: range.end },
        },
        select: { feedbackId: true, details: true, createdAt: true },
        orderBy: { createdAt: 'asc' },
      }),
      db.feedback.findMany({
        where: {
          projectId: project.id,
          createdAt: { gte: range.start, lt: range.end },
        },
        select: { id: true, responses: true, sentiment: true },
        orderBy: { createdAt: 'asc' },
        take: 50,
      }),
      db.feedback.count({
        where: {
          projectId: project.id,
          stage: { in: ['working', 'pondering'] },
          OR: [{ status: null }, { status: { notIn: ['delete'] } }],
        },
      }),
      db.feedback.findMany({
        where: {
          projectId: project.id,
          createdAt: { gte: range.start, lt: range.end },
          sentiment: { gt: 0 },
        },
        select: { sentiment: true },
      }),
    ]);
    activityLogs = logs;
    newFeedback = fb;
    queueCount = queue;
    for (const f of allFeedbackThisWeek) {
      sentimentCounts[f.sentiment] = (sentimentCounts[f.sentiment] || 0) + 1;
    }
  } catch (err) {
    console.error('Weekly summary DB query failed:', err);
    return new Response(
      'Quiet week — check back soon for updates!',
      { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
    );
  }

  // Deduplicate: use the LAST stage change per feedback item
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

  const totalFeedbackThisWeek = newFeedback.length;
  const hasActivity = shipped.length > 0 || inProgress.length > 0 || considering.length > 0 || newSubmissions.length > 0 || totalFeedbackThisWeek > 0;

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

  // No API key — return well-formatted markdown without AI
  if (!client) {
    let fallback = '';
    if (shipped.length > 0) {
      fallback += '**Completed this week**\n' + shipped.map((i) => `- ${i.text}`).join('\n') + '\n\n';
    }
    if (inProgress.length > 0) {
      fallback += '**In progress**\n' + inProgress.map((i) => `- ${i.text}`).join('\n') + '\n\n';
    }
    if (considering.length > 0) {
      fallback += '**Coming up**\n' + considering.map((i) => `- ${i.text}`).join('\n') + '\n\n';
    }
    if (newSubmissions.length > 0) {
      fallback += '**New in queue**\n' + newSubmissions.map((s) => `- ${s}`).join('\n') + '\n\n';
    }
    const sentimentEntries = Object.entries(sentimentCounts).filter(([, c]) => c > 0);
    if (sentimentEntries.length > 0) {
      const emojiLine = sentimentEntries
        .sort(([a], [b]) => Number(b) - Number(a))
        .map(([s, c]) => `${SENTIMENT_LABELS[Number(s)] || s} ${c}`)
        .join('  ');
      fallback += `[sentiment]${emojiLine}[/sentiment]\n\n`;
    }
    if (queueCount > 0) {
      fallback += `[stat]${queueCount} item${queueCount !== 1 ? 's' : ''} in the queue[/stat]\n`;
    }
    if (!fallback.trim()) fallback = 'Quiet week — nothing new to report, but we\'ll have updates soon!';
    return new Response(fallback, { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }

  const dataSection = buildPrompt(project.name, shipped, inProgress, considering, newSubmissions, queueCount, sentimentCounts, totalFeedbackThisWeek);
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
