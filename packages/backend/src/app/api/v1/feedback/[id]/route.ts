import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { notifySubscribers, notifySupportReply } from '@/lib/email';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = params;
  const body = await req.json();

  const feedback = await db.feedback.findUnique({ where: { id }, include: { project: { include: { members: true } } } });
  if (!feedback) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const isMember = feedback.project.members.some((m) => m.userId === session.userId);
  if (!isMember) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const update: any = {};

  if (body.vote === 'up') {
    update.votes = { increment: 1 };
  } else if (body.vote === 'down') {
    update.votes = { decrement: 1 };
  }

  if (body.owner !== undefined) {
    update.owner = body.owner || null;
  }

  if (body.status !== undefined) {
    const valid = [null, 'in_dev', 'waiting', 'delete'];
    if (!valid.includes(body.status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }
    update.status = body.status;
    update.deletedAt = body.status === 'delete' ? new Date() : null;
  }

  // Subscribe/unsubscribe
  if (body.subscribe) {
    const email = (body.subscribe.email || '').trim();
    const name = (body.subscribe.name || '').trim();
    if (email && name) {
      await db.subscription.upsert({
        where: { feedbackId_email: { feedbackId: id, email } },
        create: { feedbackId: id, email, name },
        update: { name },
      });
    }
  }
  if (body.unsubscribe) {
    const email = (body.unsubscribe.email || '').trim();
    if (email) {
      await db.subscription.deleteMany({ where: { feedbackId: id, email } });
    }
  }

  // Reply action — team member replies to support thread
  if (body.reply) {
    const author = (body.reply.author || '').trim();
    const replyBody = (body.reply.body || '').trim();
    if (!author || !replyBody) {
      return NextResponse.json({ error: 'reply.author and reply.body are required' }, { status: 400 });
    }

    await db.comment.create({
      data: { feedbackId: id, author, body: replyBody, visibleToSubmitter: true },
    });

    // If feedback has a replyToken, email the submitter
    if (feedback.replyToken) {
      const subscription = await db.subscription.findFirst({ where: { feedbackId: id } });
      if (subscription) {
        const feedbackText = (feedback.responses as any)?.primary || '';
        notifySupportReply(
          subscription.email,
          feedback.replyToken,
          author,
          replyBody,
          feedbackText,
        ).catch((err) => console.error('Support reply email failed:', err));
      }
    }
  }

  const updated = await db.feedback.update({ where: { id }, data: update });
  const subscriptions = await db.subscription.findMany({ where: { feedbackId: id } });

  return NextResponse.json({
    id: updated.id,
    votes: updated.votes,
    status: updated.status,
    owner: updated.owner,
    subscriptions: subscriptions.map((s) => ({ email: s.email, name: s.name })),
  });
}

// POST — add a comment + notify subscribers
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

  const feedback = await db.feedback.findUnique({
    where: { id },
    include: { project: { include: { members: true } }, subscriptions: true },
  });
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

  // Fire-and-forget email notifications
  const feedbackText = (feedback.responses as any)?.primary || '';
  notifySubscribers(
    feedback.subscriptions,
    feedbackText,
    author,
    commentBody,
  ).catch((err) => console.error('Email notification failed:', err));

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
