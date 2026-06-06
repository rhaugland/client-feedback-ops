import { db } from '@/lib/db';
import { fetchMessage, modifyMessage } from './client';
import { parseGmailMessage } from './parse';

interface GmailAccountRow {
  id: string;
  userId: string;
  email: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
  historyId: string | null;
  lastSyncAt: Date | null;
  connected: boolean;
  createdAt: Date;
}

export async function processNewMessages(
  account: GmailAccountRow,
  messageIds: string[],
  accessToken: string,
): Promise<number> {
  let projectId: string | undefined;
  let processed = 0;

  for (const msgId of messageIds) {
    try {
      // Skip if already imported
      const existing = await db.emailMessage.findUnique({ where: { gmailMessageId: msgId } });
      if (existing) continue;

      const raw = await fetchMessage(accessToken, msgId);
      const parsed = parseGmailMessage(raw);

      // Lazy-load project ID
      if (!projectId) {
        const membership = await db.projectMember.findFirst({
          where: { userId: account.userId },
          orderBy: { project: { createdAt: 'asc' } },
        });
        if (!membership) {
          console.error(`[gmail-sync] No project found for user ${account.userId}`);
          return 0;
        }
        projectId = membership.projectId;
      }

      // Check if this thread already exists
      const existingThread = await db.emailMessage.findFirst({
        where: { gmailThreadId: parsed.gmailThreadId },
        select: { feedbackId: true },
      });

      if (existingThread) {
        // Add as comment to existing feedback
        await db.comment.create({
          data: {
            feedbackId: existingThread.feedbackId,
            author: parsed.from,
            body: parsed.body,
            visibleToSubmitter: true,
          },
        });

        await db.emailMessage.create({
          data: {
            gmailAccountId: account.id,
            gmailMessageId: parsed.gmailMessageId,
            gmailThreadId: parsed.gmailThreadId,
            feedbackId: existingThread.feedbackId,
            direction: 'inbound',
          },
        });
      } else {
        // Create new feedback item
        const feedback = await db.feedback.create({
          data: {
            projectId,
            type: 'email',
            sentiment: 3,
            category: parsed.subject || 'No subject',
            responses: { primary: parsed.body },
            metadata: {
              provider: 'gmail',
              from: parsed.from,
              to: parsed.to,
              cc: parsed.cc,
              subject: parsed.subject,
              gmailThreadId: parsed.gmailThreadId,
              messageId: parsed.messageId,
              attachments: parsed.attachments,
            },
            readAt: parsed.isUnread ? null : new Date(),
          },
        });

        await db.emailMessage.create({
          data: {
            gmailAccountId: account.id,
            gmailMessageId: parsed.gmailMessageId,
            gmailThreadId: parsed.gmailThreadId,
            feedbackId: feedback.id,
            direction: 'inbound',
          },
        });
      }

      processed++;
    } catch (err) {
      console.error(`[gmail-sync] Failed to process message ${msgId}:`, err);
    }
  }

  return processed;
}

export async function syncStateToGmail(
  account: GmailAccountRow,
  accessToken: string,
): Promise<void> {
  if (!account.lastSyncAt) return;

  const membership = await db.projectMember.findFirst({
    where: { userId: account.userId },
    select: { projectId: true },
  });
  if (!membership) return;

  // Items read in Isotropic since last sync -> mark read in Gmail
  const readItems = await db.feedback.findMany({
    where: {
      projectId: membership.projectId,
      type: 'email',
      readAt: { gt: account.lastSyncAt },
    },
    select: { id: true },
  });

  for (const item of readItems) {
    const emailMsg = await db.emailMessage.findFirst({
      where: { feedbackId: item.id, direction: 'inbound', gmailMessageId: { not: null } },
      orderBy: { createdAt: 'desc' },
    });
    if (emailMsg?.gmailMessageId) {
      try {
        await modifyMessage(accessToken, emailMsg.gmailMessageId, { removeLabels: ['UNREAD'] });
      } catch (err) {
        console.error(`[gmail-sync] Failed to mark read in Gmail: ${emailMsg.gmailMessageId}`, err);
      }
    }
  }

  // Items dismissed in Isotropic since last sync -> archive in Gmail
  const dismissedItems = await db.feedback.findMany({
    where: {
      projectId: membership.projectId,
      type: 'email',
      status: 'delete',
      deletedAt: { gt: account.lastSyncAt },
    },
    select: { id: true },
  });

  for (const item of dismissedItems) {
    const emailMsg = await db.emailMessage.findFirst({
      where: { feedbackId: item.id, direction: 'inbound', gmailMessageId: { not: null } },
      orderBy: { createdAt: 'desc' },
    });
    if (emailMsg?.gmailMessageId) {
      try {
        await modifyMessage(accessToken, emailMsg.gmailMessageId, { removeLabels: ['INBOX'] });
      } catch (err) {
        console.error(`[gmail-sync] Failed to archive in Gmail: ${emailMsg.gmailMessageId}`, err);
      }
    }
  }
}
