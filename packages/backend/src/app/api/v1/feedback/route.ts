import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RateLimiter } from '@/lib/rate-limit';
import { IdempotencyStore } from '@/lib/idempotency';
import { categorizeFeedback } from '@/lib/ai/categorize';
import { extractTags } from '@/lib/ai/tag';
import { findOrCreateCluster } from '@/lib/ai/dedup';
import { triageFeedback } from '@/lib/ai/triage';
import { classifyDomain } from '@/lib/ai/domain';
import { autoAssign } from '@/lib/auto-assign';
import { dispatchWebhooks } from '@/lib/webhook';
import { notifySlackNewFeedback } from '@/lib/slack';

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

  const VALID_SUPPORT_CATEGORIES = ['who', 'what', 'where', 'when', 'why', 'how'] as const;
  type SupportCategory = typeof VALID_SUPPORT_CATEGORIES[number];

  const VALID_TYPES = ['feedback', 'support', 'fanmail'] as const;
  const type = VALID_TYPES.includes(body.type) ? body.type : 'feedback';

  if (type === 'support') {
    if (!body.supportCategory || !VALID_SUPPORT_CATEGORIES.includes(body.supportCategory)) {
      return NextResponse.json(
        { error: 'supportCategory is required for support type and must be one of: who, what, where, when, why, how' },
        { status: 400 }
      );
    }
  }

  // Idempotency check
  const idempotencyKey = req.headers.get('x-idempotency-key');
  if (idempotencyKey && idempotency.isDuplicate(idempotencyKey)) {
    return NextResponse.json({ status: 'duplicate' }, { status: 202 });
  }

  const replyToken = crypto.randomUUID();

  // Persist feedback
  const feedback = await db.feedback.create({
    data: {
      projectId: project.id,
      sentiment: body.sentiment,
      responses: body.responses,
      metadata: body.metadata ?? {},
      screenshotUrl: body.screenshotUrl,
      imageAnalysis: body.imageAnalysis,
      idempotencyKey,
      type,
      supportCategory: type === 'support' ? (body.supportCategory as SupportCategory) : undefined,
      replyToken,
    },
  });

  // Fire-and-forget: AI processing + webhooks + Slack
  processAsync(
    project.id,
    feedback.id,
    project.webhookUrls,
    project.apiKeySecret,
    type,
    project.slackWebhookUrl,
    project.name,
  );

  return NextResponse.json({ id: feedback.id, replyToken }, { status: 202 });
}

async function processAsync(projectId: string, feedbackId: string, webhookUrls: any, apiKeySecret: string, type: 'feedback' | 'support' = 'feedback', slackWebhookUrl?: string | null, projectName?: string) {
  try {
    const feedback = await db.feedback.findUnique({ where: { id: feedbackId } });
    if (!feedback) return;

    const text = (feedback.responses as any).primary || '';
    if (!text) return;

    let category: string | undefined;
    let tagNames: string[] = [];

    // AI processing — each function checks for a configured provider internally
    {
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

      // 3. Dedup — skipped for support requests (each is a unique conversation)
      if (type !== 'support') {
        await findOrCreateCluster(projectId, feedbackId, text);
      }

      // 4. AI Triage — classify difficulty, risk, and agent-codeability
      const triage = await triageFeedback(text, type, projectId);
      await db.feedback.update({
        where: { id: feedbackId },
        data: {
          aiDifficulty: triage.difficulty,
          aiRisk: triage.risk,
          aiAgentCodeable: triage.agentCodeable,
          aiReasoning: triage.reasoning,
        },
      });

      // 5. Domain classification + auto-assign
      const domain = await classifyDomain(text, projectId);
      await autoAssign(projectId, feedbackId, domain);
    }

    // 6. Webhooks (always run if configured, regardless of AI)
    const urls = (webhookUrls as string[]) || [];
    if (urls.length > 0) {
      const payload = { event: 'feedback.created', feedback: { id: feedbackId, category, tags: tagNames } };
      await dispatchWebhooks(urls, payload, apiKeySecret);
    }

    // 7. Slack notification
    if (slackWebhookUrl) {
      const submitterEmail = await db.subscription.findFirst({
        where: { feedbackId },
        select: { email: true },
      });
      notifySlackNewFeedback(
        slackWebhookUrl,
        projectName || 'Unknown',
        type,
        text,
        category || null,
        feedback.sentiment,
        submitterEmail?.email || null,
      ).catch((err) => console.error('Slack notification failed:', err));
    }
  } catch (err) {
    console.error('Async processing failed for feedback', feedbackId, err);
  }
}
