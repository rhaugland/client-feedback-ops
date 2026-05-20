import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { decryptToken, encryptToken } from '@/lib/gmail/crypto';
import { refreshAccessToken, sendReply } from '@/lib/outlook/client';

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const { feedbackId, body: replyBody, cc } = body as {
    feedbackId: string;
    body: string;
    cc?: string[];
  };

  if (!feedbackId || !replyBody?.trim()) {
    return NextResponse.json({ error: 'feedbackId and body are required' }, { status: 400 });
  }

  // Get feedback + verify it's an email type
  const feedback = await db.feedback.findUnique({ where: { id: feedbackId } });
  if (!feedback || feedback.type !== 'email') {
    return NextResponse.json({ error: 'Feedback item not found or not an email' }, { status: 404 });
  }

  // Get Outlook account
  const outlookAccount = await db.outlookAccount.findUnique({ where: { userId: session.userId } });
  if (!outlookAccount || !outlookAccount.connected) {
    return NextResponse.json({ error: 'Outlook not connected' }, { status: 400 });
  }

  // Refresh token if needed
  let accessToken: string;
  if (outlookAccount.expiresAt.getTime() < Date.now() + 5 * 60 * 1000) {
    const refreshToken = decryptToken(outlookAccount.refreshToken);
    const refreshed = await refreshAccessToken(
      refreshToken,
      process.env.MICROSOFT_CLIENT_ID!,
      process.env.MICROSOFT_CLIENT_SECRET!,
    );
    accessToken = refreshed.accessToken;
    await db.outlookAccount.update({
      where: { id: outlookAccount.id },
      data: {
        accessToken: encryptToken(refreshed.accessToken),
        expiresAt: refreshed.expiresAt,
      },
    });
  } else {
    accessToken = decryptToken(outlookAccount.accessToken);
  }

  const metadata = feedback.metadata as any;

  // Find the original inbound Outlook message to reply to
  const originalMsg = await db.emailMessage.findFirst({
    where: { feedbackId, direction: 'inbound', outlookMessageId: { not: null } },
    orderBy: { createdAt: 'desc' },
  });

  if (!originalMsg?.outlookMessageId) {
    return NextResponse.json({ error: 'No Outlook message found to reply to' }, { status: 400 });
  }

  // Send reply via Graph API
  await sendReply(accessToken, originalMsg.outlookMessageId, replyBody.trim(), cc);

  // Record outbound message (Graph reply API doesn't return the sent message ID,
  // so we generate a placeholder — it will be deduped on next sync by conversationId)
  await db.emailMessage.create({
    data: {
      outlookAccountId: outlookAccount.id,
      outlookMessageId: `outbound-${Date.now()}-${feedbackId}`,
      outlookThreadId: metadata.conversationId || null,
      feedbackId: feedback.id,
      direction: 'outbound',
    },
  });

  // Add as comment on the feedback item
  const user = await db.user.findUnique({ where: { id: session.userId } });
  await db.comment.create({
    data: {
      feedbackId: feedback.id,
      author: user?.name || outlookAccount.email,
      body: replyBody.trim(),
      visibleToSubmitter: true,
    },
  });

  return NextResponse.json({ sent: true });
}
