import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// Public voting endpoint — no auth required
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { id, key } = body;

  if (!id || !key) {
    return NextResponse.json({ error: 'Missing id or key' }, { status: 400 });
  }

  // Verify the feedback belongs to the project with this public key
  const feedback = await db.feedback.findUnique({
    where: { id },
    select: { id: true, projectId: true, project: { select: { apiKeyPublic: true } } },
  });

  if (!feedback || feedback.project.apiKeyPublic !== key) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  await db.feedback.update({
    where: { id },
    data: { votes: { increment: 1 } },
  });

  return NextResponse.json({ ok: true });
}
