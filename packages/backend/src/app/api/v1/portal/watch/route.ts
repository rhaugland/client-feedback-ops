import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { key, feedbackId, email, watch } = body;

  if (!key || typeof key !== 'string') {
    return NextResponse.json({ error: 'Missing key' }, { status: 400 });
  }
  if (!feedbackId || typeof feedbackId !== 'string') {
    return NextResponse.json({ error: 'Missing feedbackId' }, { status: 400 });
  }
  if (!email || typeof email !== 'string' || !email.includes('@') || email.length > 254) {
    return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
  }

  const project = await db.project.findUnique({
    where: { apiKeyPublic: key },
    select: { id: true },
  });
  if (!project) {
    return NextResponse.json({ error: 'Invalid key' }, { status: 404 });
  }

  // Verify feedback belongs to this project and is staged
  const feedback = await db.feedback.findFirst({
    where: { id: feedbackId, projectId: project.id, stage: { not: null } },
    select: { id: true },
  });
  if (!feedback) {
    return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
  }

  const trimmedEmail = email.trim().toLowerCase();
  const shouldWatch = watch !== false;

  await db.subscription.upsert({
    where: { feedbackId_email: { feedbackId, email: trimmedEmail } },
    create: {
      feedbackId,
      email: trimmedEmail,
      name: trimmedEmail.split('@')[0],
      watching: shouldWatch,
    },
    update: { watching: shouldWatch },
  });

  return NextResponse.json({ ok: true, watching: shouldWatch });
}
