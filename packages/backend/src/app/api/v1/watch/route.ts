import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(req: NextRequest) {
  const { feedbackId, email, name } = await req.json();

  if (!feedbackId || !email) {
    return NextResponse.json({ error: 'feedbackId and email required' }, { status: 400 });
  }

  // Upsert subscription with watching toggled
  const existing = await db.subscription.findUnique({
    where: { feedbackId_email: { feedbackId, email } },
  });

  if (existing) {
    const updated = await db.subscription.update({
      where: { id: existing.id },
      data: { watching: !existing.watching },
    });
    return NextResponse.json({ watching: updated.watching });
  }

  // Create new subscription with watching enabled
  const sub = await db.subscription.create({
    data: {
      feedbackId,
      email,
      name: name || email.split('@')[0],
      watching: true,
    },
  });

  return NextResponse.json({ watching: sub.watching });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const email = searchParams.get('email');
  const projectId = searchParams.get('projectId');

  if (!email) {
    return NextResponse.json({ error: 'email required' }, { status: 400 });
  }

  const where: any = { email, watching: true };
  if (projectId) {
    where.feedback = { projectId };
  }

  const subs = await db.subscription.findMany({
    where,
    select: { feedbackId: true },
  });

  return NextResponse.json({ watchedIds: subs.map((s) => s.feedbackId) });
}
