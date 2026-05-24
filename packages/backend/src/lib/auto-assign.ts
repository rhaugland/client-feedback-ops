import { db } from './db';
import type { Domain } from './ai/domain';

/**
 * Auto-assign feedback to a team member based on domain expertise.
 * Uses round-robin (least-recently-assigned) among matching members.
 * Falls back to "all" domain members, then leaves unassigned.
 */
export async function autoAssign(projectId: string, feedbackId: string, domain: Domain): Promise<string | null> {
  // Find members whose domains include this domain
  let candidates = await db.projectMember.findMany({
    where: {
      projectId,
      domains: { has: domain },
    },
    include: { user: { select: { name: true, email: true } } },
    orderBy: { lastAssignedAt: { sort: 'asc', nulls: 'first' } },
  });

  // Fallback to members with "all" domain
  if (candidates.length === 0 && domain !== 'all') {
    candidates = await db.projectMember.findMany({
      where: {
        projectId,
        domains: { has: 'all' },
      },
      include: { user: { select: { name: true, email: true } } },
      orderBy: { lastAssignedAt: { sort: 'asc', nulls: 'first' } },
    });
  }

  if (candidates.length === 0) return null;

  // Round-robin: pick the member who was assigned least recently
  const chosen = candidates[0];
  const ownerName = chosen.user.name || chosen.user.email;

  // Update feedback owner and member's lastAssignedAt
  await Promise.all([
    db.feedback.update({
      where: { id: feedbackId },
      data: { owner: ownerName },
    }),
    db.projectMember.update({
      where: { projectId_userId: { projectId, userId: chosen.userId } },
      data: { lastAssignedAt: new Date() },
    }),
  ]);

  return ownerName;
}
