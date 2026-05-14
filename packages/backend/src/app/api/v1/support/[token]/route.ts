import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RateLimiter } from '@/lib/rate-limit';
import { getCategoryEmoji } from '@/lib/email';

const limiter = new RateLimiter(30, 60_000);

export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const ip = req.headers.get('x-forwarded-for') || req.ip || 'unknown';
  if (!limiter.check(ip)) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const { token } = await params;

  const feedback = await db.feedback.findUnique({
    where: { replyToken: token },
    include: {
      comments: {
        where: { visibleToSubmitter: true },
        orderBy: { createdAt: 'asc' },
      },
      subscriptions: true,
    },
  });

  if (!feedback) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const originalMessage = (feedback.responses as any)?.primary || '';
  const subscriberName = feedback.subscriptions[0]?.name || feedback.subscriptions[0]?.email || 'User';

  const thread = feedback.comments.map((c) => {
    // If the comment author matches a subscriber name/email, it's a user reply
    const isSubscriber = feedback.subscriptions.some(
      (s) => s.name === c.author || s.email === c.author,
    );
    return {
      author: c.author,
      body: c.body,
      createdAt: c.createdAt.toISOString(),
      isTeam: !isSubscriber,
    };
  });

  return NextResponse.json({
    category: feedback.supportCategory || null,
    categoryEmoji: getCategoryEmoji(feedback.supportCategory),
    originalMessage,
    createdAt: feedback.createdAt.toISOString(),
    thread,
  });
}
