import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { decryptToken, encryptToken } from '@/lib/gmail/crypto';
import { refreshAccessToken, fetchMessages } from '@/lib/gmail/client';

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Force cleanup orphans and reset lastSyncAt
  const deleted = await db.$executeRaw`
    DELETE FROM "EmailMessage"
    WHERE "feedbackId" NOT IN (SELECT id FROM "Feedback")
  `;

  await db.gmailAccount.updateMany({
    where: { userId: session.userId },
    data: { lastSyncAt: null },
  });

  return NextResponse.json({ orphansDeleted: deleted, lastSyncAtReset: true });
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const gmailAccount = await db.gmailAccount.findUnique({ where: { userId: session.userId } });
  if (!gmailAccount) return NextResponse.json({ error: 'No Gmail account' });

  // Check EmailMessage count
  const emailMessageCount = await db.emailMessage.count();
  const gmailEmailMessages = await db.emailMessage.count({ where: { gmailMessageId: { not: null } } });

  // Check Feedback email count
  const emailFeedbackCount = await db.feedback.count({ where: { type: 'email' } });

  // Try to fetch messages from Gmail
  let accessToken: string;
  try {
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
  } catch (err: any) {
    return NextResponse.json({ error: 'Token error', message: err.message });
  }

  const sinceEpoch = gmailAccount.lastSyncAt
    ? Math.floor(gmailAccount.lastSyncAt.getTime() / 1000)
    : Math.floor((Date.now() - 7 * 24 * 60 * 60 * 1000) / 1000);

  const query = `in:inbox after:${sinceEpoch}`;

  let fetchResult;
  try {
    fetchResult = await fetchMessages(accessToken, {
      query,
      maxResults: gmailAccount.lastSyncAt ? 50 : 100,
    });
  } catch (err: any) {
    fetchResult = { error: err.message };
  }

  return NextResponse.json({
    account: {
      email: gmailAccount.email,
      connected: gmailAccount.connected,
      lastSyncAt: gmailAccount.lastSyncAt,
    },
    db: {
      emailMessageCount,
      gmailEmailMessages,
      emailFeedbackCount,
    },
    gmail: {
      query,
      sinceEpoch: new Date(sinceEpoch * 1000).toISOString(),
      result: fetchResult,
    },
  });
}
