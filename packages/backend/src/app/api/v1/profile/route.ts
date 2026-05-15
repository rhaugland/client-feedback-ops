import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { hash, compare } from 'bcryptjs';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: { email: true, name: true, passwordHash: true },
  });
  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const nameParts = (user.name || '').split(' ');
  return NextResponse.json({
    firstName: nameParts[0] || '',
    lastName: nameParts.slice(1).join(' ') || '',
    email: user.email,
    hasPassword: !!user.passwordHash,
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const update: any = {};

  if (body.firstName !== undefined || body.lastName !== undefined) {
    const user = await db.user.findUnique({ where: { id: session.userId }, select: { name: true } });
    const current = (user?.name || '').split(' ');
    const first = (body.firstName !== undefined ? body.firstName : current[0] || '').trim();
    const last = (body.lastName !== undefined ? body.lastName : current.slice(1).join(' ') || '').trim();
    update.name = [first, last].filter(Boolean).join(' ') || null;
  }

  if (body.email) {
    const email = body.email.trim().toLowerCase();
    if (!email.includes('@')) return NextResponse.json({ error: 'Invalid email' }, { status: 400 });
    const existing = await db.user.findUnique({ where: { email } });
    if (existing && existing.id !== session.userId) {
      return NextResponse.json({ error: 'Email already in use' }, { status: 409 });
    }
    update.email = email;
  }

  if (body.newPassword) {
    if (body.newPassword.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    }
    // If user has a password, require current password
    if (body.currentPassword) {
      const user = await db.user.findUnique({ where: { id: session.userId }, select: { passwordHash: true } });
      if (user?.passwordHash) {
        const valid = await compare(body.currentPassword, user.passwordHash);
        if (!valid) return NextResponse.json({ error: 'Current password is incorrect' }, { status: 403 });
      }
    }
    update.passwordHash = await hash(body.newPassword, 12);
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  }

  const updated = await db.user.update({ where: { id: session.userId }, data: update });
  const nameParts = (updated.name || '').split(' ');

  return NextResponse.json({
    firstName: nameParts[0] || '',
    lastName: nameParts.slice(1).join(' ') || '',
    email: updated.email,
    hasPassword: !!updated.passwordHash,
  });
}
