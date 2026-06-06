import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const { projectId, slackWebhookUrl } = body;

  if (!projectId) {
    return NextResponse.json({ error: 'projectId required' }, { status: 400 });
  }

  // Verify membership
  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: session.userId } },
  });
  if (!membership) {
    return NextResponse.json({ error: 'No access' }, { status: 403 });
  }

  // Validate webhook URL format if provided
  const url = (slackWebhookUrl || '').trim() || null;
  if (url && !url.startsWith('https://hooks.slack.com/')) {
    return NextResponse.json({ error: 'Must be a valid Slack webhook URL (https://hooks.slack.com/...)' }, { status: 400 });
  }

  await db.project.update({
    where: { id: projectId },
    data: { slackWebhookUrl: url },
  });

  return NextResponse.json({ ok: true });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const { projectId } = body;

  if (!projectId) {
    return NextResponse.json({ error: 'projectId required' }, { status: 400 });
  }

  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: session.userId } },
  });
  if (!membership) {
    return NextResponse.json({ error: 'No access' }, { status: 403 });
  }

  const project = await db.project.findUnique({
    where: { id: projectId },
    select: { slackWebhookUrl: true },
  });
  if (!project?.slackWebhookUrl) {
    return NextResponse.json({ error: 'No webhook configured' }, { status: 400 });
  }

  // Send test message
  try {
    const res = await fetch(project.slackWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        blocks: [
          { type: 'header', text: { type: 'plain_text', text: ':white_check_mark: Isotropic Connected!', emoji: true } },
          { type: 'section', text: { type: 'mrkdwn', text: 'This channel will now receive notifications for new feedback and support replies.' } },
        ],
        text: 'Isotropic is connected to this channel!',
      }),
    });
    if (!res.ok) {
      return NextResponse.json({ error: 'Slack rejected the message — check your webhook URL' }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: 'Failed to reach Slack — check your webhook URL' }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
