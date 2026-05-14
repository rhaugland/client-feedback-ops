import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RateLimiter } from '@/lib/rate-limit';
import { getCategoryEmoji, notifyTeamOfUserReply } from '@/lib/email';

const limiter = new RateLimiter(5, 60_000);

export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const ip = req.headers.get('x-forwarded-for') || req.ip || 'unknown';
  if (!limiter.check(ip)) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const { token } = await params;
  const body = await req.json();
  const replyBody = (body.body || '').trim();

  if (!replyBody) {
    return NextResponse.json({ error: 'body is required' }, { status: 400 });
  }

  const feedback = await db.feedback.findUnique({
    where: { replyToken: token },
    include: {
      subscriptions: true,
      project: {
        include: {
          members: {
            include: { user: true },
          },
        },
      },
    },
  });

  if (!feedback) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  // Determine author from subscription or fallback to "User"
  const subscriber = feedback.subscriptions[0];
  const author = subscriber?.name || subscriber?.email || 'User';

  await db.comment.create({
    data: {
      feedbackId: feedback.id,
      author,
      body: replyBody,
      visibleToSubmitter: true,
    },
  });

  // Notify project team members
  const teamEmails = feedback.project.members.map((m) => m.user.email);
  const originalMessage = (feedback.responses as any)?.primary || '';
  const emoji = getCategoryEmoji(feedback.supportCategory);

  notifyTeamOfUserReply(
    teamEmails,
    author,
    replyBody,
    emoji,
    originalMessage,
    feedback.id,
  ).catch((err) => console.error('Team notification email failed:', err));

  return NextResponse.json({ ok: true });
}
