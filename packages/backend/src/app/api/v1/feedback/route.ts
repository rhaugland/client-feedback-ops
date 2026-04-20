import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RateLimiter } from '@/lib/rate-limit';
import { IdempotencyStore } from '@/lib/idempotency';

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

async function processAsync(
  _projectId: string,
  _feedbackId: string,
  _webhookUrls: any,
  _apiKeySecret: string
) {
  // Will be wired in Backend Task 11
}
