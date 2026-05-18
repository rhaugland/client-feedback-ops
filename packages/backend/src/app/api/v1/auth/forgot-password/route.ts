import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { db } from '@/lib/db';
import { sendPasswordReset } from '@/lib/email';

export async function POST(req: NextRequest) {
  const { email } = await req.json();

  if (!email || !email.includes('@')) {
    return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
  }

  const user = await db.user.findUnique({ where: { email: email.trim().toLowerCase() } });

  // Always return success to avoid leaking whether the email exists
  if (!user) {
    return NextResponse.json({ ok: true });
  }

  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await db.user.update({
    where: { id: user.id },
    data: { resetToken: token, resetTokenExpiresAt: expiresAt },
  });

  await sendPasswordReset(user.email, token).catch(() => {});

  return NextResponse.json({ ok: true });
}
