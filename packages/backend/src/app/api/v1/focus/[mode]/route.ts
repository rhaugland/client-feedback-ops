import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

const VALID_MODES = ['email', 'feedback', 'support'] as const;
type FocusMode = typeof VALID_MODES[number];

// Mode maps to Feedback.type (email→email, feedback→feedback, support→support)
const MODE_TO_TYPE: Record<FocusMode, string> = {
  email: 'email',
  feedback: 'feedback',
  support: 'support',
};

function isValidMode(mode: string): mode is FocusMode {
  return VALID_MODES.includes(mode as FocusMode);
}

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
    tags: (fb.tags ?? []).map((ft: any) => ft.tag?.name ?? '').filter(Boolean),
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

// GET — return queue state + hydrated feedback records + stats
export async function GET(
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

  // Fetch the user's project IDs
  const memberships = await db.projectMember.findMany({
    where: { userId },
    select: { projectId: true },
  });
  const projectIds = memberships.map((m) => m.projectId);

  // Get or default the FocusQueue for this user+mode
  const focusQueue = await db.focusQueue.findUnique({
    where: { userId_mode: { userId, mode } },
  });

  const queueItems: string[] = focusQueue ? (focusQueue.items as string[]) : [];
  const cursor: number = focusQueue ? focusQueue.cursor : 0;

  // Hydrate all feedback records in the queue, maintaining queue order
  let feedbacks: ReturnType<typeof serializeFeedback>[] = [];
  if (queueItems.length > 0) {
    const rawFeedbacks = await db.feedback.findMany({
      where: { id: { in: queueItems } },
      include: {
        project: { select: { id: true, name: true } },
        comments: { orderBy: { createdAt: 'asc' } },
        subscriptions: true,
        tags: { include: { tag: true } },
      },
    });

    // Re-sort to match queue order
    const fbMap = new Map(rawFeedbacks.map((fb) => [fb.id, fb]));
    feedbacks = queueItems
      .map((id) => fbMap.get(id))
      .filter(Boolean)
      .map(serializeFeedback);
  }

  const notDeletedOrShipped = {
    OR: [{ status: null }, { status: { notIn: ['delete', 'shipped'] } }],
  };

  // Count remaining unread items matching mode type, not already in queue
  const feedbackType = MODE_TO_TYPE[mode];
  const remaining = await db.feedback.count({
    where: {
      projectId: { in: projectIds },
      type: feedbackType,
      readAt: null,
      id: { notIn: queueItems },
      ...notDeletedOrShipped,
    },
  });

  const processed = cursor;

  return NextResponse.json({
    queue: { items: queueItems, cursor, mode },
    feedbacks,
    stats: { remaining, processed },
  });
}

// PUT — upsert queue with { items: string[], cursor: number }
export async function PUT(
  req: NextRequest,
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

  const body = await req.json();

  if (!Array.isArray(body.items)) {
    return NextResponse.json({ error: 'items must be an array' }, { status: 400 });
  }

  const cursor = body.cursor;
  if (typeof cursor !== 'number' || !Number.isFinite(cursor) || cursor < 0) {
    return NextResponse.json(
      { error: 'cursor must be a non-negative number' },
      { status: 400 }
    );
  }

  const { userId } = session;

  const queue = await db.focusQueue.upsert({
    where: { userId_mode: { userId, mode } },
    create: { userId, mode, items: body.items, cursor },
    update: { items: body.items, cursor },
  });

  return NextResponse.json({
    queue: { items: queue.items as string[], cursor: queue.cursor, mode: queue.mode },
  });
}

// DELETE — clear/reset queue for this user+mode
export async function DELETE(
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

  await db.focusQueue.deleteMany({ where: { userId, mode } });

  return NextResponse.json({ success: true });
}
