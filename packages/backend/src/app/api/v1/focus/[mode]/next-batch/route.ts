import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

const VALID_MODES = ['email', 'feedback', 'support'] as const;
type FocusMode = typeof VALID_MODES[number];

const MODE_TO_TYPE: Record<FocusMode, string> = {
  email: 'email',
  feedback: 'feedback',
  support: 'support',
};

function isValidMode(mode: string): mode is FocusMode {
  return VALID_MODES.includes(mode as FocusMode);
}

const BATCH_SIZE = 10;

function serializeFeedback(fb: any) {
  return {
    id: fb.id,
    projectId: fb.projectId,
    projectName: fb.project?.name ?? null,
    sentiment: fb.sentiment,
    category: fb.category,
    responses: fb.responses,
    votes: fb.votes,
    status: fb.status,
    owner: fb.owner,
    type: fb.type,
    supportCategory: fb.supportCategory,
    replyToken: fb.replyToken,
    comments: (fb.comments ?? []).map((c: any) => ({
      id: c.id,
      author: c.author,
      body: c.body,
      visibleToSubmitter: c.visibleToSubmitter,
      createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : c.createdAt,
    })),
    tags: (fb.tags ?? []).map((t: any) => t.tag.name),
    subscriptions: (fb.subscriptions ?? []).map((s: any) => ({
      email: s.email,
      name: s.name,
    })),
    readAt: fb.readAt instanceof Date ? fb.readAt.toISOString() : fb.readAt ?? null,
    aiDifficulty: fb.aiDifficulty,
    aiRisk: fb.aiRisk,
    aiAgentCodeable: fb.aiAgentCodeable,
    aiReasoning: fb.aiReasoning,
    metadata: fb.metadata,
    createdAt: fb.createdAt instanceof Date ? fb.createdAt.toISOString() : fb.createdAt,
  };
}

// POST — fetch next batch of 10 unread items matching mode, append to queue
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ mode: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { mode } = await params;
  if (!isValidMode(mode)) {
    return NextResponse.json(
      { error: `Invalid mode. Must be one of: ${VALID_MODES.join(', ')}` },
      { status: 400 }
    );
  }

  const { userId } = session;

  // Get user's project IDs
  const memberships = await db.projectMember.findMany({
    where: { userId },
    select: { projectId: true },
  });
  const projectIds = memberships.map((m) => m.projectId);

  // Upsert the queue — create empty if new
  const focusQueue = await db.focusQueue.upsert({
    where: { userId_mode: { userId, mode } },
    create: { userId, mode, items: [], cursor: 0 },
    update: {},
  });

  const currentItems = focusQueue.items as string[];
  const cursor = focusQueue.cursor;
  const feedbackType = MODE_TO_TYPE[mode];

  // Fetch 10 feedback items: matching project, type, unread, not already in queue, not deleted/shipped
  const newFeedbacks = await db.feedback.findMany({
    where: {
      projectId: { in: projectIds },
      type: feedbackType,
      readAt: null,
      id: { notIn: currentItems },
      OR: [{ status: null }, { status: { notIn: ['delete', 'shipped'] } }],
    },
    orderBy: { createdAt: 'asc' },
    take: BATCH_SIZE,
    select: { id: true },
  });

  const newIds = newFeedbacks.map((fb) => fb.id);
  const batchAdded = newIds.length;

  // Append new IDs to items array and update in DB
  const updatedItems = [...currentItems, ...newIds];

  await db.focusQueue.update({
    where: { userId_mode: { userId, mode } },
    data: { items: updatedItems },
  });

  // Hydrate ALL items in the updated queue
  let feedbacks: ReturnType<typeof serializeFeedback>[] = [];
  if (updatedItems.length > 0) {
    const rawFeedbacks = await db.feedback.findMany({
      where: { id: { in: updatedItems } },
      include: {
        project: { select: { id: true, name: true } },
        comments: { orderBy: { createdAt: 'asc' } },
        subscriptions: true,
        tags: { include: { tag: true } },
      },
    });

    // Re-sort to match queue order
    const fbMap = new Map(rawFeedbacks.map((fb) => [fb.id, fb]));
    feedbacks = updatedItems
      .map((id) => fbMap.get(id))
      .filter(Boolean)
      .map(serializeFeedback);
  }

  // Count remaining items not in updated queue
  const remaining = await db.feedback.count({
    where: {
      projectId: { in: projectIds },
      type: feedbackType,
      readAt: null,
      id: { notIn: updatedItems },
      OR: [{ status: null }, { status: { notIn: ['delete', 'shipped'] } }],
    },
  });

  return NextResponse.json({
    queue: { items: updatedItems, cursor, mode },
    feedbacks,
    stats: { remaining, processed: cursor },
    batchAdded,
  });
}
