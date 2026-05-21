import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;

  const poll = await db.poll.findUnique({
    where: { id },
    include: {
      options: {
        orderBy: { order: 'asc' },
        include: { _count: { select: { votes: true } } },
      },
      votes: {
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          voterName: true,
          voterEmail: true,
          pollOptionId: true,
          createdAt: true,
        },
      },
      _count: { select: { votes: true } },
    },
  });

  if (!poll) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId: poll.projectId, userId: session.userId } },
  });
  if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

  return NextResponse.json(poll);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const { status } = await req.json();

  if (!status || !['active', 'closed'].includes(status)) {
    return NextResponse.json({ error: 'status must be "active" or "closed"' }, { status: 400 });
  }

  const poll = await db.poll.findUnique({ where: { id } });
  if (!poll) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId: poll.projectId, userId: session.userId } },
  });
  if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

  const updated = await db.poll.update({ where: { id }, data: { status } });
  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;

  const poll = await db.poll.findUnique({ where: { id } });
  if (!poll) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId: poll.projectId, userId: session.userId } },
  });
  if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

  await db.poll.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
