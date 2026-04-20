import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const name = (body.name || '').trim();

  if (!name || name.length > 100) {
    return NextResponse.json({ error: 'Project name is required (max 100 chars)' }, { status: 400 });
  }

  const project = await db.project.create({
    data: {
      name,
      members: { create: { userId: session.userId, role: 'owner' } },
    },
  });

  return NextResponse.json({ id: project.id, name: project.name, apiKeyPublic: project.apiKeyPublic });
}
