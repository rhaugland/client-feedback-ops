import { NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { db } from '@/lib/db';
import { RateLimiter } from '@/lib/rate-limit';

const limiter = new RateLimiter(1, 10_000); // 1 batch per 10 seconds per API key

interface ErrorReport {
  message: string;
  pageUrl: string;
  stackTrace?: string | null;
  statusCode?: number | null;
  errorType: 'js' | 'network';
  userAgent?: string | null;
  timestamp?: string | null;
}

function parseBrowserOs(userAgent: string | null | undefined): string {
  if (!userAgent) return 'Unknown';

  let browser = 'Unknown';
  let os = 'Unknown';

  // Browser detection
  if (userAgent.includes('Chrome/') && !userAgent.includes('Edg/')) {
    const match = userAgent.match(/Chrome\/(\d+)/);
    browser = match ? `Chrome ${match[1]}` : 'Chrome';
  } else if (userAgent.includes('Firefox/')) {
    const match = userAgent.match(/Firefox\/(\d+)/);
    browser = match ? `Firefox ${match[1]}` : 'Firefox';
  } else if (userAgent.includes('Safari/') && !userAgent.includes('Chrome/')) {
    const match = userAgent.match(/Version\/(\d+)/);
    browser = match ? `Safari ${match[1]}` : 'Safari';
  } else if (userAgent.includes('Edg/')) {
    const match = userAgent.match(/Edg\/(\d+)/);
    browser = match ? `Edge ${match[1]}` : 'Edge';
  }

  // OS detection
  if (userAgent.includes('Mac OS X')) {
    os = 'macOS';
  } else if (userAgent.includes('Windows NT')) {
    os = 'Windows';
  } else if (userAgent.includes('Linux')) {
    os = 'Linux';
  } else if (userAgent.includes('Android')) {
    os = 'Android';
  } else if (userAgent.includes('iOS') || userAgent.includes('iPhone') || userAgent.includes('iPad')) {
    os = 'iOS';
  }

  return `${browser} / ${os}`;
}

function generateFingerprint(message: string, pageUrl: string): string {
  return createHash('sha256').update(message + pageUrl).digest('hex');
}

export async function POST(req: Request) {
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

  // Check if monitor is enabled for this project
  if (!project.monitorEnabled) {
    return NextResponse.json({ error: 'Site monitoring not enabled for this project' }, { status: 403 });
  }

  // Rate limiting per API key
  if (!limiter.check(apiKey)) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  // Parse and validate body
  let body: { errors?: ErrorReport[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const errors = body.errors;
  if (!Array.isArray(errors)) {
    return NextResponse.json({ error: 'errors array required' }, { status: 400 });
  }

  if (errors.length > 10) {
    return NextResponse.json({ error: 'Max 10 errors per batch' }, { status: 400 });
  }

  // Filter out errors with empty or missing message
  const validErrors = errors.filter(
    (e) => e && typeof e.message === 'string' && e.message.trim() !== ''
  );

  const now = new Date();
  let received = 0;

  for (const error of validErrors) {
    const fingerprint = generateFingerprint(error.message, error.pageUrl ?? '');

    // Check for existing open error with same fingerprint
    const existing = await db.feedback.findFirst({
      where: {
        projectId: project.id,
        errorFingerprint: fingerprint,
        type: 'error',
        NOT: { status: 'delete' },
      },
    });

    if (existing) {
      // Increment occurrences and update lastSeenAt
      await db.feedback.update({
        where: { id: existing.id },
        data: {
          occurrences: { increment: 1 },
          lastSeenAt: now,
        },
      });
    } else {
      // Create new Feedback error record
      const browserOs = parseBrowserOs(error.userAgent);

      const responses = {
        primary: error.message,
        pageUrl: error.pageUrl ?? null,
        stackTrace: error.stackTrace ?? null,
        statusCode: error.statusCode ?? null,
        errorType: error.errorType ?? 'js',
        browser: browserOs,
      };

      await db.feedback.create({
        data: {
          projectId: project.id,
          type: 'error',
          sentiment: 1,
          responses,
          metadata: {},
          errorFingerprint: fingerprint,
          occurrences: 1,
          lastSeenAt: now,
        },
      });
    }

    received++;
  }

  return NextResponse.json({ received });
}
