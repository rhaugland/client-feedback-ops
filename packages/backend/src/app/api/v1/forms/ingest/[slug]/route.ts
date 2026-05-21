import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RateLimiter } from '@/lib/rate-limit';
import { categorizeFeedback } from '@/lib/ai/categorize';
import { extractTags } from '@/lib/ai/tag';
import { triageFeedback } from '@/lib/ai/triage';
import { dispatchWebhooks } from '@/lib/webhook';
import { notifySlackNewFeedback } from '@/lib/slack';

const limiter = new RateLimiter(30, 60_000);

const COMMON_MESSAGE_KEYS = ['message', 'body', 'text', 'feedback', 'comment', 'description', 'content', 'details'];
const COMMON_EMAIL_KEYS = ['email', 'email_address', 'emailAddress', 'mail', 'e-mail'];
const COMMON_NAME_KEYS = ['name', 'full_name', 'fullName', 'first_name', 'firstName', 'username', 'sender'];

function findValue(obj: Record<string, unknown>, keys: string[]): string | undefined {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'string' && val.trim()) return val.trim();
  }
  const lowerMap = new Map(Object.entries(obj).map(([k, v]) => [k.toLowerCase(), v]));
  for (const key of keys) {
    const val = lowerMap.get(key.toLowerCase());
    if (typeof val === 'string' && val.trim()) return val.trim();
  }
  return undefined;
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!limiter.check(ip)) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const { slug } = await params;

  const form = await db.form.findUnique({
    where: { slug },
    include: {
      project: {
        select: {
          id: true,
          name: true,
          webhookUrls: true,
          apiKeySecret: true,
          slackWebhookUrl: true,
        },
      },
    },
  });

  if (!form) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (form.status === 'disabled') {
    return NextResponse.json({ error: 'This form is no longer accepting responses' }, { status: 410 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!body || typeof body !== 'object' || Object.keys(body).length === 0) {
    return NextResponse.json({ error: 'Empty payload' }, { status: 400 });
  }

  const submitterEmail = findValue(body as Record<string, unknown>, COMMON_EMAIL_KEYS);
  const submitterName = findValue(body as Record<string, unknown>, COMMON_NAME_KEYS);
  const message = findValue(body as Record<string, unknown>, COMMON_MESSAGE_KEYS);

  const fieldValues: Record<string, string> = {};
  for (const [key, value] of Object.entries(body)) {
    if (typeof value === 'string' || typeof value === 'number') {
      fieldValues[key] = String(value);
    }
  }

  let primary: string;
  if (message) {
    primary = message;
    if (submitterName) primary = `From: ${submitterName}\n${primary}`;
    if (submitterEmail) primary = `Email: ${submitterEmail}\n${primary}`;
  } else {
    primary = Object.entries(fieldValues)
      .map(([key, value]) => `${key}: ${value}`)
      .join('\n');
  }

  if (!primary.trim()) {
    return NextResponse.json({ error: 'No usable content in payload' }, { status: 400 });
  }

  const category = form.type === 'contact' ? 'contact_form' : 'survey';

  const feedback = await db.feedback.create({
    data: {
      projectId: form.project.id,
      sentiment: 3,
      type: 'feedback',
      category,
      responses: { primary, fields: fieldValues },
      metadata: {
        formId: form.id,
        formSlug: form.slug,
        formName: form.name,
        source: 'webhook',
        submitterEmail: submitterEmail || undefined,
        submitterName: submitterName || undefined,
      },
    },
  });

  if (submitterEmail) {
    await db.subscription.upsert({
      where: { feedbackId_email: { feedbackId: feedback.id, email: submitterEmail } },
      create: {
        feedbackId: feedback.id,
        email: submitterEmail,
        name: submitterName || submitterEmail,
      },
      update: {},
    });
  }

  processWebhookAsync(
    form.project.id,
    feedback.id,
    primary,
    category,
    form.project.webhookUrls,
    form.project.apiKeySecret,
    form.project.slackWebhookUrl,
    form.project.name,
    submitterEmail,
  ).catch((err) => console.error('Webhook ingest async processing failed:', err));

  return NextResponse.json({ success: true, feedbackId: feedback.id });
}

async function processWebhookAsync(
  projectId: string,
  feedbackId: string,
  text: string,
  category: string,
  webhookUrls: unknown,
  apiKeySecret: string,
  slackWebhookUrl: string | null,
  projectName: string,
  submitterEmail?: string,
) {
  try {
    if (!text) return;

    let aiCategory: string | undefined;
    let tagNames: string[] = [];

    if (process.env.ANTHROPIC_API_KEY) {
      aiCategory = await categorizeFeedback(text);
      await db.feedback.update({ where: { id: feedbackId }, data: { category: aiCategory || category } });

      tagNames = await extractTags(text);
      for (const name of tagNames) {
        const tag = await db.tag.upsert({
          where: { projectId_name: { projectId, name } },
          create: { projectId, name, feedbackCount: 1 },
          update: { feedbackCount: { increment: 1 } },
        });
        await db.feedbackTag.create({ data: { feedbackId, tagId: tag.id } });
      }

      const triage = await triageFeedback(text, 'feedback', projectId);
      await db.feedback.update({
        where: { id: feedbackId },
        data: {
          aiDifficulty: triage.difficulty,
          aiRisk: triage.risk,
          aiAgentCodeable: triage.agentCodeable,
          aiReasoning: triage.reasoning,
        },
      });
    }

    const urls = (webhookUrls as string[]) || [];
    if (urls.length > 0) {
      const payload = { event: 'feedback.created', feedback: { id: feedbackId, category: aiCategory || category, tags: tagNames, source: 'webhook_ingest' } };
      await dispatchWebhooks(urls, payload, apiKeySecret);
    }

    if (slackWebhookUrl) {
      notifySlackNewFeedback(slackWebhookUrl, projectName, 'feedback', text, aiCategory || category, 3, submitterEmail || null)
        .catch((err) => console.error('Slack notification failed:', err));
    }
  } catch (err) {
    console.error('Async processing failed for webhook ingest', feedbackId, err);
  }
}
