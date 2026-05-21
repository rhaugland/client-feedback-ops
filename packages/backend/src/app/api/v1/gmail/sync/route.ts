import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Clean EmailMessage records for deleted/orphaned Feedback so emails can be re-imported
  await db.$executeRaw`DELETE FROM "EmailMessage" WHERE "feedbackId" NOT IN (SELECT id FROM "Feedback")`;
  await db.$executeRaw`DELETE FROM "EmailMessage" WHERE "feedbackId" IN (SELECT id FROM "Feedback" WHERE status = 'delete')`;
  await db.gmailAccount.updateMany({
    where: { userId: session.userId },
    data: { lastSyncAt: null },
  });

  // Call the cron endpoint internally
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const res = await fetch(`${baseUrl}/api/cron/gmail-sync`, {
    method: 'POST',
    headers: { 'x-manual-trigger': 'true' },
  });

  const data = await res.json();
  return NextResponse.json(data);
}
