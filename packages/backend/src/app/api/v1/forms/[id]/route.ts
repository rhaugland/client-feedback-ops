import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;

  const form = await db.form.findUnique({
    where: { id },
    include: { project: { select: { id: true, name: true } } },
  });

  if (!form) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId: form.projectId, userId: session.userId } },
  });
  if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

  const submissions = await db.feedback.findMany({
    where: {
      projectId: form.projectId,
      metadata: { path: ['formId'], equals: form.id },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: {
      id: true,
      responses: true,
      metadata: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ ...form, submissions });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const { status } = await req.json();

  const form = await db.form.findUnique({ where: { id } });
  if (!form) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId: form.projectId, userId: session.userId } },
  });
  if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

  if (status && !['active', 'disabled'].includes(status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }

  const updated = await db.form.update({
    where: { id },
    data: { status },
  });

  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;

  const form = await db.form.findUnique({ where: { id } });
  if (!form) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId: form.projectId, userId: session.userId } },
  });
  if (!membership) return NextResponse.json({ error: 'No access' }, { status: 403 });

  await db.form.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
