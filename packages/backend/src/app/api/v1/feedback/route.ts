import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RateLimiter } from '@/lib/rate-limit';
import { IdempotencyStore } from '@/lib/idempotency';
import { categorizeFeedback } from '@/lib/ai/categorize';
import { extractTags } from '@/lib/ai/tag';
import { findOrCreateCluster } from '@/lib/ai/dedup';
import { dispatchWebhooks } from '@/lib/webhook';

const limiter = new RateLimiter(10, 60_000);
const idempotency = new IdempotencyStore(300_000);

export async function POST(req: Request) {
  // Rate limiting by IP
  const ip = req.headers.get('x-forwarded-for') ?? 'unknown';
  if (!limiter.check(ip)) {
    return NextResponse.json(null, { status: 429 });
  }

  // API key authentication
  const apiKey = req.headers.get('x-api-key');
  if (!apiKey) {
    return NextResponse.json({ error: 'Missing API key' }, { status: 401 });
  }

  const project = await db.project.findUnique({
    where: { apiKeyPublic: apiKey },
  });
  if (!project) {
    return NextResponse.json({ error: 'Invalid API key' }, { status: 401 });
  }

  // Validate request body
  const body = await req.json();
  if (!body.sentiment || !body.responses) {
    return NextResponse.json(
      { error: 'sentiment and responses required' },
      { status: 400 }
    );
  }

  // Idempotency check
  const idempotencyKey = req.headers.get('x-idempotency-key');
  if (idempotencyKey && idempotency.isDuplicate(idempotencyKey)) {
    return NextResponse.json({ status: 'duplicate' }, { status: 202 });
  }

  // Persist feedback
  const feedback = await db.feedback.create({
    data: {
      projectId: project.id,
      sentiment: body.sentiment,
      responses: body.responses,
      metadata: body.metadata ?? {},
      screenshotUrl: body.screenshotUrl,
      idempotencyKey,
    },
  });

  // Fire-and-forget: AI processing + webhooks (wired in Backend Task 11)
  processAsync(
    project.id,
    feedback.id,
    project.webhookUrls,
    project.apiKeySecret
  );

  return NextResponse.json({ id: feedback.id }, { status: 202 });
}

async function processAsync(projectId: string, feedbackId: string, webhookUrls: any, apiKeySecret: string) {
  try {
    const feedback = await db.feedback.findUnique({ where: { id: feedbackId } });
    if (!feedback) return;

    const text = (feedback.responses as any).primary || '';
    if (!text) return;

    let category: string | undefined;
    let tagNames: string[] = [];

    // AI processing — skipped entirely if ANTHROPIC_API_KEY is not set
    if (process.env.ANTHROPIC_API_KEY) {
      // 1. Categorize
      category = await categorizeFeedback(text);
      await db.feedback.update({ where: { id: feedbackId }, data: { category } });

      // 2. Tag
      tagNames = await extractTags(text);
      for (const name of tagNames) {
        const tag = await db.tag.upsert({
          where: { projectId_name: { projectId, name } },
          create: { projectId, name, feedbackCount: 1 },
          update: { feedbackCount: { increment: 1 } },
        });
        await db.feedbackTag.create({ data: { feedbackId, tagId: tag.id } });
      }

      // 3. Dedup
      await findOrCreateCluster(projectId, feedbackId, text);
    }

    // 4. Webhooks (always run if configured, regardless of AI)
    const urls = (webhookUrls as string[]) || [];
    if (urls.length > 0) {
      const payload = { event: 'feedback.created', feedback: { id: feedbackId, category, tags: tagNames } };
      await dispatchWebhooks(urls, payload, apiKeySecret);
    }
  } catch (err) {
    console.error('Async processing failed for feedback', feedbackId, err);
  }
}
