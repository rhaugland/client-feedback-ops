import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Call the cron endpoint internally
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const res = await fetch(`${baseUrl}/api/cron/gmail-sync`, {
    method: 'POST',
    headers: { 'x-manual-trigger': 'true' },
  });

  const data = await res.json();
  return NextResponse.json(data);
}
