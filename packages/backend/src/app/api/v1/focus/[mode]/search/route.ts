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

// GET — list feedback items matching mode type, with inQueue flag
export async function GET(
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

  const { userId } = session;
  const q = req.nextUrl.searchParams.get('q')?.trim() || '';

  const memberships = await db.projectMember.findMany({
    where: { userId },
    select: { projectId: true },
  });
  const projectIds = memberships.map((m) => m.projectId);

  // Get current queue items to mark which are already queued
  const focusQueue = await db.focusQueue.findUnique({
    where: { userId_mode: { userId, mode } },
  });
  const queuedIds = new Set<string>(focusQueue ? (focusQueue.items as string[]) : []);

  const feedbackType = MODE_TO_TYPE[mode];

  const results = await db.feedback.findMany({
    where: {
      projectId: { in: projectIds },
      type: feedbackType,
      OR: [{ status: null }, { status: { notIn: ['delete', 'shipped'] } }],
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      project: { select: { name: true } },
      subscriptions: { select: { email: true, name: true }, take: 1 },
    },
  });

  // Filter by search query in application code (more reliable than JSON path filtering)
  const filtered = q
    ? results.filter((fb) => {
        const primary = typeof fb.responses === 'object' && fb.responses !== null
          ? ((fb.responses as any).primary ?? '')
          : '';
        const from = fb.subscriptions[0]?.name || fb.subscriptions[0]?.email || '';
        const searchable = `${primary} ${from} ${fb.project?.name ?? ''}`.toLowerCase();
        return searchable.includes(q.toLowerCase());
      })
    : results;

  const items = filtered.map((fb) => ({
    id: fb.id,
    projectName: fb.project?.name ?? null,
    preview: typeof fb.responses === 'object' && fb.responses !== null
      ? ((fb.responses as any).primary ?? '').slice(0, 120)
      : '',
    from: fb.subscriptions[0]?.name || fb.subscriptions[0]?.email || fb.project?.name || '',
    createdAt: fb.createdAt instanceof Date ? fb.createdAt.toISOString() : fb.createdAt,
    inQueue: queuedIds.has(fb.id),
  }));

  return NextResponse.json({ items });
}
