import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(req: Request) {
  const body = await req.json();
  const { token, name, email } = body;

  if (!token || typeof token !== 'string') {
    return NextResponse.json({ error: 'Missing token' }, { status: 400 });
  }

  if (!name || typeof name !== 'string' || name.length < 1 || name.length > 100) {
    return NextResponse.json({ error: 'Name must be 1-100 characters' }, { status: 400 });
  }

  const feedback = await db.feedback.findUnique({
    where: { replyToken: token },
    select: { id: true },
  });

  if (!feedback) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  await db.feedback.update({
    where: { id: feedback.id },
    data: { ticketName: name.trim() },
  });

  // Subscribe email for stage-change notifications
  if (email && typeof email === 'string' && email.includes('@') && email.length <= 254) {
    await db.subscription.upsert({
      where: { feedbackId_email: { feedbackId: feedback.id, email: email.trim() } },
      create: {
        feedbackId: feedback.id,
        email: email.trim(),
        name: name.trim(),
        watching: true,
      },
      update: { watching: true, name: name.trim() },
    });
  }

  return NextResponse.json({ ok: true });
}
