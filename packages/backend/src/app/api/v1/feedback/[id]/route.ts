import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = params;
  const body = await req.json();

  // Verify user owns the project this feedback belongs to
  const feedback = await db.feedback.findUnique({ where: { id }, include: { project: { include: { members: true } } } });
  if (!feedback) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const isMember = feedback.project.members.some((m) => m.userId === session.userId);
  if (!isMember) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const update: any = {};

  // Vote
  if (body.vote === 'up') {
    update.votes = { increment: 1 };
  } else if (body.vote === 'down') {
    update.votes = { decrement: 1 };
  }

  // Status
  if (body.status !== undefined) {
    const valid = [null, 'in_dev', 'waiting', 'delete'];
    if (!valid.includes(body.status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }
    update.status = body.status;
    if (body.status === 'delete') {
      update.deletedAt = new Date();
    } else {
      update.deletedAt = null;
    }
  }

  const updated = await db.feedback.update({ where: { id }, data: update });
  return NextResponse.json({ id: updated.id, votes: updated.votes, status: updated.status });
}
