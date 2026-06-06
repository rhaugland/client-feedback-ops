import { db } from '@/lib/db';
import { fetchMessage, markAsRead, archiveMessage } from './client';
import { parseOutlookMessage } from './parse';

interface OutlookAccountRow {
  id: string;
  userId: string;
  email: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
  lastSyncAt: Date | null;
  connected: boolean;
  createdAt: Date;
}

export async function processNewMessages(
  account: OutlookAccountRow,
  messages: any[],
  accessToken: string,
): Promise<number> {
  let projectId: string | undefined;
  let processed = 0;

  for (const msg of messages) {
    try {
      const parsed = parseOutlookMessage(msg);

      // Skip if already imported
      const existing = await db.emailMessage.findUnique({
        where: { outlookMessageId: parsed.outlookMessageId },
      });
      if (existing) continue;

      // Lazy-load project ID
      if (!projectId) {
        const membership = await db.projectMember.findFirst({
          where: { userId: account.userId },
          orderBy: { project: { createdAt: 'asc' } },
        });
        if (!membership) {
          console.error(`[outlook-sync] No project found for user ${account.userId}`);
          return 0;
        }
        projectId = membership.projectId;
      }

      // Check if this conversation thread already exists
      const existingThread = await db.emailMessage.findFirst({
        where: { outlookThreadId: parsed.conversationId },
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
            outlookAccountId: account.id,
            outlookMessageId: parsed.outlookMessageId,
            outlookThreadId: parsed.conversationId,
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
              provider: 'outlook',
              from: parsed.from,
              to: parsed.to,
              cc: parsed.cc,
              subject: parsed.subject,
              conversationId: parsed.conversationId,
              internetMessageId: parsed.internetMessageId,
              outlookMessageId: parsed.outlookMessageId,
              hasAttachments: parsed.hasAttachments,
            },
            readAt: parsed.isRead ? new Date() : null,
          },
        });

        await db.emailMessage.create({
          data: {
            outlookAccountId: account.id,
            outlookMessageId: parsed.outlookMessageId,
            outlookThreadId: parsed.conversationId,
            feedbackId: feedback.id,
            direction: 'inbound',
          },
        });
      }

      processed++;
    } catch (err) {
      console.error(`[outlook-sync] Failed to process message ${msg.id}:`, err);
    }
  }

  return processed;
}

export async function syncStateToOutlook(
  account: OutlookAccountRow,
  accessToken: string,
): Promise<void> {
  if (!account.lastSyncAt) return;

  const membership = await db.projectMember.findFirst({
    where: { userId: account.userId },
    select: { projectId: true },
  });
  if (!membership) return;

  // Items read in Isotropic since last sync -> mark read in Outlook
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
      where: {
        feedbackId: item.id,
        direction: 'inbound',
        outlookMessageId: { not: null },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (emailMsg?.outlookMessageId) {
      try {
        await markAsRead(accessToken, emailMsg.outlookMessageId);
      } catch (err) {
        console.error(`[outlook-sync] Failed to mark read: ${emailMsg.outlookMessageId}`, err);
      }
    }
  }

  // Items dismissed in Isotropic since last sync -> archive in Outlook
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
      where: {
        feedbackId: item.id,
        direction: 'inbound',
        outlookMessageId: { not: null },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (emailMsg?.outlookMessageId) {
      try {
        await archiveMessage(accessToken, emailMsg.outlookMessageId);
      } catch (err) {
        console.error(`[outlook-sync] Failed to archive: ${emailMsg.outlookMessageId}`, err);
      }
    }
  }
}
