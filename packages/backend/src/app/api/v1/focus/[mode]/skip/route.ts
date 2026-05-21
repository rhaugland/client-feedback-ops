import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

const VALID_MODES = ['email', 'feedback', 'support'] as const;
type FocusMode = typeof VALID_MODES[number];

function isValidMode(mode: string): mode is FocusMode {
  return VALID_MODES.includes(mode as FocusMode);
}

// POST — advance cursor by 1 without taking action on the current item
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

  // Find the queue — 404 if not found
  const focusQueue = await db.focusQueue.findUnique({
    where: { userId_mode: { userId, mode } },
  });

  if (!focusQueue) {
    return NextResponse.json({ error: 'Queue not found' }, { status: 404 });
  }

  const items = focusQueue.items as string[];

  // Increment cursor by 1, cap at items.length
  const newCursor = Math.min(focusQueue.cursor + 1, items.length);

  const updated = await db.focusQueue.update({
    where: { userId_mode: { userId, mode } },
    data: { cursor: newCursor },
  });

  const cursor = updated.cursor;
  const done = cursor >= items.length;

  return NextResponse.json({ queue: { items, cursor, mode }, done });
}
