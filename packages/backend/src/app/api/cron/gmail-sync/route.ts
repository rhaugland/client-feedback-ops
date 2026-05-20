import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { decryptToken, encryptToken } from '@/lib/gmail/crypto';
import { refreshAccessToken, fetchMessages } from '@/lib/gmail/client';
import { processNewMessages, syncStateToGmail } from '@/lib/gmail/sync';

export const maxDuration = 60;

export async function POST(req: Request) {
  // Verify cron secret (Vercel sets this header for cron jobs)
  const authHeader = req.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  const isManualTrigger = req.headers.get('x-manual-trigger') === 'true';

  if (!isManualTrigger && cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // One-time cleanup: re-strip HTML from email bodies that contain CSS artifacts
  const emailItems = await db.feedback.findMany({
    where: { type: 'email' },
    select: { id: true, responses: true },
  });
  for (const item of emailItems) {
    const body = (item.responses as { primary: string })?.primary || '';
    if (body.includes('@font-face') || body.includes('<style') || body.includes('font-family:')) {
      const cleaned = body
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<head[^>]*>[\s\S]*?<\/head>/gi, '')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>/gi, '\n')
        .replace(/<\/div>/gi, '\n')
        .replace(/<\/tr>/gi, '\n')
        .replace(/<\/li>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      await db.feedback.update({
        where: { id: item.id },
        data: { responses: { primary: cleaned } },
      });
    }
  }

  const accounts = await db.gmailAccount.findMany({ where: { connected: true } });

  const results: { email: string; processed: number; error?: string }[] = [];

  for (const account of accounts) {
    try {
      let accessToken: string;

      // Refresh token if needed (within 5 min of expiry)
      if (account.expiresAt.getTime() < Date.now() + 5 * 60 * 1000) {
        const refreshToken = decryptToken(account.refreshToken);
        const refreshed = await refreshAccessToken(
          refreshToken,
          process.env.GOOGLE_CLIENT_ID!,
          process.env.GOOGLE_CLIENT_SECRET!,
        );
        accessToken = refreshed.accessToken;
        await db.gmailAccount.update({
          where: { id: account.id },
          data: {
            accessToken: encryptToken(refreshed.accessToken),
            expiresAt: refreshed.expiresAt,
          },
        });
      } else {
        accessToken = decryptToken(account.accessToken);
      }

      // Build query: all inbox messages since last sync
      const sinceEpoch = account.lastSyncAt
        ? Math.floor(account.lastSyncAt.getTime() / 1000)
        : Math.floor((Date.now() - 7 * 24 * 60 * 60 * 1000) / 1000);

      const query = `in:inbox after:${sinceEpoch}`;
      const { messageIds } = await fetchMessages(accessToken, {
        query,
        maxResults: account.lastSyncAt ? 50 : 100,
      });

      const processed = await processNewMessages(account, messageIds, accessToken);

      // Push state changes back to Gmail
      await syncStateToGmail(account, accessToken);

      // Update lastSyncAt
      await db.gmailAccount.update({
        where: { id: account.id },
        data: { lastSyncAt: new Date() },
      });

      results.push({ email: account.email, processed });
    } catch (err: any) {
      console.error(`[gmail-sync] Error syncing ${account.email}:`, err);

      // If token is revoked, mark account disconnected
      if (err.message?.includes('invalid_grant') || err.message?.includes('Token has been revoked')) {
        await db.gmailAccount.update({
          where: { id: account.id },
          data: { connected: false },
        });
      }

      results.push({ email: account.email, processed: 0, error: err.message });
    }
  }

  return NextResponse.json({ synced: results });
}
