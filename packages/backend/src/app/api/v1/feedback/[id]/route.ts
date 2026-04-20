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

  // Owner
  if (body.owner !== undefined) {
    update.owner = body.owner || null;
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
  return NextResponse.json({ id: updated.id, votes: updated.votes, status: updated.status, owner: updated.owner });
}

// POST — add a comment
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = params;
  const body = await req.json();

  const author = (body.author || '').trim();
  const commentBody = (body.body || '').trim();

  if (!author || !commentBody) {
    return NextResponse.json({ error: 'Author and body are required' }, { status: 400 });
  }

  // Verify membership
  const feedback = await db.feedback.findUnique({ where: { id }, include: { project: { include: { members: true } } } });
  if (!feedback) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const isMember = feedback.project.members.some((m) => m.userId === session.userId);
  if (!isMember) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const comment = await db.comment.create({
    data: { feedbackId: id, author, body: commentBody },
  });

  return NextResponse.json(comment, { status: 201 });
}

// GET — fetch comments for a feedback item
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = params;
  const comments = await db.comment.findMany({
    where: { feedbackId: id },
    orderBy: { createdAt: 'asc' },
  });

  return NextResponse.json(comments);
}
