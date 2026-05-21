import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { projectId, question, options, allowMultiple, expiresAt, notifyAfterDays, notifyAfterVotes, logoUrl, pollColors } = await req.json();

  if (!projectId || !question?.trim()) {
    return NextResponse.json({ error: 'projectId and question required' }, { status: 400 });
  }
  if (!Array.isArray(options) || options.length < 2 || options.length > 5) {
    return NextResponse.json({ error: 'Between 2 and 5 options required' }, { status: 400 });
  }
  if (question.trim().length > 200) {
    return NextResponse.json({ error: 'Question must be 200 characters or less' }, { status: 400 });
  }

  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: session.userId } },
  });
  if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

  let slug = crypto.randomBytes(4).toString('hex');
  let existing = await db.poll.findUnique({ where: { slug } });
  while (existing) {
    slug = crypto.randomBytes(4).toString('hex');
    existing = await db.poll.findUnique({ where: { slug } });
  }

  const poll = await db.poll.create({
    data: {
      projectId,
      question: question.trim(),
      slug,
      allowMultiple: allowMultiple || false,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      notifyAfterDays: notifyAfterDays ? parseInt(notifyAfterDays) : null,
      notifyAfterVotes: notifyAfterVotes ? parseInt(notifyAfterVotes) : null,
      logoUrl: logoUrl || null,
      pollColors: pollColors || null,
      options: {
        create: options.map((text: string, index: number) => ({
          text: text.trim(),
          order: index,
        })),
      },
    },
    include: { options: { orderBy: { order: 'asc' } } },
  });

  return NextResponse.json(poll);
}

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const memberships = await db.projectMember.findMany({
    where: { userId: session.userId },
    select: { projectId: true },
  });
  const projectIds = memberships.map((m) => m.projectId);

  const polls = await db.poll.findMany({
    where: { projectId: { in: projectIds } },
    include: {
      options: { orderBy: { order: 'asc' } },
      _count: { select: { votes: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(polls);
}
