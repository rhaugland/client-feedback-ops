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

// POST — add a feedbackId to the user's focus queue for this mode
export async function POST(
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
  const { feedbackId } = body;
  if (!feedbackId || typeof feedbackId !== 'string') {
    return NextResponse.json({ error: 'feedbackId is required' }, { status: 400 });
  }

  const { userId } = session;

  // Get user's project IDs
  const memberships = await db.projectMember.findMany({
    where: { userId },
    select: { projectId: true },
  });
  const projectIds = memberships.map((m) => m.projectId);

  // Verify feedback exists, belongs to user's projects, and type matches mode
  const feedbackType = MODE_TO_TYPE[mode];
  const feedback = await db.feedback.findUnique({
    where: { id: feedbackId },
    select: { id: true, projectId: true, type: true },
  });

  if (!feedback) {
    return NextResponse.json({ error: 'Feedback not found' }, { status: 404 });
  }
  if (!projectIds.includes(feedback.projectId)) {
    return NextResponse.json({ error: 'Feedback does not belong to your projects' }, { status: 403 });
  }
  if (feedback.type !== feedbackType) {
    return NextResponse.json(
      { error: `Feedback type '${feedback.type}' does not match mode '${mode}'` },
      { status: 400 }
    );
  }

  // Upsert the FocusQueue — create with [feedbackId] if new, or fetch existing
  const existingQueue = await db.focusQueue.findUnique({
    where: { userId_mode: { userId, mode } },
  });

  let items: string[];
  let cursor: number;

  if (!existingQueue) {
    // Create new queue with this feedbackId
    const newQueue = await db.focusQueue.create({
      data: { userId, mode, items: [feedbackId], cursor: 0 },
    });
    items = newQueue.items as string[];
    cursor = newQueue.cursor;
  } else {
    items = existingQueue.items as string[];
    cursor = existingQueue.cursor;

    // If already in items, return as-is (no duplicate)
    if (items.includes(feedbackId)) {
      return NextResponse.json({ queue: { items, cursor, mode } });
    }

    // Append feedbackId to end of items array
    const updatedItems = [...items, feedbackId];
    const updated = await db.focusQueue.update({
      where: { userId_mode: { userId, mode } },
      data: { items: updatedItems },
    });
    items = updated.items as string[];
    cursor = updated.cursor;
  }

  return NextResponse.json({ queue: { items, cursor, mode } });
}
