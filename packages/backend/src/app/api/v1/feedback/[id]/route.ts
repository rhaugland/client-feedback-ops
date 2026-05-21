import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { getSession, getSessionOrApiKey } from '@/lib/auth';
import { db } from '@/lib/db';
import { notifySubscribers, notifySupportReply, notifyShipped } from '@/lib/email';
import { notifySlackSupportReply } from '@/lib/slack';
import { logAnthropicCost } from '@/lib/cost-logger';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSessionOrApiKey(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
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
    const valid = [null, 'in_dev', 'waiting', 'shipped', 'delete'];
    if (!valid.includes(body.status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }
    update.status = body.status;
    update.deletedAt = body.status === 'delete' ? new Date() : null;

    // Log activity when dismissing
    if (body.status === 'delete') {
      const user = await db.user.findUnique({ where: { id: session.userId }, select: { email: true, name: true } });
      const userName = user?.name || user?.email || 'Unknown';
      const preview = (feedback.responses as any)?.primary?.slice(0, 80) || '';
      await db.activityLog.create({
        data: {
          projectId: feedback.projectId,
          feedbackId: id,
          userId: session.userId,
          userName,
          action: 'dismissed',
          details: {
            itemType: feedback.type,
            itemPreview: preview,
          },
        },
      });
    }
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

    // Slack notification for support reply
    if (feedback.project.slackWebhookUrl) {
      const feedbackText = (feedback.responses as any)?.primary || '';
      notifySlackSupportReply(
        feedback.project.slackWebhookUrl,
        feedback.project.name,
        author,
        replyBody,
        feedbackText,
      ).catch((err) => console.error('Slack support reply notification failed:', err));
    }
  }

  const updated = await db.feedback.update({ where: { id }, data: update });
  const subscriptions = await db.subscription.findMany({ where: { feedbackId: id } });

  // Generate human-friendly roadmap text when status changes to waiting/in_dev
  if ((body.status === 'waiting' || body.status === 'in_dev') && feedback.status !== body.status) {
    const feedbackText = (feedback.responses as any)?.primary || '';
    const category = feedback.category || 'update';
    const responses = (feedback.responses as any) || {};

    if (process.env.MORPHEUS_API_KEY && feedbackText && !responses.roadmap) {
      try {
        const client = new Anthropic({ apiKey: process.env.MORPHEUS_API_KEY });
        const statusLabel = body.status === 'waiting' ? 'planned' : 'in progress';
        const resp = await client.messages.create({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 100,
          messages: [{
            role: 'user',
            content: `Rewrite this user feedback as a simple, friendly roadmap item that anyone can understand. Category: ${category}. Status: ${statusLabel}. Original: "${feedbackText}". Write one plain sentence from the product team's perspective, present tense. No jargon, no quotes, no prefix.`,
          }],
        });
        logAnthropicCost(feedback.projectId, resp as any);
        const roadmapText = (resp.content[0] as { text: string }).text.trim();
        await db.feedback.update({
          where: { id },
          data: { responses: { ...responses, roadmap: roadmapText } },
        });
      } catch (err) {
        console.error('AI roadmap text generation failed:', err);
      }
    }
  }

  // Ship & Tell: when status changes to "shipped", generate changelog + notify
  if (body.status === 'shipped' && feedback.status !== 'shipped') {
    const feedbackText = (feedback.responses as any)?.primary || '';
    const category = feedback.category || 'update';
    const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://two-cents-xi.vercel.app';
    const changelogUrl = `${APP_URL}/changelog/${feedback.project.apiKeyPublic}`;

    // Generate AI changelog entry
    let changelogText = feedbackText;
    if (process.env.MORPHEUS_API_KEY && feedbackText) {
      try {
        const client = new Anthropic({ apiKey: process.env.MORPHEUS_API_KEY });
        const resp = await client.messages.create({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 150,
          messages: [{
            role: 'user',
            content: `Write a one-sentence changelog entry for a product update. Category: ${category}. Original user feedback: "${feedbackText}". Write from the product team's perspective, past tense, friendly. Just the sentence, no quotes or prefix.`,
          }],
        });
        logAnthropicCost(feedback.projectId, resp as any);
        changelogText = (resp.content[0] as { text: string }).text.trim();
      } catch (err) {
        console.error('AI changelog generation failed:', err);
      }
    }

    // Save changelog text to the feedback responses
    const responses = (feedback.responses as any) || {};
    await db.feedback.update({
      where: { id },
      data: { responses: { ...responses, changelog: changelogText } },
    });

    // Email all subscribers
    if (subscriptions.length > 0) {
      notifyShipped(
        subscriptions.map((s) => ({ email: s.email, name: s.name })),
        feedbackText,
        changelogText,
        changelogUrl,
        feedback.project.name,
      ).catch((err) => console.error('Ship & Tell email failed:', err));
    }
  }

  return NextResponse.json({
    id: updated.id,
    votes: updated.votes,
    status: updated.status,
    owner: updated.owner,
    subscriptions: subscriptions.map((s) => ({ email: s.email, name: s.name })),
  });
}

// POST — add a comment + notify subscribers
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSessionOrApiKey(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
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

  const imageUrl = (body.imageUrl || '').trim() || null;

  const comment = await db.comment.create({
    data: { feedbackId: id, author, body: commentBody, imageUrl },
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
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSessionOrApiKey(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const comments = await db.comment.findMany({
    where: { feedbackId: id },
    orderBy: { createdAt: 'asc' },
  });

  return NextResponse.json(comments);
}
