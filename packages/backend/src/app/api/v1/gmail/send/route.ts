// packages/backend/src/app/api/v1/gmail/send/route.ts
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { decryptToken, encryptToken } from '@/lib/gmail/crypto';
import { refreshAccessToken, sendMessage } from '@/lib/gmail/client';
import { buildReplyRfc2822 } from '@/lib/gmail/parse';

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

  // Get Gmail account
  const gmailAccount = await db.gmailAccount.findUnique({ where: { userId: session.userId } });
  if (!gmailAccount || !gmailAccount.connected) {
    return NextResponse.json({ error: 'Gmail not connected' }, { status: 400 });
  }

  // Refresh token if needed
  let accessToken: string;
  if (gmailAccount.expiresAt.getTime() < Date.now() + 5 * 60 * 1000) {
    const refreshToken = decryptToken(gmailAccount.refreshToken);
    const refreshed = await refreshAccessToken(
      refreshToken,
      process.env.GOOGLE_CLIENT_ID!,
      process.env.GOOGLE_CLIENT_SECRET!,
    );
    accessToken = refreshed.accessToken;
    await db.gmailAccount.update({
      where: { id: gmailAccount.id },
      data: {
        accessToken: encryptToken(refreshed.accessToken),
        expiresAt: refreshed.expiresAt,
      },
    });
  } else {
    accessToken = decryptToken(gmailAccount.accessToken);
  }

  // Get user info for From header
  const user = await db.user.findUnique({ where: { id: session.userId } });
  const metadata = feedback.metadata as any;

  // Build the reply
  const originalCc = metadata.cc || '';
  const mergedCc = cc?.length ? cc.join(', ') : originalCc;

  const subject = metadata.subject?.startsWith('Re:')
    ? metadata.subject
    : `Re: ${metadata.subject || 'No subject'}`;

  const rfc2822 = buildReplyRfc2822({
    to: metadata.from,
    cc: mergedCc || undefined,
    from: `${user?.name || gmailAccount.email} <${gmailAccount.email}>`,
    subject,
    inReplyTo: metadata.messageId || '',
    body: replyBody,
    originalBody: (feedback.responses as any).primary || '',
    originalFrom: metadata.from,
    originalDate: metadata.date || feedback.createdAt.toISOString(),
  });

  // Send via Gmail API
  const sent = await sendMessage(accessToken, rfc2822, metadata.gmailThreadId);

  // Record the outbound message
  await db.emailMessage.create({
    data: {
      gmailAccountId: gmailAccount.id,
      gmailMessageId: sent.id,
      gmailThreadId: sent.threadId,
      feedbackId: feedback.id,
      direction: 'outbound',
    },
  });

  // Add as comment on the feedback item
  await db.comment.create({
    data: {
      feedbackId: feedback.id,
      author: user?.name || gmailAccount.email,
      body: replyBody,
      visibleToSubmitter: true,
    },
  });

  return NextResponse.json({ sent: true, gmailMessageId: sent.id });
}
