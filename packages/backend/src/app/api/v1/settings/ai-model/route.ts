import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { type AiProvider, clearProviderCache } from '@/lib/ai/client';

const VALID_PROVIDERS: AiProvider[] = ['morpheus', 'claude', 'chatgpt'];

async function isAdmin(userId: string): Promise<boolean> {
  const membership = await db.projectMember.findFirst({
    where: { userId, role: { in: ['owner', 'admin'] } },
  });
  return !!membership;
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const setting = await db.systemSetting.findUnique({ where: { key: 'ai_provider' } });
  return NextResponse.json({ provider: setting?.value || 'morpheus' });
}

export async function PUT(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  if (!(await isAdmin(session.userId))) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  const { provider } = await req.json();
  if (!VALID_PROVIDERS.includes(provider)) {
    return NextResponse.json({ error: 'Invalid provider' }, { status: 400 });
  }

  await db.systemSetting.upsert({
    where: { key: 'ai_provider' },
    update: { value: provider },
    create: { key: 'ai_provider', value: provider },
  });

  clearProviderCache();

  return NextResponse.json({ provider });
}
