import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await db.outlookAccount.updateMany({
    where: { userId: session.userId },
    data: { connected: false, lastSyncAt: null },
  });

  return NextResponse.json({ disconnected: true });
}
